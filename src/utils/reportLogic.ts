import { DEFAULT_CHECKLIST_TEMPLATES, createSeedReports } from '../data/seedReports';
import type {
  ChecklistItem,
  ChecklistStatus,
  ChecklistSummary,
  CleaningReport,
  DashboardStats,
  ReportFilter,
  ReportFormErrors,
  ReportFormInput,
} from '../types/report';

export const STORAGE_KEY_REPORTS = 'cleanreport_reports_v1';
export const STORAGE_KEY_INITIALIZED = 'cleanreport_initialized_v1';

export function createDefaultChecklist(defaultStatus: ChecklistStatus = 'completed'): ChecklistItem[] {
  return DEFAULT_CHECKLIST_TEMPLATES.map((item) => ({
    ...item,
    status: defaultStatus,
  }));
}

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyFormInput(defaultCompany = ''): ReportFormInput {
  return {
    companyName: defaultCompany,
    customerName: '',
    siteAddress: '',
    cleaningDate: getTodayDateString(),
    cleanerName: '',
    checklist: createDefaultChecklist('completed'),
    notes: '',
    issues: '',
  };
}

export function getChecklistStatusLabel(status: ChecklistStatus): string {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'not_completed':
      return 'Not Completed';
    case 'not_applicable':
      return 'Not Applicable';
  }
}

export function summarizeReportChecklist(report: Pick<CleaningReport, 'checklist' | 'issues'>): ChecklistSummary {
  let completed = 0;
  let notCompleted = 0;
  let notApplicable = 0;

  for (const item of report.checklist) {
    if (item.status === 'completed') completed += 1;
    else if (item.status === 'not_completed') notCompleted += 1;
    else notApplicable += 1;
  }

  const applicableTotal = completed + notCompleted;
  const total = report.checklist.length;
  const completionRate = applicableTotal === 0 ? 100 : Math.round((completed / applicableTotal) * 100);
  const hasIssues = report.issues.trim().length > 0;
  const overallStatus: 'Complete' | 'Action Needed' =
    notCompleted > 0 || hasIssues ? 'Action Needed' : 'Complete';

  return {
    completed,
    notCompleted,
    notApplicable,
    applicableTotal,
    total,
    completionRate,
    hasIssues,
    overallStatus,
  };
}

export function calculateDashboardStats(reports: CleaningReport[], referenceDate: Date = new Date()): DashboardStats {
  if (reports.length === 0) {
    return {
      totalReports: 0,
      completedTaskRate: 0,
      reportsWithIssues: 0,
      reportsThisMonth: 0,
    };
  }

  const targetMonthPrefix = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`;
  let totalCompleted = 0;
  let totalApplicable = 0;
  let reportsWithIssues = 0;
  let reportsThisMonth = 0;

  for (const report of reports) {
    const summary = summarizeReportChecklist(report);
    totalCompleted += summary.completed;
    totalApplicable += summary.applicableTotal;

    if (summary.overallStatus === 'Action Needed') {
      reportsWithIssues += 1;
    }

    if (report.cleaningDate.startsWith(targetMonthPrefix)) {
      reportsThisMonth += 1;
    }
  }

  const completedTaskRate = totalApplicable === 0 ? 100 : Math.round((totalCompleted / totalApplicable) * 100);

  return {
    totalReports: reports.length,
    completedTaskRate,
    reportsWithIssues,
    reportsThisMonth,
  };
}

export function validateReportInput(input: ReportFormInput): ReportFormErrors {
  const errors: ReportFormErrors = {};

  if (!input.companyName.trim()) {
    errors.companyName = 'Enter the cleaning company name.';
  }
  if (!input.customerName.trim()) {
    errors.customerName = 'Enter the customer or client name.';
  }
  if (!input.siteAddress.trim()) {
    errors.siteAddress = 'Enter the site address where cleaning took place.';
  }
  if (!input.cleaningDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.cleaningDate.trim())) {
    errors.cleaningDate = 'Select a valid cleaning date.';
  }
  if (!input.cleanerName.trim()) {
    errors.cleanerName = 'Enter the assigned cleaner name.';
  }

  return errors;
}

export function generateReferenceCode(existingReports: CleaningReport[], cleaningDate: string): string {
  const year = cleaningDate.slice(0, 4) || String(new Date().getFullYear());
  let maxNumber = 1000;

  for (const report of existingReports) {
    const match = report.referenceCode.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  return `CR-${year}-${maxNumber + 1}`;
}

export function buildNewReport(input: ReportFormInput, existingReports: CleaningReport[]): CleaningReport {
  const nowIso = new Date().toISOString();
  const uniqueSuffix = Math.random().toString(36).slice(2, 7);
  const referenceCode = generateReferenceCode(existingReports, input.cleaningDate);

  return {
    id: `report-${Date.now()}-${uniqueSuffix}`,
    referenceCode,
    companyName: input.companyName.trim(),
    customerName: input.customerName.trim(),
    siteAddress: input.siteAddress.trim(),
    cleaningDate: input.cleaningDate.trim(),
    cleanerName: input.cleanerName.trim(),
    checklist: input.checklist.map((item) => ({ ...item })),
    notes: input.notes.trim(),
    issues: input.issues.trim(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function applyReportUpdate(existing: CleaningReport, input: ReportFormInput): CleaningReport {
  return {
    ...existing,
    companyName: input.companyName.trim(),
    customerName: input.customerName.trim(),
    siteAddress: input.siteAddress.trim(),
    cleaningDate: input.cleaningDate.trim(),
    cleanerName: input.cleanerName.trim(),
    checklist: input.checklist.map((item) => ({ ...item })),
    notes: input.notes.trim(),
    issues: input.issues.trim(),
    updatedAt: new Date().toISOString(),
  };
}

export function sortReportsByDateDesc(reports: CleaningReport[]): CleaningReport[] {
  return [...reports].sort((a, b) => {
    const dateCompare = b.cleaningDate.localeCompare(a.cleaningDate);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function filterReports(
  reports: CleaningReport[],
  query: string,
  filter: ReportFilter
): CleaningReport[] {
  const normalizedQuery = query.trim().toLowerCase();

  return sortReportsByDateDesc(reports).filter((report) => {
    if (filter !== 'all') {
      const summary = summarizeReportChecklist(report);
      if (filter === 'complete' && summary.overallStatus !== 'Complete') return false;
      if (filter === 'attention' && summary.overallStatus !== 'Action Needed') return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [
      report.referenceCode,
      report.companyName,
      report.customerName,
      report.siteAddress,
      report.cleanerName,
      report.cleaningDate,
      report.notes,
      report.issues,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function formatDisplayDate(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatPdfFilename(report: Pick<CleaningReport, 'referenceCode' | 'customerName' | 'cleaningDate'>): string {
  const safeCustomer = report.customerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'site';

  return `CleanReport-${report.referenceCode}-${safeCustomer}-${report.cleaningDate}.pdf`;
}

export function parseStoredReports(raw: string | null): CleaningReport[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item): item is CleaningReport =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.companyName === 'string' &&
        typeof item.customerName === 'string' &&
        Array.isArray(item.checklist)
    );
  } catch {
    return null;
  }
}

export function loadReportsFromStorage(): CleaningReport[] {
  try {
    const initialized = window.localStorage.getItem(STORAGE_KEY_INITIALIZED);
    const raw = window.localStorage.getItem(STORAGE_KEY_REPORTS);
    const parsed = parseStoredReports(raw);

    if (parsed !== null) {
      return sortReportsByDateDesc(parsed);
    }

    if (initialized === 'true') {
      return [];
    }

    const seeded = createSeedReports();
    window.localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(seeded));
    window.localStorage.setItem(STORAGE_KEY_INITIALIZED, 'true');
    return sortReportsByDateDesc(seeded);
  } catch {
    return sortReportsByDateDesc(createSeedReports());
  }
}

export function saveReportsToStorage(reports: CleaningReport[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(reports));
    window.localStorage.setItem(STORAGE_KEY_INITIALIZED, 'true');
  } catch {
    // Storage quota or privacy mode fallback: keep in-memory state working cleanly
  }
}

export function resetDemoReportsInStorage(): CleaningReport[] {
  const seeded = sortReportsByDateDesc(createSeedReports());
  saveReportsToStorage(seeded);
  return seeded;
}
