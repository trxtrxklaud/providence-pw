import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Download,
  Upload,
  Lock,
  FileText,
  X,
} from 'lucide-react';
import type {
  MockExamAttendanceStatus,
  MockExamScoreSheetResponse,
  MockExamStudentScoreRow,
  CsvImportResult,
} from '@/services/mockExamService';

type RowSaveState = 'saved' | 'unsaved' | 'saving' | 'failed';

interface LocalRowDraft {
  attendance_status: MockExamAttendanceStatus;
  raw_score_text: string;
  lock_version: number;
  save_state: RowSaveState;
  error_message: string | null;
  conflict_server_row: MockExamStudentScoreRow | null;
  pending_idempotency_key: string | null;
}

interface MobileScoreSheetEditorProps {
  sheet: MockExamScoreSheetResponse;
  readOnly: boolean;
  isTeacherMode?: boolean;
  onSaveRow: (payload: {
    enrollment_id: number;
    student_id: number;
    attendance_status: MockExamAttendanceStatus;
    raw_score: number | null;
    expected_lock_version: number;
    idempotency_key: string;
    reason?: string;
  }) => Promise<{ score: MockExamStudentScoreRow; idempotent_replay?: boolean }>;
  onDownloadCsvTemplate: () => Promise<string>;
  onImportCsv: (payload: {
    csv_content: string;
    file_name?: string;
    mode: 'preview' | 'commit';
    reason?: string;
    expected_lock_versions?: Record<string, number>;
  }) => Promise<CsvImportResult>;
  onSheetUpdated: () => Promise<void>;
}

const STATUS_OPTIONS: Array<{
  key: MockExamAttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    key: 'pending',
    label: 'لم يُدخل عدد بعد',
    activeClass: 'bg-slate-700 text-white border-slate-700',
  },
  {
    key: 'present',
    label: 'حاضر',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
  },
  {
    key: 'absent_excused',
    label: 'غائب بعذر',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  {
    key: 'absent_unexcused',
    label: 'غائب دون عذر',
    activeClass: 'bg-rose-600 text-white border-rose-600',
  },
];

function makeIdempotencyKey(enrollmentId: number, lockVersion: number): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `save-${enrollmentId}-v${lockVersion}-${Date.now()}-${rand}`;
}

export default function MobileScoreSheetEditor({
  sheet,
  readOnly,
  isTeacherMode = false,
  onSaveRow,
  onDownloadCsvTemplate,
  onImportCsv,
  onSheetUpdated,
}: MobileScoreSheetEditorProps) {
  const [drafts, setDrafts] = useState<Record<number, LocalRowDraft>>({});
  const [postPublishReason, setPostPublishReason] = useState('');

  // CSV Modal State
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvContent, setCsvContent] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | undefined>(undefined);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvResult, setCsvResult] = useState<CsvImportResult | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  const isPublished = sheet.cycle.is_published;
  const effectiveReadOnly = readOnly || (isTeacherMode && isPublished);

  useEffect(() => {
    const next: Record<number, LocalRowDraft> = {};
    for (const st of sheet.students) {
      next[st.enrollment_id] = {
        attendance_status: st.attendance_status,
        raw_score_text:
          st.attendance_status === 'present' && st.raw_score !== null
            ? String(st.raw_score)
            : '',
        lock_version: st.lock_version,
        save_state: 'saved',
        error_message: null,
        conflict_server_row: null,
        pending_idempotency_key: null,
      };
    }
    setDrafts(next);
  }, [sheet]);

  const executeRowSave = async (
    student: MockExamStudentScoreRow,
    targetStatus: MockExamAttendanceStatus,
    targetScoreText: string,
    reuseIdempotencyKey?: string | null
  ) => {
    if (effectiveReadOnly) return;

    const currentDraft = drafts[student.enrollment_id];
    if (!currentDraft) return;

    if (isPublished && postPublishReason.trim() === '') {
      setDrafts((prev) => ({
        ...prev,
        [student.enrollment_id]: {
          ...prev[student.enrollment_id],
          attendance_status: targetStatus,
          raw_score_text: targetScoreText,
          save_state: 'failed',
          error_message: 'هذه الدورة منشورة؛ يجب كتابة سبب التعديل في الحقل العلوي قبل الحفظ.',
        },
      }));
      return;
    }

    let parsedScore: number | null = null;
    if (targetStatus === 'present') {
      const trimmed = targetScoreText.trim().replace(',', '.');
      if (trimmed === '') {
        // عند اختيار «حاضر» قبل كتابة الرقم، نبقيه «غير محفوظ» دون تحويل الفارغ إلى صفر
        setDrafts((prev) => ({
          ...prev,
          [student.enrollment_id]: {
            ...prev[student.enrollment_id],
            attendance_status: targetStatus,
            raw_score_text: targetScoreText,
            save_state: 'unsaved',
            error_message: 'أدخل العدد الفعلي (بما فيه 0 عند الصفر الفعلي) لحفظ الحالة «حاضر».',
          },
        }));
        return;
      }

      const num = Number(trimmed);
      if (Number.isNaN(num) || num < 0 || num > sheet.subject.max_score) {
        setDrafts((prev) => ({
          ...prev,
          [student.enrollment_id]: {
            ...prev[student.enrollment_id],
            attendance_status: targetStatus,
            raw_score_text: targetScoreText,
            save_state: 'failed',
            error_message: `العدد يجب أن يكون بين 0 و ${sheet.subject.max_score}.`,
          },
        }));
        return;
      }
      parsedScore = Math.round(num * 100) / 100;
    }

    const idemKey =
      reuseIdempotencyKey ||
      currentDraft.pending_idempotency_key ||
      makeIdempotencyKey(student.enrollment_id, currentDraft.lock_version);

    setDrafts((prev) => ({
      ...prev,
      [student.enrollment_id]: {
        ...prev[student.enrollment_id],
        attendance_status: targetStatus,
        raw_score_text: targetStatus === 'present' ? targetScoreText : '',
        save_state: 'saving',
        error_message: null,
        conflict_server_row: null,
        pending_idempotency_key: idemKey,
      },
    }));

    try {
      const res = await onSaveRow({
        enrollment_id: student.enrollment_id,
        student_id: student.student_id,
        attendance_status: targetStatus,
        raw_score: parsedScore,
        expected_lock_version: currentDraft.lock_version,
        idempotency_key: idemKey,
        reason: isPublished ? postPublishReason.trim() : undefined,
      });

      const savedRow = res.score;
      setDrafts((prev) => ({
        ...prev,
        [student.enrollment_id]: {
          attendance_status: savedRow.attendance_status,
          raw_score_text:
            savedRow.attendance_status === 'present' && savedRow.raw_score !== null
              ? String(savedRow.raw_score)
              : '',
          lock_version: savedRow.lock_version,
          save_state: 'saved',
          error_message: null,
          conflict_server_row: null,
          pending_idempotency_key: null,
        },
      }));
    } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 409 && data?.current_score) {
        const serverRow: MockExamStudentScoreRow = data.current_score;
        setDrafts((prev) => ({
          ...prev,
          [student.enrollment_id]: {
            ...prev[student.enrollment_id],
            save_state: 'failed',
            error_message:
              data.message ||
              'تعارض في الحفظ: تم تعديل هذا السجل من جلسة أخرى. راجع القيمة الأحدث أدناه.',
            conflict_server_row: serverRow,
            pending_idempotency_key: null,
          },
        }));
        return;
      }

      const firstValidationMsg = data?.errors
        ? (Object.values(data.errors).flat()[0] as string)
        : null;

      setDrafts((prev) => ({
        ...prev,
        [student.enrollment_id]: {
          ...prev[student.enrollment_id],
          save_state: 'failed',
          error_message:
            firstValidationMsg || data?.message || 'فشل الحفظ؛ تحقق من الاتصال وأعد المحاولة.',
          pending_idempotency_key: idemKey,
        },
      }));
    }
  };

  const handleStatusSelect = (student: MockExamStudentScoreRow, nextStatus: MockExamAttendanceStatus) => {
    if (effectiveReadOnly) return;
    const currentDraft = drafts[student.enrollment_id];
    if (!currentDraft) return;

    if (nextStatus !== 'present') {
      void executeRowSave(student, nextStatus, '', null);
    } else {
      // عند التبديل إلى «حاضر»، ننتظر إدخال العدد الفعلي (أو نحفظه إن كان مدخلاً)
      if (currentDraft.raw_score_text.trim() !== '') {
        void executeRowSave(student, 'present', currentDraft.raw_score_text, null);
      } else {
        setDrafts((prev) => ({
          ...prev,
          [student.enrollment_id]: {
            ...prev[student.enrollment_id],
            attendance_status: 'present',
            save_state: 'unsaved',
            error_message: 'أدخل العدد الفعلي ثم اضغط حفظ أو انتقل للخانة التالية.',
            pending_idempotency_key: null,
          },
        }));
      }
    }
  };

  const handleScoreTextChange = (enrollmentId: number, val: string) => {
    if (effectiveReadOnly) return;
    setDrafts((prev) => ({
      ...prev,
      [enrollmentId]: {
        ...prev[enrollmentId],
        attendance_status: 'present',
        raw_score_text: val,
        save_state: 'unsaved',
        error_message: null,
        pending_idempotency_key: null,
      },
    }));
  };

  const acceptConflictServerValue = (enrollmentId: number, serverRow: MockExamStudentScoreRow) => {
    setDrafts((prev) => ({
      ...prev,
      [enrollmentId]: {
        attendance_status: serverRow.attendance_status,
        raw_score_text:
          serverRow.attendance_status === 'present' && serverRow.raw_score !== null
            ? String(serverRow.raw_score)
            : '',
        lock_version: serverRow.lock_version,
        save_state: 'saved',
        error_message: null,
        conflict_server_row: null,
        pending_idempotency_key: null,
      },
    }));
  };

  const handleDownloadCsv = async () => {
    try {
      const csvText = await onDownloadCsvTemplate();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mock_exam_${sheet.cycle.id}_sec_${sheet.section.id}_${sheet.subject.subject_code}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'تعذّر تنزيل قالب CSV.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvResult(null);
    setCsvError(null);

    const reader = new FileReader();
    reader.onload = () => {
      setCsvContent(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const runCsvAction = async (mode: 'preview' | 'commit') => {
    if (!csvContent.trim()) {
      setCsvError('يُرجى اختيار ملف CSV أو لصق محتواه أولاً.');
      return;
    }
    if (isPublished && mode === 'commit' && postPublishReason.trim() === '') {
      setCsvError('اعتماد تعديلات على دورة منشورة يتطلب كتابة سبب التعديل.');
      return;
    }

    setCsvLoading(true);
    setCsvError(null);
    try {
      const res = await onImportCsv({
        csv_content: csvContent,
        file_name: csvFileName,
        mode,
        reason: isPublished ? postPublishReason.trim() : undefined,
        expected_lock_versions: mode === 'commit' ? csvResult?.expected_lock_versions : undefined,
      });
      setCsvResult(res);
      if (mode === 'commit' && res.committed) {
        await onSheetUpdated();
      }
    } catch (err: any) {
      const data = err?.response?.data;
      if (data?.errors && Array.isArray(data.errors)) {
        setCsvResult(data as CsvImportResult);
        if (err?.response?.status === 409) {
          setCsvError(data.message || 'تعارض تزامن: تغيّرت بعض السجلات بعد المعاينة. أعد المعاينة أولاً.');
        }
      } else {
        const msg = data?.errors
          ? (Object.values(data.errors).flat()[0] as string)
          : data?.message || 'تعذّر معالجة ملف CSV.';
        setCsvError(msg);
      }
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <div className="space-y-4 overflow-x-hidden" dir="rtl">
      {/* Subject Header & Summary Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {sheet.subject.subject_name} — القسم {sheet.section.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              السلم: <span className="font-bold">/{sheet.subject.max_score}</span> | المعامل:{' '}
              <span className="font-bold">{sheet.subject.coefficient}</span> | التلاميذ:{' '}
              <span className="font-bold">{sheet.summary.total_students}</span>
            </p>
          </div>

          {!effectiveReadOnly && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                قالب CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setCsvResult(null);
                  setCsvError(null);
                  setShowCsvModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                استيراد CSV
              </button>
            </div>
          )}
        </div>

        {/* Status Summary Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl py-2 px-2 font-bold">
            حاضر: {sheet.summary.present_count}
          </div>
          <div className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-xl py-2 px-2 font-bold">
            لم يُدخل: {sheet.summary.pending_count}
          </div>
          <div className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 rounded-xl py-2 px-2 font-bold">
            غائب بعذر: {sheet.summary.absent_excused_count}
          </div>
          <div className="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl py-2 px-2 font-bold">
            غائب دون عذر: {sheet.summary.absent_unexcused_count}
          </div>
        </div>

        {/* Post-publish reason banner */}
        {isPublished && !effectiveReadOnly && (
          <div className="bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              الدورة منشورة للأولياء — كل تعديل بعد النشر يُسجَّل في أثر التدقيق ويتطلب ذكر السبب:
            </div>
            <input
              type="text"
              value={postPublishReason}
              onChange={(e) => setPostPublishReason(e.target.value)}
              placeholder="اكتب سبب التعديل بعد النشر (إلزامي قبل الحفظ)..."
              className="w-full rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
        )}

        {effectiveReadOnly && (
          <div className="bg-slate-100 dark:bg-slate-700/60 rounded-xl p-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            {isTeacherMode && isPublished
              ? 'الدورة منشورة ومعتمدة؛ الرصد متاح للعرض فقط.'
              : 'وضع القراءة فقط — لا يملك حسابك صلاحية تعديل الأعداد أو تنزيل قوالب الرصد.'}
          </div>
        )}
      </div>

      {/* Vertical Student List (No Horizontal Scrolling) */}
      <div className="space-y-3">
        {sheet.students.map((st, idx) => {
          const rowDraft = drafts[st.enrollment_id] || {
            attendance_status: st.attendance_status,
            raw_score_text: st.raw_score !== null ? String(st.raw_score) : '',
            lock_version: st.lock_version,
            save_state: 'saved' as RowSaveState,
            error_message: null,
            conflict_server_row: null,
            pending_idempotency_key: null,
          };

          return (
            <div
              key={st.enrollment_id}
              data-testid={`student-score-card-${st.enrollment_id}`}
              className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3"
            >
              {/* Top Row: Student Name + Save Status Indicator */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-slate-400">#{idx + 1}</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {st.student_name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {st.student_code || `ID:${st.student_id}`} • مراجعة v{rowDraft.lock_version}
                  </span>
                </div>

                {/* Save State Badge */}
                <div className="shrink-0 flex items-center gap-1.5">
                  {rowDraft.save_state === 'saved' && (
                    <span
                      data-testid={`save-status-${st.enrollment_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      محفوظ
                    </span>
                  )}

                  {rowDraft.save_state === 'unsaved' && (
                    <span
                      data-testid={`save-status-${st.enrollment_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-bold"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      غير محفوظ
                    </span>
                  )}

                  {rowDraft.save_state === 'saving' && (
                    <span
                      data-testid={`save-status-${st.enrollment_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold"
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      جارٍ الحفظ
                    </span>
                  )}

                  {rowDraft.save_state === 'failed' && (
                    <div className="flex items-center gap-1.5">
                      <span
                        data-testid={`save-status-${st.enrollment_id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-bold"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        فشل الحفظ
                      </span>
                      {!rowDraft.conflict_server_row && (
                        <button
                          type="button"
                          onClick={() =>
                            executeRowSave(
                              st,
                              rowDraft.attendance_status,
                              rowDraft.raw_score_text,
                              rowDraft.pending_idempotency_key
                            )
                          }
                          className="px-2.5 py-1 rounded-xl bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          إعادة المحاولة
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 4 Status Buttons (2x2 Grid on Mobile — Zero Horizontal Scroll) */}
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const isActive = rowDraft.attendance_status === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={effectiveReadOnly}
                      onClick={() => handleStatusSelect(st, opt.key)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? opt.activeClass
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Score Input Row (Shown when status === 'present') */}
              {rowDraft.attendance_status === 'present' && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={sheet.subject.max_score}
                      disabled={effectiveReadOnly}
                      value={rowDraft.raw_score_text}
                      onChange={(e) => handleScoreTextChange(st.enrollment_id, e.target.value)}
                      onBlur={() => {
                        if (
                          !effectiveReadOnly &&
                          rowDraft.save_state === 'unsaved' &&
                          rowDraft.raw_score_text.trim() !== ''
                        ) {
                          void executeRowSave(st, 'present', rowDraft.raw_score_text, null);
                        }
                      }}
                      placeholder={`العدد من 0 إلى ${sheet.subject.max_score}`}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-bold text-slate-900 dark:text-white"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      / {sheet.subject.max_score}
                    </span>
                  </div>

                  {!effectiveReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        executeRowSave(st, 'present', rowDraft.raw_score_text, null)
                      }
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      حفظ
                    </button>
                  )}
                </div>
              )}

              {/* Error or Conflict Banner */}
              {rowDraft.error_message && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-2.5 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                  <p className="font-bold">{rowDraft.error_message}</p>
                  {rowDraft.conflict_server_row && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-rose-200 dark:border-rose-800">
                      <span>
                        القيمة الأحدث على الخادم: <strong>{rowDraft.conflict_server_row.attendance_label}</strong>{' '}
                        {rowDraft.conflict_server_row.raw_score !== null
                          ? `(${rowDraft.conflict_server_row.raw_score} / ${sheet.subject.max_score})`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          acceptConflictServerValue(st.enrollment_id, rowDraft.conflict_server_row!)
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                      >
                        اعتماد القيمة الأحدث
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* CSV Import Modal (Preview & Commit) */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  استيراد CSV — {sheet.subject.subject_name} ({sheet.section.name})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              يدعم النظام ملفات <strong>CSV (بترميز UTF-8)</strong> التي تحتوي على عمود المعرّف الخادمي{' '}
              <code>enrollment_id</code>. لا يُسمح بالمطابقة عبر الأسماء وحدها، ولا يتم حفظ أي سجل جزئياً عند وجود أخطاء.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                اختر ملف CSV أو الصق محتواه:
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="block w-full text-xs text-slate-600 dark:text-slate-300 file:ml-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700"
              />
              <textarea
                rows={4}
                value={csvContent}
                onChange={(e) => {
                  setCsvContent(e.target.value);
                  setCsvResult(null);
                }}
                placeholder="enrollment_id,student_name,attendance_status,raw_score..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs font-mono text-slate-800 dark:text-slate-200"
                dir="ltr"
              />
            </div>

            {csvError && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 p-3 text-xs font-bold text-rose-700 dark:text-rose-300">
                {csvError}
              </div>
            )}

            {csvResult && (
              <div className="space-y-3 border-t border-slate-200 dark:border-slate-700 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span>إجمالي الصفوف: {csvResult.total_rows}</span>
                  <span className="text-emerald-600">صالحة: {csvResult.valid_rows_count}</span>
                  <span className="text-rose-600">أخطاء: {csvResult.error_rows_count}</span>
                </div>

                {csvResult.errors.length > 0 && (
                  <div className="bg-rose-50 dark:bg-rose-950/60 rounded-xl p-3 space-y-1 max-h-40 overflow-y-auto">
                    <p className="text-xs font-extrabold text-rose-800 dark:text-rose-300">
                      أخطاء التحقق (يجب تصحيحها قبل الاعتماد):
                    </p>
                    {csvResult.errors.map((err, i) => (
                      <p key={i} className="text-[11px] text-rose-700 dark:text-rose-300">
                        • {err.message}
                      </p>
                    ))}
                  </div>
                )}

                {csvResult.committed && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/60 rounded-xl p-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    تم اعتماد وحفظ الدفعة السليمة بنجاح ({csvResult.changed_rows_count} سجل محدّث).
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={csvLoading}
                onClick={() => runCsvAction('preview')}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer"
              >
                معاينة والتحقق
              </button>
              <button
                type="button"
                disabled={csvLoading || !csvResult || !csvResult.valid || csvResult.committed}
                onClick={() => runCsvAction('commit')}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                اعتماد الدفعة السليمة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
