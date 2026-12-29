import { jsPDF } from 'jspdf';
import type { CleaningReport } from '../types/report';
import {
  formatDisplayDate,
  formatPdfFilename,
  getChecklistStatusLabel,
  summarizeReportChecklist,
} from './reportLogic';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 15;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 180mm
const CONTENT_BOTTOM_LIMIT = PAGE_HEIGHT - 22; // 275mm (leaves clean gap above footer at 283mm)

type RGB = readonly [number, number, number];

function applyTextColor(doc: jsPDF, c: RGB): void {
  doc.setTextColor(c[0], c[1], c[2]);
}

function applyFillColor(doc: jsPDF, c: RGB): void {
  doc.setFillColor(c[0], c[1], c[2]);
}

function applyDrawColor(doc: jsPDF, c: RGB): void {
  doc.setDrawColor(c[0], c[1], c[2]);
}

const COLORS = {
  brandBlue: [29, 78, 216] as RGB, // #1D4ED8
  brandBlueDark: [30, 58, 138] as RGB, // #1E3A8A
  brandBlueLight: [96, 165, 250] as RGB, // #60A5FA
  brandNavy: [15, 23, 42] as RGB, // #0F172A
  slateText: [51, 65, 85] as RGB, // #334155
  mutedText: [100, 116, 139] as RGB, // #64748B
  border: [203, 213, 225] as RGB, // #CBD5E1
  borderLight: [226, 232, 240] as RGB, // #E2E8F0
  softBg: [248, 250, 252] as RGB, // #F8FAFC
  blueTint: [239, 246, 255] as RGB, // #EFF6FF
  blueTintBorder: [191, 219, 254] as RGB, // #BFDBFE
  blueSubtleText: [219, 234, 254] as RGB, // #DBEAFE
  successText: [21, 128, 61] as RGB, // #15803D
  successBg: [240, 253, 244] as RGB, // #F0FDF4
  successBorder: [187, 247, 208] as RGB, // #BBF7D0
  dangerText: [185, 28, 28] as RGB, // #B91C1C
  dangerBg: [254, 242, 242] as RGB, // #FEF2F2
  dangerBorder: [254, 202, 202] as RGB, // #FECACA
  neutralBg: [241, 245, 249] as RGB, // #F1F5F9
  neutralBorder: [203, 213, 225] as RGB, // #CBD5E1
  white: [255, 255, 255] as RGB,
};

/**
 * Normalizes punctuation and whitespace so jsPDF's built-in Helvetica font
 * (WinAnsiEncoding) renders cleanly across all PDF viewers without garbled glyphs.
 */
function normalizePdfText(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-');
}

function formatGeneratedTimestamp(date: Date = new Date()): string {
  const datePart = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

function drawContinuationHeader(doc: jsPDF, report: CleaningReport): void {
  applyFillColor(doc, COLORS.brandBlue);
  doc.rect(0, 0, PAGE_WIDTH, 13, 'F');
  applyFillColor(doc, COLORS.brandBlueLight);
  doc.rect(0, 13, PAGE_WIDTH, 0.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  applyTextColor(doc, COLORS.white);
  doc.text('CleanReport - Cleaning Completion Report (continued)', MARGIN_X, 8.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  applyTextColor(doc, COLORS.blueSubtleText);
  doc.text(`Ref: ${normalizePdfText(report.referenceCode)}`, PAGE_WIDTH - MARGIN_X, 8.5, { align: 'right' });
}

function drawFooter(
  doc: jsPDF,
  referenceCode: string,
  generatedAt: string,
  pageNum: number,
  totalPages: number
): void {
  const footerLineY = PAGE_HEIGHT - 14;
  const footerTextY = PAGE_HEIGHT - 9.5;

  applyDrawColor(doc, COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X, footerLineY, PAGE_WIDTH - MARGIN_X, footerLineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  applyTextColor(doc, COLORS.mutedText);
  doc.text(
    `CleanReport  |  Ref ${normalizePdfText(referenceCode)}  |  Generated ${generatedAt}`,
    MARGIN_X,
    footerTextY
  );
  doc.text(`Page ${pageNum} of ${totalPages}`, PAGE_WIDTH - MARGIN_X, footerTextY, { align: 'right' });
}

function drawWrappedTextBox(
  doc: jsPDF,
  report: CleaningReport,
  startY: number,
  options: {
    title: string;
    body: string;
    isEmpty: boolean;
    titleColor: RGB;
    bgColor: RGB;
    borderColor: RGB;
    textColor: RGB;
  }
): number {
  const padX = 4.5;
  const padTop = 5.5;
  const padBottom = 4.5;
  const lineHeight = 4.3;
  const headingHeight = 5.5;
  const minBoxHeight = 15;

  doc.setFont('helvetica', options.isEmpty ? 'italic' : 'normal');
  doc.setFontSize(8.6);
  const allLines = doc.splitTextToSize(normalizePdfText(options.body), CONTENT_WIDTH - padX * 2) as string[];

  let y = startY;
  let lineIndex = 0;
  let isContinuation = false;

  while (lineIndex < allLines.length || lineIndex === 0) {
    const minNeededForHeaderAndOneLine = headingHeight + padTop + lineHeight + padBottom;
    if (y + minNeededForHeaderAndOneLine > CONTENT_BOTTOM_LIMIT) {
      doc.addPage('a4', 'portrait');
      drawContinuationHeader(doc, report);
      y = 22;
    }

    const availableForBody = CONTENT_BOTTOM_LIMIT - y - headingHeight - padTop - padBottom;
    const maxLinesThisPage = Math.max(1, Math.floor(availableForBody / lineHeight));
    const chunk = allLines.slice(lineIndex, lineIndex + maxLinesThisPage);
    const boxHeight = Math.max(minBoxHeight, chunk.length * lineHeight + padTop + padBottom - 1.2);

    // Section heading
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    applyTextColor(doc, options.titleColor);
    doc.text(
      normalizePdfText(isContinuation ? `${options.title} (continued)` : options.title),
      MARGIN_X,
      y + 3.2
    );
    y += headingHeight;

    // Box container
    applyFillColor(doc, options.bgColor);
    applyDrawColor(doc, options.borderColor);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, boxHeight, 1.5, 1.5, 'FD');

    // Text lines
    doc.setFont('helvetica', options.isEmpty ? 'italic' : 'normal');
    doc.setFontSize(8.6);
    applyTextColor(doc, options.textColor);
    doc.text(chunk, MARGIN_X + padX, y + padTop + 1.2, { lineHeightFactor: lineHeight / (8.6 * 0.352778) });

    y += boxHeight;
    lineIndex += chunk.length;
    isContinuation = true;

    if (lineIndex >= allLines.length) break;
    // Prepare next page for remaining wrapped text
    doc.addPage('a4', 'portrait');
    drawContinuationHeader(doc, report);
    y = 22;
  }

  return y;
}

export function generateReportPdfBlob(
  report: CleaningReport,
  generatedDate: Date = new Date()
): { blob: Blob; filename: string } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    putOnlyUsedFonts: true,
    compress: true,
  });

  const summary = summarizeReportChecklist(report);
  const formattedCleaningDate = formatDisplayDate(report.cleaningDate);
  const generatedAt = formatGeneratedTimestamp(generatedDate);
  const filename = formatPdfFilename(report);

  const safeCompany = normalizePdfText(report.companyName || '-');
  const safeCustomer = normalizePdfText(report.customerName || '-');
  const safeAddress = normalizePdfText(report.siteAddress || '-');
  const safeCleaner = normalizePdfText(report.cleanerName || '-');
  const safeRef = normalizePdfText(report.referenceCode);

  // Set PDF document metadata
  doc.setProperties({
    title: `Cleaning Completion Report - ${safeRef}`,
    subject: `Commercial cleaning report for ${safeCustomer}`,
    author: safeCompany,
    creator: 'CleanReport',
  });

  // ---------------------------------------------------------------------------
  // 1. Top Corporate Blue Header Band (0..31mm)
  // ---------------------------------------------------------------------------
  applyFillColor(doc, COLORS.brandBlue);
  doc.rect(0, 0, PAGE_WIDTH, 31, 'F');
  applyFillColor(doc, COLORS.brandBlueDark);
  doc.rect(0, 0, PAGE_WIDTH, 2.2, 'F');
  applyFillColor(doc, COLORS.brandBlueLight);
  doc.rect(0, 31, PAGE_WIDTH, 0.9, 'F');

  // Brand emblem (clean white rounded square with checkmark)
  applyFillColor(doc, COLORS.white);
  doc.roundedRect(MARGIN_X, 7.2, 9.5, 9.5, 1.8, 1.8, 'F');
  applyDrawColor(doc, COLORS.brandBlue);
  doc.setLineWidth(0.85);
  doc.line(MARGIN_X + 2.6, 12.1, MARGIN_X + 4.1, 13.7);
  doc.line(MARGIN_X + 4.1, 13.7, MARGIN_X + 7.1, 10.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  applyTextColor(doc, COLORS.white);
  doc.text('CleanReport', MARGIN_X + 12.5, 11.4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  applyTextColor(doc, COLORS.blueSubtleText);
  doc.text('Commercial Cleaning Documentation', MARGIN_X + 12.5, 15.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  applyTextColor(doc, COLORS.white);
  doc.text('Cleaning Completion Report', MARGIN_X, 25.2);

  // Right header metadata block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  applyTextColor(doc, COLORS.blueSubtleText);
  doc.text('REPORT REFERENCE', PAGE_WIDTH - MARGIN_X, 8.8, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.8);
  applyTextColor(doc, COLORS.white);
  doc.text(safeRef, PAGE_WIDTH - MARGIN_X, 13.4, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  applyTextColor(doc, COLORS.blueSubtleText);
  doc.text(`Cleaning Date: ${formattedCleaningDate}`, PAGE_WIDTH - MARGIN_X, 18.8, { align: 'right' });
  doc.text(`Generated: ${generatedAt}`, PAGE_WIDTH - MARGIN_X, 22.8, { align: 'right' });

  // Clean status indicator tag in header
  const headerStatusText = summary.overallStatus === 'Complete' ? 'STATUS: COMPLETE' : 'STATUS: ACTION NEEDED';
  const badgeW = summary.overallStatus === 'Complete' ? 31 : 39;
  const badgeX = PAGE_WIDTH - MARGIN_X - badgeW;
  applyFillColor(doc, COLORS.white);
  doc.roundedRect(badgeX, 24.4, badgeW, 4.7, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  applyTextColor(doc, summary.overallStatus === 'Complete' ? COLORS.successText : COLORS.dangerText);
  doc.text(headerStatusText, badgeX + badgeW / 2, 27.6, { align: 'center' });

  let y = 38;

  // ---------------------------------------------------------------------------
  // 2. Service Provider & Customer Information Cards (Dynamic height, no clipping)
  // ---------------------------------------------------------------------------
  const colGap = 6;
  const colWidth = (CONTENT_WIDTH - colGap) / 2;
  const textMaxW = colWidth - 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const companyLines = doc.splitTextToSize(safeCompany, textMaxW).slice(0, 2) as string[];
  const cleanerLines = doc.splitTextToSize(safeCleaner, textMaxW).slice(0, 1) as string[];
  const customerLines = doc.splitTextToSize(safeCustomer, textMaxW).slice(0, 2) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  const addressLines = doc.splitTextToSize(safeAddress, textMaxW).slice(0, 3) as string[];

  const leftNeededH = 12 + companyLines.length * 4.1 + 7 + cleanerLines.length * 4.1 + 5;
  const rightNeededH = 12 + customerLines.length * 4.1 + 7 + addressLines.length * 3.8 + 5;
  const detailsBoxH = Math.max(33, leftNeededH, rightNeededH);

  // Left card: Service Provider
  applyFillColor(doc, COLORS.softBg);
  applyDrawColor(doc, COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN_X, y, colWidth, detailsBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  applyTextColor(doc, COLORS.brandBlue);
  doc.text('SERVICE PROVIDER', MARGIN_X + 4.5, y + 6);

  let ly = y + 11.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Company name', MARGIN_X + 4.5, ly);
  ly += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  applyTextColor(doc, COLORS.brandNavy);
  doc.text(companyLines, MARGIN_X + 4.5, ly);
  ly += companyLines.length * 4.1 + 3.2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Assigned cleaner', MARGIN_X + 4.5, ly);
  ly += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  applyTextColor(doc, COLORS.brandNavy);
  doc.text(cleanerLines, MARGIN_X + 4.5, ly);

  // Right card: Customer & Site
  const rightX = MARGIN_X + colWidth + colGap;
  applyFillColor(doc, COLORS.softBg);
  applyDrawColor(doc, COLORS.borderLight);
  doc.roundedRect(rightX, y, colWidth, detailsBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  applyTextColor(doc, COLORS.brandBlue);
  doc.text('CUSTOMER & SITE INFORMATION', rightX + 4.5, y + 6);

  let ry = y + 11.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Customer', rightX + 4.5, ry);
  ry += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  applyTextColor(doc, COLORS.brandNavy);
  doc.text(customerLines, rightX + 4.5, ry);
  ry += customerLines.length * 4.1 + 3.2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Site address', rightX + 4.5, ry);
  ry += 3.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  applyTextColor(doc, COLORS.slateText);
  doc.text(addressLines, rightX + 4.5, ry);

  y += detailsBoxH + 5.5;

  // ---------------------------------------------------------------------------
  // 3. Summary Strip with Completion Progress Bar
  // ---------------------------------------------------------------------------
  const summaryH = 17.5;
  applyFillColor(doc, COLORS.blueTint);
  applyDrawColor(doc, COLORS.blueTintBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, summaryH, 1.5, 1.5, 'FD');

  const statWidth = CONTENT_WIDTH / 4;
  const statItems = [
    { label: 'COMPLETED', value: `${summary.completed} / ${summary.applicableTotal}`, color: COLORS.successText },
    { label: 'NOT COMPLETED', value: String(summary.notCompleted), color: summary.notCompleted > 0 ? COLORS.dangerText : COLORS.brandNavy },
    { label: 'NOT APPLICABLE', value: String(summary.notApplicable), color: COLORS.mutedText },
    { label: 'COMPLETION RATE', value: `${summary.completionRate}%`, color: COLORS.brandBlue },
  ];

  statItems.forEach((stat, index) => {
    const sx = MARGIN_X + index * statWidth + 4.5;
    if (index > 0) {
      applyDrawColor(doc, COLORS.blueTintBorder);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X + index * statWidth, y + 3, MARGIN_X + index * statWidth, y + 12.8);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    applyTextColor(doc, COLORS.mutedText);
    doc.text(stat.label, sx, y + 5.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.2);
    applyTextColor(doc, stat.color);
    doc.text(stat.value, sx, y + 11.4);
  });

  // Clean progress bar at bottom of summary strip
  const barX = MARGIN_X + 4.5;
  const barY = y + 13.7;
  const barW = CONTENT_WIDTH - 9;
  const barH = 1.6;
  applyFillColor(doc, COLORS.blueTintBorder);
  doc.roundedRect(barX, barY, barW, barH, 0.8, 0.8, 'F');
  if (summary.completionRate > 0) {
    const fillW = Math.max(2, (barW * summary.completionRate) / 100);
    applyFillColor(doc, summary.notCompleted > 0 ? COLORS.brandBlue : COLORS.successText);
    doc.roundedRect(barX, barY, fillW, barH, 0.8, 0.8, 'F');
  }

  y += summaryH + 7;

  // ---------------------------------------------------------------------------
  // 4. Cleaning Checklist Table
  // ---------------------------------------------------------------------------
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  applyTextColor(doc, COLORS.brandNavy);
  doc.text('Cleaning Checklist', MARGIN_X, y + 2.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  applyTextColor(doc, COLORS.mutedText);
  doc.text(
    `${report.checklist.length} inspection tasks  |  Recorded on ${formattedCleaningDate}`,
    PAGE_WIDTH - MARGIN_X,
    y + 2.5,
    { align: 'right' }
  );
  y += 5;

  const drawTableHeader = (headerY: number): number => {
    applyFillColor(doc, COLORS.brandNavy);
    doc.rect(MARGIN_X, headerY, CONTENT_WIDTH, 7.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    applyTextColor(doc, COLORS.white);
    doc.text('NO.', MARGIN_X + 3.5, headerY + 5);
    doc.text('TASK', MARGIN_X + 12, headerY + 5);
    doc.text('SCOPE OF WORK', MARGIN_X + 52, headerY + 5);
    doc.text('STATUS', PAGE_WIDTH - MARGIN_X - 4, headerY + 5, { align: 'right' });
    return headerY + 7.6;
  };

  y = drawTableHeader(y);
  let tableSegmentStartY = y;

  report.checklist.forEach((item, index) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const safeDesc = normalizePdfText(item.description);
    const descLines = doc.splitTextToSize(safeDesc, 84) as string[];
    const rowHeight = Math.max(11.6, descLines.length * 3.5 + 5.2);

    if (y + rowHeight > CONTENT_BOTTOM_LIMIT) {
      // Close border around current table segment before page break
      applyDrawColor(doc, COLORS.borderLight);
      doc.setLineWidth(0.3);
      doc.rect(MARGIN_X, tableSegmentStartY, CONTENT_WIDTH, y - tableSegmentStartY);

      doc.addPage('a4', 'portrait');
      drawContinuationHeader(doc, report);
      y = drawTableHeader(21);
      tableSegmentStartY = y;
    }

    applyFillColor(doc, index % 2 === 1 ? COLORS.softBg : COLORS.white);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowHeight, 'F');

    applyDrawColor(doc, COLORS.borderLight);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, y + rowHeight, PAGE_WIDTH - MARGIN_X, y + rowHeight);

    // Row number
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    applyTextColor(doc, COLORS.mutedText);
    doc.text(String(index + 1).padStart(2, '0'), MARGIN_X + 3.5, y + rowHeight / 2 + 1.2);

    // Task label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    applyTextColor(doc, COLORS.brandNavy);
    const labelLines = doc.splitTextToSize(normalizePdfText(item.label), 37) as string[];
    const labelY = y + (rowHeight - (labelLines.length - 1) * 3.8) / 2 + 1.1;
    doc.text(labelLines, MARGIN_X + 12, labelY);

    // Scope description
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    applyTextColor(doc, COLORS.slateText);
    const descBlockH = (descLines.length - 1) * 3.4;
    doc.text(descLines, MARGIN_X + 52, y + (rowHeight - descBlockH) / 2 + 1);

    // Status pill
    const statusLabel = getChecklistStatusLabel(item.status);
    const pillW = 32;
    const pillH = 5.6;
    const pillX = PAGE_WIDTH - MARGIN_X - pillW - 3.2;
    const pillY = y + (rowHeight - pillH) / 2;

    if (item.status === 'completed') {
      applyFillColor(doc, COLORS.successBg);
      applyDrawColor(doc, COLORS.successBorder);
      applyTextColor(doc, COLORS.successText);
    } else if (item.status === 'not_completed') {
      applyFillColor(doc, COLORS.dangerBg);
      applyDrawColor(doc, COLORS.dangerBorder);
      applyTextColor(doc, COLORS.dangerText);
    } else {
      applyFillColor(doc, COLORS.neutralBg);
      applyDrawColor(doc, COLORS.neutralBorder);
      applyTextColor(doc, COLORS.mutedText);
    }

    doc.setLineWidth(0.2);
    doc.roundedRect(pillX, pillY, pillW, pillH, 1.1, 1.1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.text(statusLabel, pillX + pillW / 2, pillY + 3.85, { align: 'center' });

    y += rowHeight;
  });

  // Outer vertical/bottom hairline around checklist rows
  applyDrawColor(doc, COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN_X, tableSegmentStartY, CONTENT_WIDTH, y - tableSegmentStartY);

  y += 7;

  // ---------------------------------------------------------------------------
  // 5. Additional Notes (wraps cleanly across pages if long)
  // ---------------------------------------------------------------------------
  const hasNotes = report.notes.trim().length > 0;
  y = drawWrappedTextBox(doc, report, y, {
    title: 'Additional Notes',
    body: hasNotes ? report.notes.trim() : 'No additional notes recorded for this visit.',
    isEmpty: !hasNotes,
    titleColor: COLORS.brandNavy,
    bgColor: COLORS.softBg,
    borderColor: COLORS.borderLight,
    textColor: hasNotes ? COLORS.slateText : COLORS.mutedText,
  });

  y += 6;

  // ---------------------------------------------------------------------------
  // 6. Issues Found (wraps cleanly across pages if long)
  // ---------------------------------------------------------------------------
  const hasIssues = report.issues.trim().length > 0;
  y = drawWrappedTextBox(doc, report, y, {
    title: hasIssues ? 'Issues Found - Action Required' : 'Issues Found',
    body: hasIssues
      ? report.issues.trim()
      : 'No issues, hazards, or access problems reported during this service visit.',
    isEmpty: !hasIssues,
    titleColor: hasIssues ? COLORS.dangerText : COLORS.brandNavy,
    bgColor: hasIssues ? COLORS.dangerBg : COLORS.softBg,
    borderColor: hasIssues ? COLORS.dangerBorder : COLORS.borderLight,
    textColor: hasIssues ? COLORS.dangerText : COLORS.mutedText,
  });

  y += 8;

  // ---------------------------------------------------------------------------
  // 7. Sign-Off & Verification Block
  // ---------------------------------------------------------------------------
  const signBlockHeight = 31;
  let signY = y;
  if (signY + signBlockHeight > CONTENT_BOTTOM_LIMIT) {
    doc.addPage('a4', 'portrait');
    drawContinuationHeader(doc, report);
    signY = 24;
  } else if (doc.getNumberOfPages() === 1) {
    // Anchor sign-off neatly toward bottom of page 1 when the report fits comfortably
    signY = Math.max(y, 240);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  applyTextColor(doc, COLORS.brandNavy);
  doc.text('Sign-Off & Verification', MARGIN_X, signY + 3);

  const sigBoxY = signY + 5.5;
  const sigBoxW = (CONTENT_WIDTH - 6) / 2;
  const sigBoxH = 25;

  // Cleaning operative sign-off
  applyFillColor(doc, COLORS.white);
  applyDrawColor(doc, COLORS.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN_X, sigBoxY, sigBoxW, sigBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('CLEANING OPERATIVE', MARGIN_X + 4.5, sigBoxY + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  applyTextColor(doc, COLORS.brandNavy);
  const sigCleanerLine = (doc.splitTextToSize(safeCleaner, sigBoxW - 9) as string[])[0] || '-';
  doc.text(sigCleanerLine, MARGIN_X + 4.5, sigBoxY + 10.5);

  applyDrawColor(doc, COLORS.border);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X + 4.5, sigBoxY + 18.8, MARGIN_X + sigBoxW - 4.5, sigBoxY + 18.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Signature', MARGIN_X + 4.5, sigBoxY + 22.4);
  doc.text(formattedCleaningDate, MARGIN_X + sigBoxW - 4.5, sigBoxY + 22.4, { align: 'right' });

  // Client sign-off
  const clientX = MARGIN_X + sigBoxW + 6;
  applyFillColor(doc, COLORS.white);
  applyDrawColor(doc, COLORS.border);
  doc.roundedRect(clientX, sigBoxY, sigBoxW, sigBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('CUSTOMER / SITE REPRESENTATIVE', clientX + 4.5, sigBoxY + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  applyTextColor(doc, COLORS.brandNavy);
  const sigCustomerLine = (doc.splitTextToSize(safeCustomer, sigBoxW - 9) as string[])[0] || '-';
  doc.text(sigCustomerLine, clientX + 4.5, sigBoxY + 10.5);

  applyDrawColor(doc, COLORS.border);
  doc.line(clientX + 4.5, sigBoxY + 18.8, clientX + sigBoxW - 4.5, sigBoxY + 18.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  applyTextColor(doc, COLORS.mutedText);
  doc.text('Signature', clientX + 4.5, sigBoxY + 22.4);
  doc.text('Date: ____ / ____ / ______', clientX + sigBoxW - 4.5, sigBoxY + 22.4, { align: 'right' });

  // ---------------------------------------------------------------------------
  // 8. Footer on every page (includes Reference, Date Generated, and Page Count)
  // ---------------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    drawFooter(doc, report.referenceCode, generatedAt, p, totalPages);
  }

  return {
    blob: doc.output('blob'),
    filename,
  };
}

export function downloadReportPdf(report: CleaningReport): string {
  const { blob, filename } = generateReportPdfBlob(report);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
