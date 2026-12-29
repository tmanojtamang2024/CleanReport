import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Download, Eye, FileEdit, MinusCircle, Save } from 'lucide-react';
import type {
  ChecklistStatus,
  CleaningReport,
  ReportFormErrors,
  ReportFormInput,
} from '../types/report';
import {
  generateReferenceCode,
  summarizeReportChecklist,
  validateReportInput,
} from '../utils/reportLogic';
import { ReportPreviewSheet } from './ReportPreviewSheet';

interface ReportFormViewProps {
  mode: 'create' | 'edit';
  initialValue: ReportFormInput;
  existingReports: CleaningReport[];
  editingReport?: CleaningReport | null;
  onSave: (input: ReportFormInput, downloadAfterSave: boolean) => void;
  onCancel: () => void;
}

const STATUS_OPTIONS: ReadonlyArray<{
  value: ChecklistStatus;
  label: string;
  activeClass: string;
  icon: typeof CheckCircle2;
}> = [
  {
    value: 'completed',
    label: 'Completed',
    activeClass: 'bg-emerald-700 text-white shadow-sm',
    icon: CheckCircle2,
  },
  {
    value: 'not_completed',
    label: 'Not Completed',
    activeClass: 'bg-red-700 text-white shadow-sm',
    icon: AlertCircle,
  },
  {
    value: 'not_applicable',
    label: 'Not Applicable',
    activeClass: 'bg-slate-700 text-white shadow-sm',
    icon: MinusCircle,
  },
];

export function ReportFormView({
  mode,
  initialValue,
  existingReports,
  editingReport,
  onSave,
  onCancel,
}: ReportFormViewProps) {
  const [form, setForm] = useState<ReportFormInput>(initialValue);
  const [errors, setErrors] = useState<ReportFormErrors>({});
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const previewRefCode = useMemo(() => {
    if (mode === 'edit' && editingReport) {
      return editingReport.referenceCode;
    }
    return generateReferenceCode(existingReports, form.cleaningDate);
  }, [mode, editingReport, existingReports, form.cleaningDate]);

  const previewReport: CleaningReport = useMemo(
    () => ({
      id: editingReport?.id ?? 'live-preview',
      referenceCode: previewRefCode,
      companyName: form.companyName,
      customerName: form.customerName,
      siteAddress: form.siteAddress,
      cleaningDate: form.cleaningDate,
      cleanerName: form.cleanerName,
      checklist: form.checklist,
      notes: form.notes,
      issues: form.issues,
      createdAt: editingReport?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [editingReport, previewRefCode, form]
  );

  const summary = useMemo(
    () => summarizeReportChecklist({ checklist: form.checklist, issues: form.issues }),
    [form.checklist, form.issues]
  );

  const updateField = <K extends keyof Omit<ReportFormInput, 'checklist'>>(
    key: K,
    value: ReportFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (submitAttempted && key in errors) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof ReportFormErrors];
        return next;
      });
    }
  };

  const updateChecklistStatus = (itemId: string, status: ChecklistStatus) => {
    setForm((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === itemId ? { ...item, status } : item
      ),
    }));
  };

  const markAllCompleted = () => {
    setForm((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) => ({ ...item, status: 'completed' })),
    }));
  };

  const handleSubmit = (downloadAfterSave: boolean) => {
    setSubmitAttempted(true);
    const validationErrors = validateReportInput(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setMobileTab('form');
      const firstKey = Object.keys(validationErrors)[0];
      const fieldEl = document.getElementById(`field-${firstKey}`);
      fieldEl?.focus();
      fieldEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    onSave(form, downloadAfterSave);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSubmit(false);
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="space-y-6 view-enter">
      {/* Header & mode switch on mobile/tablet */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'edit' ? `Edit Report ${previewRefCode}` : 'Create Cleaning Report'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete the site details and checklist below. Your report saves locally and exports as an A4 PDF.
          </p>
        </div>

        {/* Toggle for mobile/tablet preview */}
        <div
          className="inline-flex rounded-lg bg-slate-100 p-1 xl:hidden self-start"
          role="tablist"
          aria-label="Report editor view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'form'}
            onClick={() => setMobileTab('form')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              mobileTab === 'form'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileEdit className="h-4 w-4 shrink-0" aria-hidden="true" />
            Form
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'preview'}
            onClick={() => setMobileTab('preview')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              mobileTab === 'preview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            Live Preview
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleFormSubmit}
          noValidate
          className={`space-y-6 xl:col-span-7 ${mobileTab === 'preview' ? 'hidden xl:block' : 'block'}`}
        >
          {errorCount > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Please complete all required fields</p>
                <p className="mt-0.5 text-red-700">
                  {errorCount} required {errorCount === 1 ? 'field needs' : 'fields need'} attention before saving this report.
                </p>
              </div>
            </div>
          )}

          {/* Section 1: Site & Service Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">1. Job &amp; Site Details</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Reference <span className="font-mono tabular-nums text-slate-700">{previewRefCode}</span> · All fields required
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label htmlFor="field-companyName" className="block text-sm font-medium text-slate-700">
                  Company name
                </label>
                <input
                  id="field-companyName"
                  type="text"
                  value={form.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                  placeholder="e.g. Apex Commercial Hygiene Ltd"
                  aria-invalid={Boolean(errors.companyName)}
                  aria-describedby={errors.companyName ? 'error-companyName' : undefined}
                  className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                    errors.companyName
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {errors.companyName && (
                  <p id="error-companyName" className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.companyName}
                  </p>
                )}
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="field-customerName" className="block text-sm font-medium text-slate-700">
                  Customer name
                </label>
                <input
                  id="field-customerName"
                  type="text"
                  value={form.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="e.g. Meridian Financial Group"
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? 'error-customerName' : undefined}
                  className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                    errors.customerName
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {errors.customerName && (
                  <p id="error-customerName" className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="field-siteAddress" className="block text-sm font-medium text-slate-700">
                  Site address
                </label>
                <input
                  id="field-siteAddress"
                  type="text"
                  value={form.siteAddress}
                  onChange={(e) => updateField('siteAddress', e.target.value)}
                  placeholder="e.g. 45 Bishopsgate, Floor 8, London EC2N 3AH"
                  aria-invalid={Boolean(errors.siteAddress)}
                  aria-describedby={errors.siteAddress ? 'error-siteAddress' : undefined}
                  className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                    errors.siteAddress
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {errors.siteAddress && (
                  <p id="error-siteAddress" className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.siteAddress}
                  </p>
                )}
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="field-cleaningDate" className="block text-sm font-medium text-slate-700">
                  Cleaning date
                </label>
                <input
                  id="field-cleaningDate"
                  type="date"
                  value={form.cleaningDate}
                  onChange={(e) => updateField('cleaningDate', e.target.value)}
                  aria-invalid={Boolean(errors.cleaningDate)}
                  aria-describedby={errors.cleaningDate ? 'error-cleaningDate' : undefined}
                  className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                    errors.cleaningDate
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {errors.cleaningDate && (
                  <p id="error-cleaningDate" className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.cleaningDate}
                  </p>
                )}
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="field-cleanerName" className="block text-sm font-medium text-slate-700">
                  Cleaner name
                </label>
                <input
                  id="field-cleanerName"
                  type="text"
                  value={form.cleanerName}
                  onChange={(e) => updateField('cleanerName', e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  aria-invalid={Boolean(errors.cleanerName)}
                  aria-describedby={errors.cleanerName ? 'error-cleanerName' : undefined}
                  className={`mt-1.5 block min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                    errors.cleanerName
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {errors.cleanerName && (
                  <p id="error-cleanerName" className="mt-1.5 text-xs font-medium text-red-700">
                    {errors.cleanerName}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Cleaning Checklist */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">2. Cleaning Checklist</h2>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {summary.completed} completed · {summary.notCompleted} not completed · {summary.notApplicable} not applicable
                </p>
              </div>
              <button
                type="button"
                onClick={markAllCompleted}
                className="min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
              >
                Mark all completed
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {form.checklist.map((item) => (
                <div key={item.id} className="p-5 sm:px-6">
                  <div className="flex flex-col gap-3.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label={`Status for ${item.label}`}
                      className="grid grid-cols-1 gap-1.5 rounded-lg bg-slate-100 p-1 sm:grid-cols-3"
                    >
                      {STATUS_OPTIONS.map((option) => {
                        const isSelected = item.status === option.value;
                        const Icon = option.icon;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => updateChecklistStatus(item.id, option.value)}
                            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap ${
                              isSelected
                                ? option.activeClass
                                : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Notes & Issues */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">3. Additional Notes &amp; Issues Found</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Optional details printed directly on the customer A4 PDF report
              </p>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="field-notes" className="block text-sm font-medium text-slate-700">
                  Additional notes <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="field-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Restocked consumables, special requests completed, alarm reset time..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="field-issues" className="block text-sm font-medium text-slate-700">
                  Issues found <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="field-issues"
                  rows={3}
                  value={form.issues}
                  onChange={(e) => updateField('issues', e.target.value)}
                  placeholder="Leaks, locked rooms, broken fixtures, safety hazards, or missing supplies..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
          </section>

          {/* Form Action Footer */}
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
              >
                <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                {mode === 'edit' ? 'Save Changes' : 'Save Report'}
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Save &amp; Download PDF
              </button>
            </div>
          </div>
        </form>

        {/* Live Preview Column */}
        <aside
          aria-label="Live A4 PDF preview"
          className={`xl:col-span-5 xl:sticky xl:top-6 ${mobileTab === 'form' ? 'hidden xl:block' : 'block'}`}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Live A4 PDF preview</h2>
            <span className="text-xs text-slate-500">Updates as you type</span>
          </div>
          <ReportPreviewSheet report={previewReport} compact />
        </aside>
      </div>
    </div>
  );
}
