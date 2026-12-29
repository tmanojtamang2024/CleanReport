import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyReportUpdate,
  buildNewReport,
  calculateDashboardStats,
  createDefaultChecklist,
  filterReports,
  formatDisplayDate,
  formatPdfFilename,
  generateReferenceCode,
  parseStoredReports,
  summarizeReportChecklist,
  validateReportInput,
} from './reportLogic';
import { createSeedReports } from '../data/seedReports';

test('default checklist contains the exact five required commercial cleaning tasks', () => {
  const checklist = createDefaultChecklist();
  assert.deepEqual(
    checklist.map((item) => item.label),
    [
      'Floors cleaned',
      'Toilets cleaned',
      'Surfaces disinfected',
      'Bins emptied',
      'Kitchen cleaned',
    ]
  );
  assert.equal(checklist.every((item) => item.status === 'completed'), true);
});

test('summarizeReportChecklist excludes not applicable from completion rate and flags issues', () => {
  const checklist = createDefaultChecklist('completed');
  checklist[4].status = 'not_applicable';

  const cleanSummary = summarizeReportChecklist({ checklist, issues: '' });
  assert.equal(cleanSummary.completed, 4);
  assert.equal(cleanSummary.notCompleted, 0);
  assert.equal(cleanSummary.notApplicable, 1);
  assert.equal(cleanSummary.applicableTotal, 4);
  assert.equal(cleanSummary.completionRate, 100);
  assert.equal(cleanSummary.overallStatus, 'Complete');

  checklist[1].status = 'not_completed';
  const incompleteSummary = summarizeReportChecklist({ checklist, issues: '' });
  assert.equal(incompleteSummary.completed, 3);
  assert.equal(incompleteSummary.notCompleted, 1);
  assert.equal(incompleteSummary.completionRate, 75);
  assert.equal(incompleteSummary.overallStatus, 'Action Needed');

  const issueOnlySummary = summarizeReportChecklist({
    checklist: createDefaultChecklist('completed'),
    issues: 'Leaking tap in washroom.',
  });
  assert.equal(issueOnlySummary.hasIssues, true);
  assert.equal(issueOnlySummary.overallStatus, 'Action Needed');
});

test('validateReportInput reports missing required fields and accepts valid input', () => {
  const invalid = validateReportInput({
    companyName: '   ',
    customerName: '',
    siteAddress: '',
    cleaningDate: 'invalid',
    cleanerName: '',
    checklist: createDefaultChecklist(),
    notes: '',
    issues: '',
  });
  assert.ok(invalid.companyName);
  assert.ok(invalid.customerName);
  assert.ok(invalid.siteAddress);
  assert.ok(invalid.cleaningDate);
  assert.ok(invalid.cleanerName);

  const valid = validateReportInput({
    companyName: 'Apex Clean',
    customerName: 'North Office',
    siteAddress: '10 High Street',
    cleaningDate: '2026-12-29',
    cleanerName: 'Sam Patel',
    checklist: createDefaultChecklist(),
    notes: 'All good',
    issues: '',
  });
  assert.deepEqual(valid, {});
});

test('calculateDashboardStats computes accurate totals and monthly counts', () => {
  const seeds = createSeedReports();
  const stats = calculateDashboardStats(seeds, new Date('2026-12-29T12:00:00Z'));

  assert.equal(stats.totalReports, 5);
  assert.equal(stats.reportsThisMonth, 4);
  assert.equal(stats.reportsWithIssues, 2);
  // 24 applicable tasks total across 5 seed reports, 22 completed = 92%
  assert.equal(stats.completedTaskRate, 92);

  const emptyStats = calculateDashboardStats([]);
  assert.deepEqual(emptyStats, {
    totalReports: 0,
    completedTaskRate: 0,
    reportsWithIssues: 0,
    reportsThisMonth: 0,
  });
});

test('filterReports filters by status and case-insensitive search query', () => {
  const seeds = createSeedReports();
  assert.equal(filterReports(seeds, '', 'all').length, 5);
  assert.equal(filterReports(seeds, '', 'complete').length, 3);
  assert.equal(filterReports(seeds, '', 'attention').length, 2);
  assert.equal(filterReports(seeds, 'dental', 'all').length, 1);
  assert.equal(filterReports(seeds, 'CR-2026-1042', 'all')[0].customerName, 'Meridian Financial Group');
  assert.equal(filterReports(seeds, 'nonexistent-site', 'all').length, 0);
});

test('buildNewReport, applyReportUpdate, and reference code increment work deterministically', () => {
  const seeds = createSeedReports();
  assert.equal(generateReferenceCode(seeds, '2026-12-29'), 'CR-2026-1043');

  const created = buildNewReport(
    {
      companyName: '  Sparkle Commercial  ',
      customerName: '  Vertex Labs  ',
      siteAddress: '200 Science Park',
      cleaningDate: '2026-12-29',
      cleanerName: 'Lina Chen',
      checklist: createDefaultChecklist('completed'),
      notes: '  Completed after hours.  ',
      issues: '',
    },
    seeds
  );
  assert.equal(created.referenceCode, 'CR-2026-1043');
  assert.equal(created.companyName, 'Sparkle Commercial');
  assert.equal(created.customerName, 'Vertex Labs');
  assert.equal(created.notes, 'Completed after hours.');

  const updated = applyReportUpdate(created, {
    companyName: created.companyName,
    customerName: 'Vertex Bio Labs',
    siteAddress: created.siteAddress,
    cleaningDate: created.cleaningDate,
    cleanerName: created.cleanerName,
    checklist: created.checklist,
    notes: 'Updated notes',
    issues: 'Low soap dispenser',
  });
  assert.equal(updated.id, created.id);
  assert.equal(updated.referenceCode, created.referenceCode);
  assert.equal(updated.customerName, 'Vertex Bio Labs');
  assert.equal(updated.issues, 'Low soap dispenser');
});

test('formatDisplayDate, formatPdfFilename, and parseStoredReports handle edge cases', () => {
  assert.equal(formatDisplayDate('2026-12-28'), '28 Dec 2026');
  assert.equal(
    formatPdfFilename({
      referenceCode: 'CR-2026-1042',
      customerName: 'Meridian Financial Group',
      cleaningDate: '2026-12-28',
    }),
    'CleanReport-CR-2026-1042-meridian-financial-group-2026-12-28.pdf'
  );

  assert.equal(parseStoredReports(null), null);
  assert.equal(parseStoredReports('{broken json'), null);
  assert.deepEqual(parseStoredReports('[]'), []);
  assert.equal(parseStoredReports(JSON.stringify(createSeedReports()))?.length, 5);
});
