import { Check } from 'lucide-react';
import type { CleaningReport } from '../types/report';
import { formatDisplayDate, summarizeReportChecklist } from '../utils/reportLogic';
import { ChecklistStatusText } from './StatusText';

interface ReportPreviewSheetProps {
  report: CleaningReport;
  compact?: boolean;
}

export function ReportPreviewSheet({ report, compact = false }: ReportPreviewSheetProps) {
  const summary = summarizeReportChecklist(report);
  const formattedDate = formatDisplayDate(report.cleaningDate);
  const hasIssues = report.issues.trim().length > 0;

  return (
    <article
      className={`print-only-sheet mx-auto w-full rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm overflow-hidden ${
        compact ? 'text-[13px]' : 'max-w-[794px]'
      }`}
      aria-label={`A4 preview for report ${report.referenceCode}`}
    >
      {/* Blue Header Band matching the generated A4 PDF */}
      <header
        className={`bg-blue-700 text-white ${
          compact ? 'px-5 py-5' : 'px-6 py-6 sm:px-8 sm:py-7'
        }`}
      >
        <div
          className={
            compact
              ? 'flex flex-col gap-4'
              : 'flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between'
          }
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-blue-700">
                <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-none tracking-tight">CleanReport</p>
                <p className="mt-1 text-xs text-blue-100">Commercial Hygiene Documentation</p>
              </div>
            </div>
            <h2
              className={`mt-4 font-bold tracking-tight text-white ${
                compact ? 'text-xl leading-tight' : 'text-2xl'
              }`}
            >
              Cleaning Completion Report
            </h2>
          </div>

          <div
            className={
              compact
                ? 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-blue-500/50 pt-3'
                : 'sm:text-right shrink-0'
            }
          >
            <div>
              {!compact && <p className="text-xs font-medium text-blue-100">Report reference</p>}
              <p
                className={`font-mono font-semibold tabular-nums text-white whitespace-nowrap ${
                  compact ? 'text-sm' : 'mt-0.5 text-base'
                }`}
              >
                {report.referenceCode}
              </p>
            </div>
            <div className={compact ? 'flex items-center gap-2 text-xs text-blue-100' : ''}>
              <p className={`${compact ? '' : 'mt-2 text-xs text-blue-100'} tabular-nums whitespace-nowrap`}>
                {compact ? formattedDate : `Cleaned on ${formattedDate}`}
              </p>
              {compact && <span aria-hidden="true">·</span>}
              <p className={`${compact ? 'font-semibold text-white' : 'mt-1 text-xs font-semibold text-white'} whitespace-nowrap`}>
                {compact ? summary.overallStatus : `Status: ${summary.overallStatus}`}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className={`space-y-6 ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
        {/* Metadata block */}
        <section
          className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 sm:gap-4'}`}
          aria-label="Report details"
        >
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/80">
            <p className="text-xs font-semibold text-blue-700">Service provider</p>
            <dl className={`mt-2.5 ${compact ? 'grid grid-cols-2 gap-3' : 'space-y-2.5'}`}>
              <div className="min-w-0">
                <dt className="text-xs text-slate-500">Company</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 break-words">
                  {report.companyName || <span className="italic font-normal text-slate-400">Not entered</span>}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-slate-500">Assigned cleaner</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 break-words">
                  {report.cleanerName || <span className="italic font-normal text-slate-400">Not entered</span>}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200/80">
            <p className="text-xs font-semibold text-blue-700">Client &amp; site details</p>
            <dl className="mt-2.5 space-y-2">
              <div>
                <dt className="text-xs text-slate-500">Customer</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 break-words">
                  {report.customerName || <span className="italic font-normal text-slate-400">Not entered</span>}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Site address</dt>
                <dd className="mt-0.5 text-sm text-slate-700 leading-snug break-words">
                  {report.siteAddress || <span className="italic text-slate-400">Not entered</span>}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Completion summary strip */}
        <section
          className={`rounded-lg border border-blue-200/80 bg-blue-50/70 overflow-hidden ${
            compact
              ? 'grid grid-cols-2'
              : 'grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-blue-200/80'
          }`}
          aria-label="Checklist summary"
        >
          <div className={`px-4 py-3 flex flex-col justify-between ${compact ? 'border-b border-r border-blue-200/80' : ''}`}>
            <p className="text-xs font-medium text-slate-600 whitespace-nowrap">Completed</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700">
              {summary.completed} / {summary.applicableTotal}
            </p>
          </div>
          <div className={`px-4 py-3 flex flex-col justify-between ${compact ? 'border-b border-blue-200/80' : ''}`}>
            <p className="text-xs font-medium text-slate-600 whitespace-nowrap">Not completed</p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${summary.notCompleted > 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {summary.notCompleted}
            </p>
          </div>
          <div className={`px-4 py-3 flex flex-col justify-between ${compact ? 'border-r border-blue-200/80' : ''}`}>
            <p className="text-xs font-medium text-slate-600 whitespace-nowrap">Not applicable</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-600">
              {summary.notApplicable}
            </p>
          </div>
          <div className="px-4 py-3 flex flex-col justify-between">
            <p className="text-xs font-medium text-slate-600 whitespace-nowrap">Completion rate</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-blue-700">
              {summary.completionRate}%
            </p>
          </div>
        </section>

        {/* Checklist table */}
        <section aria-label="Cleaning checklist">
          <div className="flex items-baseline justify-between gap-2 pb-2.5">
            <h3 className="text-sm font-bold text-slate-900">Cleaning Checklist</h3>
            {!compact && <p className="text-xs text-slate-500">Inspection status recorded on site</p>}
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200">
            {compact ? (
              <div className="flex items-center justify-between bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                <span>Task</span>
                <span>Status</span>
              </div>
            ) : (
              <div className="hidden sm:grid sm:grid-cols-12 sm:gap-4 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">
                <span className="col-span-4">Task</span>
                <span className="col-span-5">Scope of work</span>
                <span className="col-span-3 text-right">Status</span>
              </div>
            )}

            <ul className="divide-y divide-slate-200">
              {report.checklist.map((item, idx) =>
                compact ? (
                  <li
                    key={item.id}
                    className={`px-4 py-3 ${idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-sm text-slate-900">{item.label}</span>
                      <ChecklistStatusText status={item.status} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </li>
                ) : (
                  <li
                    key={item.id}
                    className={`flex flex-col gap-1.5 px-4 py-3 sm:grid sm:grid-cols-12 sm:items-center sm:gap-4 ${
                      idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="sm:col-span-4 font-semibold text-sm text-slate-900">
                      {item.label}
                    </div>
                    <div className="sm:col-span-5 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </div>
                    <div className="sm:col-span-3 sm:flex sm:justify-end pt-1 sm:pt-0">
                      <ChecklistStatusText status={item.status} />
                    </div>
                  </li>
                )
              )}
            </ul>
          </div>
        </section>

        {/* Notes & Issues */}
        <section className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Additional Notes</h3>
            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap break-words">
              {report.notes.trim() ? (
                report.notes
              ) : (
                <span className="italic text-slate-400">No additional notes recorded for this visit.</span>
              )}
            </div>
          </div>

          <div>
            <h3 className={`text-sm font-bold ${hasIssues ? 'text-red-700' : 'text-slate-900'}`}>
              {hasIssues ? 'Issues Found — Action Required' : 'Issues Found'}
            </h3>
            <div
              className={`mt-2 rounded-lg border p-3.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                hasIssues
                  ? 'border-red-200 bg-red-50/70 text-red-900'
                  : 'border-slate-200 bg-slate-50 text-slate-500 italic'
              }`}
            >
              {hasIssues
                ? report.issues
                : 'No issues, hazards, or access problems reported during this service visit.'}
            </div>
          </div>
        </section>

        {/* Sign-off section */}
        <section className="pt-1" aria-label="Sign-off verification">
          <h3 className="text-sm font-bold text-slate-900">Sign-Off &amp; Verification</h3>
          <div className={`mt-3 grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 sm:gap-4'}`}>
            <div className="rounded-lg border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Cleaning operative</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {report.cleanerName || '—'}
              </p>
              <div className="mt-6 border-t border-slate-300 pt-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Signature</span>
                <span className="tabular-nums">{formattedDate}</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Client / site representative</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {report.customerName || '—'}
              </p>
              <div className="mt-6 border-t border-slate-300 pt-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Signature</span>
                <span>Date signed</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-slate-200 pt-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
          <span>CleanReport · Ref {report.referenceCode}</span>
          <span>A4 Portrait PDF format</span>
        </footer>
      </div>
    </article>
  );
}
