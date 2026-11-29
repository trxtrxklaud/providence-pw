import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Edit3,
  Ban,
  Trash2,
  History,
  FileSpreadsheet,
  FileText,
  Download,
  RefreshCw,
  Filter,
  X,
  Trophy,
  AlertCircle,
} from 'lucide-react';
import adminService from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { useAppStore } from '@/store/useAppStore';
import Unauthorized from '@/screens/Unauthorized';
import ReasonModal from '@/components/shared/ReasonModal';
import ResultAuditTimeline, { type ResultAuditEntry } from '@/components/admin/ResultAuditTimeline';
import {
  buildGradeExportDataset,
  exportToCSV,
  formatGradeStatus,
  formatGradeTerm,
  GRADE_TERM_LABELS,
} from '@/utils/exportUtils';

interface AdminGradeRow {
  id: number;
  enrollment_id: number;
  subject: string;
  term: string | null;
  score: number | string;
  max_score: number | string;
  status: string;
  lock_version: number;
  return_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  deleted_at: string | null;
  enrollment?: {
    id: number;
    section_id?: number;
    student?: { id: number; first_name: string; last_name: string; student_code?: string | null } | null;
    section?: { id: number; name: string } | null;
    level?: { id: number; name: string } | null;
  } | null;
}

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: '', label: 'الكل' },
  { value: 'submitted', label: 'مُرسَل للمراجعة' },
  { value: 'returned', label: 'مُرجَع للمعلّم' },
  { value: 'published', label: 'مُعتمد ومنشور' },
  { value: 'cancelled', label: 'ملغى' },
  { value: 'draft', label: 'مسودة' },
];

const STATUS_BADGE_MAP: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  submitted: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  published: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  returned: 'bg-amber-50 text-amber-800 border border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border border-rose-200',
};

type ModalAction =
  | { type: 'return'; row: AdminGradeRow }
  | { type: 'edit'; row: AdminGradeRow }
  | { type: 'cancel'; row: AdminGradeRow }
  | { type: 'delete'; row: AdminGradeRow }
  | null;

export default function AdminResultsPage() {
  const { isPrimaryAdmin, hasPermission, isViewOnly } = useAuthStore();
  const isOffline = useAppStore((s) => s.isOffline);
  const primaryAdmin = isPrimaryAdmin();
  const viewOnly = isViewOnly();

  const canRead =
    primaryAdmin ||
    hasPermission('view_parents_students') ||
    hasPermission('review_grades') ||
    hasPermission('edit_grades') ||
    hasPermission('cancel_grades') ||
    hasPermission('delete_grades') ||
    hasPermission('view_only');

  const canReview = !viewOnly && (primaryAdmin || hasPermission('review_grades'));
  const canEdit = !viewOnly && (primaryAdmin || hasPermission('edit_grades'));
  const canCancel = !viewOnly && (primaryAdmin || hasPermission('cancel_grades'));
  const canSoftDelete = !viewOnly && primaryAdmin;

  const [viewMode, setViewMode] = useState<'queue' | 'logs'>('queue');
  const [workflowEnabled, setWorkflowEnabled] = useState<boolean>(true);
  const [rows, setRows] = useState<AdminGradeRow[]>([]);
  const [sections, setSections] = useState<Array<{ id: number; name: string; level?: { name?: string } | string | null }>>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sectionIdFilter, setSectionIdFilter] = useState<string>('');
  const [termFilter, setTermFilter] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('');
  const [includeDeleted, setIncludeDeleted] = useState<boolean>(false);

  // Reason / Edit modal
  const [modalAction, setModalAction] = useState<ModalAction>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  // Audits Drawer
  const [auditTarget, setAuditTarget] = useState<AdminGradeRow | null>(null);
  const [auditEntries, setAuditEntries] = useState<ResultAuditEntry[]>([]);
  const [loadingAudits, setLoadingAudits] = useState<boolean>(false);

  // Global audit logs tab
  const [globalLogs, setGlobalLogs] = useState<ResultAuditEntry[]>([]);
  const [loadingGlobalLogs, setLoadingGlobalLogs] = useState<boolean>(false);

  useEffect(() => {
    if (!canRead) return;
    adminService
      .getSections()
      .then((list: any[]) => {
        if (Array.isArray(list)) setSections(list);
      })
      .catch(() => {});
  }, [canRead]);

  const loadGrades = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const res = await adminService.getGrades({
        status: statusFilter || undefined,
        section_id: sectionIdFilter ? Number(sectionIdFilter) : undefined,
        term: termFilter || undefined,
        subject: subjectFilter.trim() || undefined,
        include_deleted: includeDeleted,
        per_page: 100,
      });
      setWorkflowEnabled(res?.workflow_enabled === true);
      const list = Array.isArray(res?.data?.data) ? res.data.data : [];
      setRows(list);
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        setWorkflowEnabled(false);
        setRows([]);
        return;
      }
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'تعذر تحميل قائمة الأعداد.',
      });
    } finally {
      setLoading(false);
    }
  }, [canRead, statusFilter, sectionIdFilter, termFilter, subjectFilter, includeDeleted]);

  const loadGlobalLogs = useCallback(async () => {
    if (!canRead) return;
    setLoadingGlobalLogs(true);
    try {
      const res = await adminService.getGradeAuditLogs({ per_page: 80 });
      setGlobalLogs(Array.isArray(res?.data?.data) ? res.data.data : []);
    } catch {
      setGlobalLogs([]);
    } finally {
      setLoadingGlobalLogs(false);
    }
  }, [canRead]);

  useEffect(() => {
    if (viewMode === 'queue') {
      void loadGrades();
    } else {
      void loadGlobalLogs();
    }
  }, [viewMode, loadGrades, loadGlobalLogs]);

  const openAuditsDrawer = async (row: AdminGradeRow) => {
    setAuditTarget(row);
    setAuditEntries([]);
    setLoadingAudits(true);
    try {
      const res = await adminService.getGradeAudits(row.id);
      setAuditEntries(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setAuditEntries([]);
    } finally {
      setLoadingAudits(false);
    }
  };

  const handlePublish = async (row: AdminGradeRow) => {
    if (isOffline) {
      setFeedback({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت. يمنع اعتماد أو نشر الأعداد الرسمية في وضع عدم الاتصال.',
      });
      return;
    }
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await adminService.publishGrade(row.id);
      setFeedback({ type: 'success', text: res?.message || 'تم اعتماد ونشر العدد للوليّ بنجاح.' });
      await loadGrades();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'تعذر اعتماد العدد.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleModalConfirm = async ({ reason, score }: { reason: string; score?: number }) => {
    if (!modalAction) return;
    if (isOffline) {
      setFeedback({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت. يمنع تنفيذ هذا الإجراء في وضع عدم الاتصال.',
      });
      setModalAction(null);
      return;
    }
    setActionBusy(true);
    setConflictMsg(null);
    setFeedback(null);

    try {
      if (modalAction.type === 'return') {
        const res = await adminService.returnGrade(modalAction.row.id, reason);
        setFeedback({ type: 'success', text: res?.message || 'تم إرجاع العدد للمعلّم.' });
      } else if (modalAction.type === 'edit') {
        const res = await adminService.updateGrade(modalAction.row.id, {
          score: Number(score),
          reason,
          expected_lock_version: modalAction.row.lock_version,
        });
        setFeedback({ type: 'success', text: res?.message || 'تم تعديل العدد وتوثيقه في التدقيق.' });
      } else if (modalAction.type === 'cancel') {
        const res = await adminService.cancelGrade(modalAction.row.id, reason);
        setFeedback({ type: 'success', text: res?.message || 'تم إلغاء العدد وإخفاؤه عن الأولياء.' });
      } else if (modalAction.type === 'delete') {
        const res = await adminService.softDeleteGrade(modalAction.row.id, reason);
        setFeedback({ type: 'success', text: res?.message || 'تم الحذف الناعم للعدد بنجاح.' });
      }
      setModalAction(null);
      await loadGrades();
    } catch (err: any) {
      if (err?.response?.status === 409 && err?.response?.data?.conflict) {
        const latest = err.response.data.current_result;
        setConflictMsg(
          `${err.response.data.message || 'تم تعديل السجل من جلسة أحدث.'}${
            latest ? ` القيمة الحالية: ${latest.score}/20 (الإصدار ${latest.lock_version}).` : ''
          }`
        );
        await loadGrades();
      } else {
        setFeedback({
          type: 'error',
          text: err?.response?.data?.message || err?.message || 'تعذر إتمام الإجراء.',
        });
        setModalAction(null);
      }
    } finally {
      setActionBusy(false);
    }
  };

  const exportRows = useMemo(() => {
    return rows.map((r) => {
      const st = r.enrollment?.student;
      const studentName = st ? `${st.first_name || ''} ${st.last_name || ''}`.trim() : '—';
      const levelRaw = r.enrollment?.level;
      const levelName = typeof levelRaw === 'object' && levelRaw ? levelRaw.name : '';
      return {
        level: levelName || '—',
        section: r.enrollment?.section?.name || '—',
        subject: r.subject,
        student_name: studentName,
        student_code: st?.student_code || null,
        score: r.score,
        term: r.term,
        status: r.status,
        deleted_at: r.deleted_at,
      };
    });
  }, [rows]);

  const handleExport = async (kind: 'xlsx' | 'csv' | 'pdf') => {
    const dataset = buildGradeExportDataset(exportRows, { includeStatus: true });
    if (dataset.rows.length === 0) {
      setFeedback({ type: 'error', text: 'لا توجد سجلات غير محذوفة متاحة للتصدير ضمن الفلاتر الحالية.' });
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `admin-grades-review-${stamp}`;

    if (kind === 'csv') {
      exportToCSV(filename, dataset.headers, dataset.rows);
    } else if (kind === 'xlsx') {
      const { exportToXlsx } = await import('@/utils/exportXlsx');
      exportToXlsx(filename, 'مراجعة الأعداد', dataset.headers, dataset.rows);
    } else {
      const { exportGradesToPdf } = await import('@/utils/exportPdf');
      await exportGradesToPdf({
        filename,
        title: 'كشف مراجعة واعتماد الأعداد',
        subtitle: `الحالة: ${statusFilter ? formatGradeStatus(statusFilter) : 'الكل'} | إجمالي السجلات: ${dataset.rows.length}`,
        headers: dataset.headers,
        rows: dataset.rows,
      });
    }
  };

  if (!canRead) {
    return <Unauthorized />;
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">مراجعة الأعداد واعتمادها</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              متابعة الأعداد المُرسَلة من المعلمين (على 20)، الاعتماد والنشر للأولياء، الإرجاع أو التعديل الموثق بالسبب، وسجل التدقيق.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              viewMode === 'queue'
                ? 'bg-purple-700 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
            }`}
          >
            طابور المراجعة
          </button>
          <button
            type="button"
            onClick={() => setViewMode('logs')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'logs'
                ? 'bg-purple-700 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>سجل التدقيق</span>
          </button>
        </div>
      </div>

      {!workflowEnabled ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-3xl p-8 text-center space-y-2">
          <p className="text-sm font-bold text-amber-800 dark:text-amber-200">هذه الوظيفة غير متاحة حالياً</p>
          <p className="text-xs text-amber-600 dark:text-amber-400">
            خدمة رصد ومراجعة وتثبيت الأعداد قيد الإعداد الإداري.
          </p>
        </div>
      ) : (
        <>
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {feedback.text}
              </span>
              <button type="button" onClick={() => setFeedback(null)} className="p-1 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {viewMode === 'queue' ? (
            <>
              {/* Filters + Export */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_TABS.map((tab) => (
                      <button
                        key={tab.value || 'all'}
                        type="button"
                        onClick={() => setStatusFilter(tab.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          statusFilter === tab.value
                            ? 'bg-purple-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleExport('xlsx')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport('csv')}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-200 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport('pdf')}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                  <select
                    value={sectionIdFilter}
                    onChange={(e) => setSectionIdFilter(e.target.value)}
                    className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-purple-600"
                  >
                    <option value="">كل الأقسام</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={termFilter}
                    onChange={(e) => setTermFilter(e.target.value)}
                    className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-purple-600"
                  >
                    <option value="">كل الفترات</option>
                    {Object.entries(GRADE_TERM_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl} ({k})
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="text"
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                      placeholder="تصفية بالمادة (مثلاً: الرياضيات)"
                      className="w-full pr-8 pl-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-purple-600"
                    />
                  </div>

                  <label className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeDeleted}
                      onChange={(e) => setIncludeDeleted(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span>عرض المحذوفات في التاريخ</span>
                  </label>
                </div>
              </div>

              {/* Queue Table */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs overflow-hidden">
                {loading ? (
                  <div className="py-14 text-center text-xs font-semibold text-slate-400 flex flex-col items-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-purple-600" />
                    <span>جاري تحميل طابور الأعداد...</span>
                  </div>
                ) : rows.length === 0 ? (
                  <div className="py-14 text-center text-xs font-semibold text-slate-400">
                    لا توجد أعداد مطابقة للفلاتر المحددة.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-700">
                        <tr>
                          <th className="py-3 px-4 font-bold">التلميذ</th>
                          <th className="py-3 px-3 font-bold">القسم / المستوى</th>
                          <th className="py-3 px-3 font-bold">المادة</th>
                          <th className="py-3 px-3 font-bold">الفترة</th>
                          <th className="py-3 px-3 font-bold text-center">العلامة</th>
                          <th className="py-3 px-3 font-bold">الحالة</th>
                          <th className="py-3 px-4 font-bold">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                        {rows.map((row) => {
                          const st = row.enrollment?.student;
                          const studentName = st ? `${st.first_name} ${st.last_name}`.trim() : `#${row.enrollment_id}`;
                          const levelObj = row.enrollment?.level;
                          const levelName = typeof levelObj === 'object' && levelObj ? levelObj.name : '';
                          const isDeleted = Boolean(row.deleted_at);
                          const statusBadge = isDeleted
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : STATUS_BADGE_MAP[row.status] || 'bg-slate-100 text-slate-700';

                          return (
                            <tr
                              key={row.id}
                              className={
                                isDeleted
                                  ? 'bg-rose-50/40 dark:bg-rose-950/10 opacity-80'
                                  : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/30'
                              }
                            >
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900 dark:text-white">{studentName}</div>
                                {st?.student_code && (
                                  <div className="text-[11px] text-slate-400" dir="ltr">
                                    {st.student_code}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <div className="font-semibold text-slate-700 dark:text-slate-200">
                                  {row.enrollment?.section?.name || '—'}
                                </div>
                                {levelName && <div className="text-[11px] text-slate-400">{levelName}</div>}
                              </td>
                              <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">{row.subject}</td>
                              <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{formatGradeTerm(row.term)}</td>
                              <td className="py-3 px-3 text-center">
                                <span className="inline-block px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-200 font-black">
                                  {Number(row.score)} / 20
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-bold ${statusBadge}`}>
                                  {formatGradeStatus(row.status, row.deleted_at)}
                                </span>
                                {row.return_reason && !isDeleted && (
                                  <div className="text-[10px] text-amber-700 mt-1 max-w-[180px] truncate" title={row.return_reason}>
                                    السبب: {row.return_reason}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {!isDeleted && canReview && row.status === 'submitted' && (
                                    <button
                                      type="button"
                                      disabled={isOffline || actionBusy}
                                      onClick={() => void handlePublish(row)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>نشر</span>
                                    </button>
                                  )}

                                  {!isDeleted &&
                                    canReview &&
                                    (row.status === 'submitted' || row.status === 'published') && (
                                      <button
                                        type="button"
                                        disabled={isOffline || actionBusy}
                                        onClick={() => {
                                          setConflictMsg(null);
                                          setModalAction({ type: 'return', row });
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>إرجاع</span>
                                      </button>
                                    )}

                                  {!isDeleted && canEdit && (
                                    <button
                                      type="button"
                                      disabled={isOffline || actionBusy}
                                      onClick={() => {
                                        setConflictMsg(null);
                                        setModalAction({ type: 'edit', row });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>تعديل</span>
                                    </button>
                                  )}

                                  {!isDeleted && canCancel && row.status !== 'cancelled' && (
                                    <button
                                      type="button"
                                      disabled={isOffline || actionBusy}
                                      onClick={() => {
                                        setConflictMsg(null);
                                        setModalAction({ type: 'cancel', row });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-rose-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <Ban className="w-3 h-3" />
                                      <span>إلغاء</span>
                                    </button>
                                  )}

                                  {!isDeleted && canSoftDelete && (
                                    <button
                                      type="button"
                                      disabled={isOffline || actionBusy}
                                      onClick={() => {
                                        setConflictMsg(null);
                                        setModalAction({ type: 'delete', row });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold inline-flex items-center gap-1 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>حذف ناعم</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => void openAuditsDrawer(row)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-200 cursor-pointer"
                                  >
                                    <History className="w-3 h-3" />
                                    <span>التدقيق</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  سجل تدقيق الأعداد الكامل (قبل وبعد + الفاعل + السبب)
                </h2>
                <button
                  type="button"
                  onClick={() => void loadGlobalLogs()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث</span>
                </button>
              </div>
              <ResultAuditTimeline audits={globalLogs} loading={loadingGlobalLogs} />
            </div>
          )}
        </>
      )}

      {/* Reason / Edit Modal */}
      <ReasonModal
        open={modalAction !== null}
        title={
          modalAction?.type === 'return'
            ? 'إرجاع العدد للمعلّم للتدقيق'
            : modalAction?.type === 'edit'
              ? 'تعديل العدد من الإدارة (موثق بالسبب)'
              : modalAction?.type === 'cancel'
                ? 'إلغاء العدد المعتمد'
                : 'الحذف الناعم للعدد (للمدير الرئيسي فقط)'
        }
        description={
          modalAction?.type === 'delete'
            ? 'الحذف الناعم يخفي العدد عن الأولياء ويحتفظ به موسوماً «محذوف» في سجل التدقيق والتاريخ دون حذف مادي.'
            : modalAction?.type === 'cancel'
              ? 'إلغاء العدد يمسح تاريخ النشر فوراً ويجعله غير ظاهر للأولياء مع تسجيل السبب.'
              : undefined
        }
        confirmLabel={
          modalAction?.type === 'return'
            ? 'تأكيد الإرجاع'
            : modalAction?.type === 'edit'
              ? 'حفظ التعديل'
              : modalAction?.type === 'cancel'
                ? 'تأكيد الإلغاء'
                : 'تأكيد الحذف الناعم'
        }
        confirmTone={modalAction?.type === 'delete' || modalAction?.type === 'cancel' ? 'rose' : modalAction?.type === 'return' ? 'amber' : 'purple'}
        withScoreInput={modalAction?.type === 'edit'}
        initialScore={modalAction?.row.score ?? ''}
        conflictMessage={conflictMsg}
        loading={actionBusy}
        onClose={() => {
          setModalAction(null);
          setConflictMsg(null);
        }}
        onConfirm={handleModalConfirm}
      />

      {/* Row Audits Modal */}
      {auditTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          dir="rtl"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col border border-slate-100 dark:border-slate-700 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  سجل حركات العدد #{auditTarget.id} — {auditTarget.subject}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {auditTarget.enrollment?.student
                    ? `${auditTarget.enrollment.student.first_name} ${auditTarget.enrollment.student.last_name}`
                    : `التسجيل #${auditTarget.enrollment_id}`}
                  {' · '}
                  الحالة الحالية: {formatGradeStatus(auditTarget.status, auditTarget.deleted_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <ResultAuditTimeline audits={auditEntries} loading={loadingAudits} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
