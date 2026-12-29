export type ChecklistStatus = 'completed' | 'not_completed' | 'not_applicable';

export interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  status: ChecklistStatus;
}

export interface CleaningReport {
  id: string;
  referenceCode: string;
  companyName: string;
  customerName: string;
  siteAddress: string;
  cleaningDate: string;
  cleanerName: string;
  checklist: ChecklistItem[];
  notes: string;
  issues: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportFormInput {
  companyName: string;
  customerName: string;
  siteAddress: string;
  cleaningDate: string;
  cleanerName: string;
  checklist: ChecklistItem[];
  notes: string;
  issues: string;
}

export type ReportFormErrors = Partial<Record<'companyName' | 'customerName' | 'siteAddress' | 'cleaningDate' | 'cleanerName', string>>;

export type ReportFilter = 'all' | 'complete' | 'attention';

export type AppView = 'dashboard' | 'create' | 'edit' | 'history' | 'preview';

export interface ChecklistSummary {
  completed: number;
  notCompleted: number;
  notApplicable: number;
  applicableTotal: number;
  total: number;
  completionRate: number;
  hasIssues: boolean;
  overallStatus: 'Complete' | 'Action Needed';
}

export interface DashboardStats {
  totalReports: number;
  completedTaskRate: number;
  reportsWithIssues: number;
  reportsThisMonth: number;
}
