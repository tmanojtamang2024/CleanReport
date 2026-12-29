import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FilePlus2,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { ReportFormView } from './components/ReportFormView';
import { ReportHistoryView } from './components/ReportHistoryView';
import { ReportPreviewView } from './components/ReportPreviewView';
import type { AppView, CleaningReport, ReportFormInput } from './types/report';
import { downloadReportPdf } from './utils/pdfGenerator';
import {
  applyReportUpdate,
  buildNewReport,
  calculateDashboardStats,
  createEmptyFormInput,
  loadReportsFromStorage,
  resetDemoReportsInStorage,
  saveReportsToStorage,
  sortReportsByDateDesc,
} from './utils/reportLogic';

interface ToastMessage {
  id: number;
  text: string;
}

export default function App() {
  const [reports, setReports] = useState<CleaningReport[]>(() => loadReportsFromStorage());
  const [view, setView] = useState<AppView>('dashboard');
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<CleaningReport | null>(null);
  const [pendingResetDemo, setPendingResetDemo] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveReportsToStorage(reports);
  }, [reports]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const stats = useMemo(() => calculateDashboardStats(reports), [reports]);

  const activeReport = useMemo(
    () => reports.find((item) => item.id === activeReportId) ?? null,
    [reports, activeReportId]
  );

  const mostRecentCompany = reports[0]?.companyName ?? '';

  const openCreateForm = useCallback(() => {
    setActiveReportId(null);
    setFormKey((prev) => prev + 1);
    setView('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openEditForm = useCallback((report: CleaningReport) => {
    setActiveReportId(report.id);
    setFormKey((prev) => prev + 1);
    setView('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPreview = useCallback((report: CleaningReport) => {
    setActiveReportId(report.id);
    setView('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateTo = useCallback((nextView: 'dashboard' | 'history') => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleDownloadPdf = useCallback(
    (report: CleaningReport) => {
      try {
        const filename = downloadReportPdf(report);
        showToast(`Downloaded ${filename}`);
      } catch {
        showToast('Could not generate the PDF file. Please try again.');
      }
    },
    [showToast]
  );

  const handleSaveReport = useCallback(
    (input: ReportFormInput, downloadAfterSave: boolean) => {
      if (view === 'edit' && activeReport) {
        const updated = applyReportUpdate(activeReport, input);
        setReports((prev) =>
          sortReportsByDateDesc(prev.map((item) => (item.id === updated.id ? updated : item)))
        );
        setActiveReportId(updated.id);
        setView('preview');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (downloadAfterSave) {
          handleDownloadPdf(updated);
        } else {
          showToast(`Updated report ${updated.referenceCode}`);
        }
        return;
      }

      const created = buildNewReport(input, reports);
      setReports((prev) => sortReportsByDateDesc([created, ...prev]));
      setActiveReportId(created.id);
      setView('preview');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (downloadAfterSave) {
        handleDownloadPdf(created);
      } else {
        showToast(`Saved report ${created.referenceCode}`);
      }
    },
    [view, activeReport, reports, handleDownloadPdf, showToast]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    const deletedRef = pendingDelete.referenceCode;
    const deletedId = pendingDelete.id;
    setReports((prev) => prev.filter((item) => item.id !== deletedId));
    setPendingDelete(null);

    if (view === 'preview' && activeReportId === deletedId) {
      setActiveReportId(null);
      setView('history');
    }
    showToast(`Deleted report ${deletedRef}`);
  }, [pendingDelete, view, activeReportId, showToast]);

  const handleRestoreDemoData = useCallback(() => {
    if (reports.length > 0) {
      setPendingResetDemo(true);
      return;
    }
    const restored = resetDemoReportsInStorage();
    setReports(restored);
    showToast('Loaded demonstration reports');
  }, [reports.length, showToast]);

  const handleConfirmResetDemo = useCallback(() => {
    const restored = resetDemoReportsInStorage();
    setReports(restored);
    setPendingResetDemo(false);
    setActiveReportId(null);
    if (view === 'preview' || view === 'edit') {
      setView('history');
    }
    showToast('Reset to demonstration reports');
  }, [view, showToast]);

  const navItems: ReadonlyArray<{
    id: 'dashboard' | 'create' | 'history';
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      mobileLabel: 'Dashboard',
      icon: LayoutDashboard,
      active: view === 'dashboard',
      onClick: () => navigateTo('dashboard'),
    },
    {
      id: 'create',
      label: 'Create Report',
      mobileLabel: 'New Report',
      icon: FilePlus2,
      active: view === 'create' || view === 'edit',
      onClick: openCreateForm,
    },
    {
      id: 'history',
      label: 'Report History',
      mobileLabel: 'History',
      icon: Clock,
      active: view === 'history' || view === 'preview',
      onClick: () => navigateTo('history'),
    },
  ];

  const pageBreadcrumb =
    view === 'dashboard'
      ? 'Dashboard'
      : view === 'create'
        ? 'Create Report'
        : view === 'edit'
          ? 'Edit Report'
          : view === 'preview'
            ? `Report Preview${activeReport ? ` / ${activeReport.referenceCode}` : ''}`
            : 'Report History';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[248px] lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-slate-100">
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            CleanReport
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-current={item.active ? 'page' : undefined}
                className={`flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  item.active
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 px-6 py-4">
          <p className="text-xs leading-relaxed text-slate-500">
            Reports are saved locally in this browser. Export any report as an A4 PDF to share with clients.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header (compact 56px on mobile, 64px on desktop) */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:h-16 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2 lg:hidden whitespace-nowrap shrink-0"
              aria-label="CleanReport home"
            >
              <BrandMark className="h-7 w-7 shrink-0" />
              <span className="font-display text-base font-bold tracking-tight text-slate-900">
                CleanReport
              </span>
            </button>
            <span className="hidden lg:block text-sm font-semibold text-slate-700 truncate">
              {pageBreadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {view === 'preview' && activeReport && (
              <span className="text-xs font-medium text-slate-500 font-mono tabular-nums lg:hidden">
                {activeReport.referenceCode}
              </span>
            )}
            <span className="hidden sm:inline-block text-xs text-slate-500 whitespace-nowrap">
              {reports.length} {reports.length === 1 ? 'report' : 'reports'} saved locally
            </span>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-8 lg:pb-12">
          {view === 'dashboard' && (
            <DashboardView
              reports={reports}
              stats={stats}
              onCreateReport={openCreateForm}
              onViewHistory={() => navigateTo('history')}
              onPreviewReport={openPreview}
              onEditReport={openEditForm}
              onDownloadPdf={handleDownloadPdf}
              onRestoreDemoData={handleRestoreDemoData}
            />
          )}

          {view === 'create' && (
            <ReportFormView
              key={`create-${formKey}`}
              mode="create"
              initialValue={createEmptyFormInput(mostRecentCompany)}
              existingReports={reports}
              onSave={handleSaveReport}
              onCancel={() => navigateTo('dashboard')}
            />
          )}

          {view === 'edit' && activeReport && (
            <ReportFormView
              key={`edit-${activeReport.id}-${formKey}`}
              mode="edit"
              editingReport={activeReport}
              existingReports={reports}
              initialValue={{
                companyName: activeReport.companyName,
                customerName: activeReport.customerName,
                siteAddress: activeReport.siteAddress,
                cleaningDate: activeReport.cleaningDate,
                cleanerName: activeReport.cleanerName,
                checklist: activeReport.checklist.map((item) => ({ ...item })),
                notes: activeReport.notes,
                issues: activeReport.issues,
              }}
              onSave={handleSaveReport}
              onCancel={() => openPreview(activeReport)}
            />
          )}

          {view === 'history' && (
            <ReportHistoryView
              reports={reports}
              onCreateReport={openCreateForm}
              onPreviewReport={openPreview}
              onEditReport={openEditForm}
              onDownloadPdf={handleDownloadPdf}
              onRequestDelete={setPendingDelete}
              onRestoreDemoData={handleRestoreDemoData}
            />
          )}

          {view === 'preview' && activeReport && (
            <ReportPreviewView
              report={activeReport}
              onBack={() => navigateTo('history')}
              onEdit={openEditForm}
              onDownloadPdf={handleDownloadPdf}
              onRequestDelete={setPendingDelete}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (64px height; top 56px + bottom 64px = 120px / 844px = 14.2%) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-3 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                item.active ? 'text-blue-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0 view-enter"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span className="truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete cleaning report?"
        description={
          pendingDelete
            ? `Report ${pendingDelete.referenceCode} for ${pendingDelete.customerName} will be permanently removed from this browser.`
            : ''
        }
        confirmLabel="Delete Report"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Reset demo data confirmation dialog */}
      <ConfirmDialog
        open={pendingResetDemo}
        title="Reset to demo reports?"
        description="This replaces your currently saved reports in this browser with the five CleanReport demonstration records."
        confirmLabel="Reset Demo Reports"
        destructive
        onConfirm={handleConfirmResetDemo}
        onCancel={() => setPendingResetDemo(false)}
      />
    </div>
  );
}
