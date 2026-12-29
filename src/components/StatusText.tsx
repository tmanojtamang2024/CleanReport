import { AlertCircle, CheckCircle2, MinusCircle } from 'lucide-react';
import type { ChecklistStatus } from '../types/report';
import { getChecklistStatusLabel } from '../utils/reportLogic';

interface ChecklistStatusTextProps {
  status: ChecklistStatus;
}

export function ChecklistStatusText({ status }: ChecklistStatusTextProps) {
  const label = getChecklistStatusLabel(status);

  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }

  if (status === 'not_completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 whitespace-nowrap shrink-0">
      <MinusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

interface ReportOverallStatusProps {
  status: 'Complete' | 'Action Needed';
}

export function ReportOverallStatus({ status }: ReportOverallStatusProps) {
  if (status === 'Complete') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Complete
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Action needed
    </span>
  );
}
