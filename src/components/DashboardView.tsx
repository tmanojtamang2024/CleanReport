import { ArrowRight, Download, Eye, FilePlus2, Pencil, RotateCcw } from 'lucide-react';
import type { CleaningReport, DashboardStats } from '../types/report';
import { formatDisplayDate, summarizeReportChecklist } from '../utils/reportLogic';
import { ReportOverallStatus } from './StatusText';

interface DashboardViewProps {
  reports: CleaningReport[];
  stats: DashboardStats;
  onCreateReport: () => void;
  onViewHistory: () => void;
  onPreviewReport: (report: CleaningReport) => void;
  onEditReport: (report: CleaningReport) => void;
  onDownloadPdf: (report: CleaningReport) => void;
  onRestoreDemoData: () => void;
}

export function DashboardView({
  reports,
  stats,
  onCreateReport,
  onViewHistory,
  onPreviewReport,
  onEditReport,
  onDownloadPdf,
  onRestoreDemoData,
}: DashboardViewProps) {
  const recentReports = reports.slice(0, 5);

  return (
    <div className="space-y-8 view-enter">
      {/* Focused Overview Hero Card */}
      <section className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-700 via-blue-700 to-blue-800 px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Commercial cleaning reports, ready to send.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-blue-100 sm:text-base">
              Record site inspections, verify every checklist task, flag maintenance issues, and download a formatted A4 PDF report straight from your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCreateReport}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-blue-800 shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Create Report
            </button>
            <button
              type="button"
              onClick={onViewHistory}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-blue-400/50 bg-blue-600/40 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-600/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              View History
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-column summary metrics */}
      <section aria-label="Reporting summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Saved reports</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.totalReports}
          </p>
          <p className="mt-1 text-xs text-slate-500">Stored in browser</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Task completion</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-blue-700 tabular-nums">
            {stats.completedTaskRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Excluding N/A items</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Action needed</p>
          <p
            className={`mt-2 text-3xl font-bold tracking-tight tabular-nums ${
              stats.reportsWithIssues > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {stats.reportsWithIssues}
          </p>
          <p className="mt-1 text-xs text-slate-500">Incomplete or issues</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">This month</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.reportsThisMonth}
          </p>
          <p className="mt-1 text-xs text-slate-500">Visits logged</p>
        </div>
      </section>

      {/* Recent Reports section */}
      <section aria-label="Recent reports" className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Reports</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest commercial cleaning completion records
            </p>
          </div>
          {reports.length > 0 && (
            <button
              type="button"
              onClick={onViewHistory}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              See all ({reports.length})
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentReports.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-slate-900">No reports saved yet</h3>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
              Create your first cleaning completion report or load example reports to explore the workflow.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onCreateReport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Create First Report
              </button>
              <button
                type="button"
                onClick={onRestoreDemoData}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                Load Demo Reports
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {recentReports.map((report) => {
              const summary = summarizeReportChecklist(report);
              return (
                <li
                  key={report.id}
                  className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <button
                        type="button"
                        onClick={() => onPreviewReport(report)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        {report.customerName}
                      </button>
                      <ReportOverallStatus status={summary.overallStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono tabular-nums text-slate-600">{report.referenceCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDisplayDate(report.cleaningDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{report.cleanerName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {summary.completed}/{summary.applicableTotal} tasks done
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewReport(report)}
                      aria-label={`Preview report ${report.referenceCode} for ${report.customerName}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditReport(report)}
                      aria-label={`Edit report ${report.referenceCode} for ${report.customerName}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadPdf(report)}
                      aria-label={`Download PDF for report ${report.referenceCode}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      PDF
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
