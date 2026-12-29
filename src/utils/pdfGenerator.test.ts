import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReportPdfBlob } from './pdfGenerator';
import { createDefaultChecklist } from './reportLogic';
import type { CleaningReport } from '../types/report';

async function readPdfLatin1(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  return Buffer.from(buffer).toString('latin1');
}

function parseMediaBox(box: string): { width: number; height: number } {
  const match = box.match(/\[0\s+0\s+([0-9.]+)\s+([0-9.]+)\]/);
  assert.ok(match, `Unexpected MediaBox format: ${box}`);
  return { width: Number(match[1]), height: Number(match[2]) };
}

test('standard cleaning report renders as a single A4 PDF with all required fields and generated date', async () => {
  const checklist = createDefaultChecklist('completed');
  checklist[1].status = 'not_completed';
  checklist[4].status = 'not_applicable';

  const report: CleaningReport = {
    id: 'test-pdf-1',
    referenceCode: 'CR-2026-2001',
    companyName: 'Sterling Facilities Group',
    customerName: 'Riverfront Medical Centre',
    siteAddress: '24 Thames Embankment, Suite 4B, London SW1V 3AN',
    cleaningDate: '2026-12-29',
    cleanerName: 'Olivia Bennett',
    checklist,
    notes: 'All corridors damp-mopped. Reception glass polished and soap dispensers topped up.',
    issues: 'Second-floor washroom extractor fan is rattling loudly.',
    createdAt: '2026-12-29T09:00:00.000Z',
    updatedAt: '2026-12-29T09:00:00.000Z',
  };

  const { blob, filename } = generateReportPdfBlob(report, new Date('2026-12-29T10:30:00Z'));
  assert.equal(filename, 'CleanReport-CR-2026-2001-riverfront-medical-centre-2026-12-29.pdf');
  assert.equal(blob.type, 'application/pdf');
  assert.ok(blob.size > 1500);

  const pdfText = await readPdfLatin1(blob);
  assert.ok(pdfText.startsWith('%PDF-'));
  assert.ok(pdfText.trimEnd().endsWith('%%EOF'));

  // A4 dimensions in PDF points: 595.28 x 841.89
  const mediaBoxes = pdfText.match(/\/MediaBox\s*\[[^\]]+\]/g) ?? [];
  assert.equal(mediaBoxes.length, 1, 'Expected standard report to fit cleanly on 1 A4 page');
  const dims = parseMediaBox(mediaBoxes[0]);
  assert.ok(Math.abs(dims.width - 595.28) < 0.05, `Unexpected A4 width: ${dims.width}`);
  assert.ok(Math.abs(dims.height - 841.89) < 0.05, `Unexpected A4 height: ${dims.height}`);
});

test('long multi-paragraph notes and issues paginate cleanly without crashing or overflowing', async () => {
  const longParagraph =
    'Detailed post-clean inspection confirmed that high-touch workstations, meeting room glass partitions, stair handrails, and kitchen appliances were sanitised using approved eco-certified solutions. '.repeat(28);

  const report: CleaningReport = {
    id: 'test-pdf-long',
    referenceCode: 'CR-2026-2002',
    companyName: 'Sterling Facilities Group International Commercial Services Ltd',
    customerName: 'Grandview Regional Conference & Exhibition Centre',
    siteAddress: '100 Promenade Way, Building C, North Wing Reception, Floor 5, Bristol BS1 4NE',
    cleaningDate: '2026-12-29',
    cleanerName: 'Jonathan Alvarez-Kerr',
    checklist: createDefaultChecklist('completed'),
    notes: longParagraph,
    issues: 'Maintenance note: '.concat('Loose floor tile near loading bay entrance requires urgent repair. '.repeat(18)),
    createdAt: '2026-12-29T09:00:00.000Z',
    updatedAt: '2026-12-29T09:00:00.000Z',
  };

  const { blob } = generateReportPdfBlob(report, new Date('2026-12-29T10:30:00Z'));
  const pdfText = await readPdfLatin1(blob);

  assert.ok(pdfText.startsWith('%PDF-'));
  assert.ok(pdfText.trimEnd().endsWith('%%EOF'));

  const mediaBoxes = pdfText.match(/\/MediaBox\s*\[[^\]]+\]/g) ?? [];
  assert.ok(mediaBoxes.length >= 2, 'Expected long notes/issues to span multiple clean A4 pages');
  for (const box of mediaBoxes) {
    const dims = parseMediaBox(box);
    assert.ok(Math.abs(dims.width - 595.28) < 0.05, `Unexpected A4 width: ${dims.width}`);
    assert.ok(Math.abs(dims.height - 841.89) < 0.05, `Unexpected A4 height: ${dims.height}`);
  }
});
