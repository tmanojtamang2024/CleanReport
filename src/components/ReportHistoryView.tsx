import { useMemo, useState } from 'react';
import { Download, Eye, FilePlus2, Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react';
import type { CleaningReport, ReportFilter } from '../types/report';
import {
  filterReports,
  formatDisplayDate,
  summarizeReportChecklist,
} from '../utils/reportLogic';
import { ReportOverallStatus } from './StatusText';

interface ReportHistoryViewProps {
  reports: CleaningReport[];
  onCreateReport: () => void;
  onPreviewReport: (report: CleaningReport) => void;
  onEditReport: (report: CleaningReport) => void;
  onDownloadPdf: (report: CleaningReport) => void;
  onRequestDelete: (report: CleaningReport) => void;
  onRestoreDemoData: () => void;
}

export function ReportHistoryView({
  reports,
  onCreateReport,
  onPreviewReport,
  onEditReport,
  onDownloadPdf,
  onRequestDelete,
  onRestoreDemoData,
}: ReportHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReportFilter>('all');

  const counts = useMemo(() => {
    let complete = 0;
    let attention = 0;
    for (const report of reports) {
      if (summarizeReportChecklist(report).overallStatus === 'Complete') {
        complete += 1;
      } else {
        attention += 1;
      }
    }
    return { all: reports.length, complete, attention };
  }, [reports]);

  const filteredReports = useMemo(
    () => filterReports(reports, query, statusFilter),
    [reports, query, statusFilter]
  );

  const hasActiveFilters = query.trim().length > 0 || statusFilter !== 'all';

  return (
    <div className="space-y-6 view-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, preview, edit, download PDF copies, or remove saved cleaning reports.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateReport}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Create Report
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer, site, cleaner, or reference..."
            aria-label="Search report history"
            className="block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start lg:self-auto"
          role="group"
          aria-label="Filter reports by status"
        >
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'complete', label: `Complete (${counts.complete})` },
              { id: 'attention', label: `Action needed (${counts.attention})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results container */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {reports.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-base font-semibold text-slate-900">Your report history is empty</h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
              Saved reports will appear here automatically. Create a new report or restore the sample demonstration records.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onCreateReport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Create Report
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
        ) : filteredReports.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h2 className="text-base font-semibold text-slate-900">No matching reports</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Try a different search term or reset your status filter.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                }}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th scope="col" className="px-5 py-3.5">Reference</th>
                    <th scope="col" className="px-4 py-3.5">Customer &amp; Site</th>
                    <th scope="col" className="px-4 py-3.5">Date</th>
                    <th scope="col" className="px-4 py-3.5">Cleaner</th>
                    <th scope="col" className="px-4 py-3.5">Result</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredReports.map((report) => {
                    const summary = summarizeReportChecklist(report);
                    return (
                      <tr key={report.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-4 align-middle whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                            {report.referenceCode}
                          </span>
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <button
                            type="button"
                            onClick={() => onPreviewReport(report)}
                            className="font-semibold text-slate-900 hover:text-blue-700 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            {report.customerName}
                          </button>
                          <p className="mt-0.5 text-xs text-slate-500 max-w-xs truncate">
                            {report.siteAddress}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle whitespace-nowrap text-xs font-medium tabular-nums text-slate-700">
                          {formatDisplayDate(report.cleaningDate)}
                        </td>
                        <td className="px-4 py-4 align-middle whitespace-nowrap text-xs text-slate-700">
                          {report.cleanerName}
                        </td>
                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <ReportOverallStatus status={summary.overallStatus} />
                            <span className="text-xs text-slate-500 tabular-nums">
                              {summary.completed}/{summary.applicableTotal} tasks done
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 align-middle whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewReport(report)}
                              aria-label={`View report ${report.referenceCode}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditReport(report)}
                              aria-label={`Edit report ${report.referenceCode}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadPdf(report)}
                              aria-label={`Download PDF for ${report.referenceCode}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 whitespace-nowrap shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestDelete(report)}
                              aria-label={`Delete report ${report.referenceCode} for ${report.customerName}`}
                              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 shrink-0"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card List */}
            <ul className="divide-y divide-slate-200 md:hidden">
              {filteredReports.map((report) => {
                const summary = summarizeReportChecklist(report);
                return (
                  <li key={report.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                          {report.referenceCode}
                        </p>
                        <button
                          type="button"
                          onClick={() => onPreviewReport(report)}
                          className="mt-0.5 text-left text-base font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {report.customerName}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                          {report.siteAddress}
                        </p>
                      </div>
                      <ReportOverallStatus status={summary.overallStatus} />
                    </div>

                    <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span>{formatDisplayDate(report.cleaningDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{report.cleanerName}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {summary.completed}/{summary.applicableTotal} tasks done
                      </span>
                    </p>

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onPreviewReport(report)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditReport(report)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadPdf(report)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-blue-50 px-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(report)}
                        aria-label={`Delete report ${report.referenceCode}`}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-200 bg-white px-2 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {/* Quiet reset demo utility */}
      {reports.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onRestoreDemoData}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Reset demo reports
          </button>
        </div>
      )}
    </div>
  );
}
