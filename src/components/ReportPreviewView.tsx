import { ArrowLeft, Download, Pencil, Printer, Trash2 } from 'lucide-react';
import type { CleaningReport } from '../types/report';
import { ReportPreviewSheet } from './ReportPreviewSheet';

interface ReportPreviewViewProps {
  report: CleaningReport;
  onBack: () => void;
  onEdit: (report: CleaningReport) => void;
  onDownloadPdf: (report: CleaningReport) => void;
  onRequestDelete: (report: CleaningReport) => void;
}

export function ReportPreviewView({
  report,
  onBack,
  onEdit,
  onDownloadPdf,
  onRequestDelete,
}: ReportPreviewViewProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 view-enter">
      {/* Action toolbar */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          Back to History
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(report)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(report)}
            aria-label={`Delete report ${report.referenceCode}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Delete
          </button>
          <button
            type="button"
            onClick={() => onDownloadPdf(report)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Download A4 PDF
          </button>
        </div>
      </div>

      {/* Rendered A4 Sheet */}
      <ReportPreviewSheet report={report} />
    </div>
  );
}
