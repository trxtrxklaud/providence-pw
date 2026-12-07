import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Link2,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  reportCardsApi,
  type ReportCardSectionOption,
  type ResultImportBatchDetail,
  type ResultImportBatchItem,
  type StudentReportCardItem,
} from '@/services/reportCardsApi';

const TRIMESTER_OPTIONS = ['الثلاثي الأول', 'الثلاثي الثاني', 'الثلاثي الثالث'] as const;

function getMockExamOptionsForSection(section?: ReportCardSectionOption): string[] {
  if (!section) return [];
  if (Array.isArray(section.mock_exam_options)) {
    return section.mock_exam_options;
  }
  const code = (section.level_code || '').toUpperCase();
  const label = `${section.level_name || ''} ${section.label || ''}`;
  if (code.startsWith('PRE')) return [];
  if (code === 'L6' || code === 'G6' || label.includes('السادسة') || section.level_order === 6) {
    return ['التجريبي الأول', 'التجريبي الثاني', 'التجريبي الثالث'];
  }
  if (
    code === 'L4' ||
    code === 'G4' ||
    code === 'L5' ||
    code === 'G5' ||
    label.includes('الرابعة') ||
    label.includes('الخامسة') ||
    section.level_order === 4 ||
    section.level_order === 5
  ) {
    return ['التجريبي الأول', 'التجريبي الثاني'];
  }
  return [];
}

const STATUS_META: Record<
  ResultImportBatchItem['status'],
  { label: string; badge: string }
> = {
  pending: { label: 'في انتظار التحليل', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  processing: { label: 'جاري التحليل بالذكاء الاصطناعي...', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  parsed: { label: 'جاهز للتصدير للقسم', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  published: { label: 'تم التصدير للقسم', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  failed: { label: 'فشل التحليل', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function AdminReportCardsPage() {
  const [tab, setTab] = useState<'batches' | 'archive'>('batches');
  const [sections, setSections] = useState<ReportCardSectionOption[]>([]);
  const [batches, setBatches] = useState<ResultImportBatchItem[]>([]);
  const [cards, setCards] = useState<StudentReportCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [filterClassId, setFilterClassId] = useState<string>('');
  const [filterTerm, setFilterTerm] = useState<string>('');

  // Add Results Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [classId, setClassId] = useState<string>('');
  const [term, setTerm] = useState<string>('الثلاثي الأول');
  const [mockExam, setMockExam] = useState<string>('');
  const [sourceType, setSourceType] = useState<'image' | 'file' | 'link'>('image');
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const selectedSection = sections.find((s) => String(s.id) === classId);
  const availableMockExams = getMockExamOptionsForSection(selectedSection);

  useEffect(() => {
    if (mockExam && !availableMockExams.includes(mockExam)) {
      setMockExam('');
    }
  }, [classId, availableMockExams, mockExam]);

  // Batch Review & Publish Modal
  const [reviewBatch, setReviewBatch] = useState<ResultImportBatchDetail | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [manualAssign, setManualAssign] = useState<Record<number, number>>({});
  const [publishClassId, setPublishClassId] = useState<string>('');
  const [publishTerm, setPublishTerm] = useState<string>('');
  const [publishing, setPublishing] = useState(false);

  const loadSections = useCallback(async () => {
    try {
      const list = await reportCardsApi.getAdminSections();
      setSections(list);
      if (list.length > 0 && !classId) {
        setClassId(String(list[0].id));
      }
    } catch {
      // handled gracefully
    }
  }, [classId]);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const list = await reportCardsApi.listAdminBatches({
        class_id: filterClassId ? Number(filterClassId) : undefined,
        term: filterTerm || undefined,
      });
      setBatches(list);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'تعذر تحميل دفعات النتائج.' });
    } finally {
      setLoading(false);
    }
  }, [filterClassId, filterTerm]);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      const list = await reportCardsApi.listAdminCards({
        class_id: filterClassId ? Number(filterClassId) : undefined,
        term: filterTerm || undefined,
      });
      setCards(list);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'تعذر تحميل أرشيف النتائج.' });
    } finally {
      setLoading(false);
    }
  }, [filterClassId, filterTerm]);

  useEffect(() => {
    void loadSections();
  }, [loadSections]);

  useEffect(() => {
    if (tab === 'batches') {
      void loadBatches();
    } else {
      void loadArchive();
    }
  }, [tab, loadBatches, loadArchive]);

  // استطلاع تلقائي خفيف فقط عند وجود دفعة قيد التحليل بالخلفية
  useEffect(() => {
    if (tab !== 'batches') return;
    const hasPending = batches.some((b) => b.status === 'pending' || b.status === 'processing');
    if (!hasPending) return;
    const timer = window.setInterval(() => {
      void loadBatches();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [tab, batches, loadBatches]);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!classId) {
      setFeedback({ type: 'error', text: 'يرجى اختيار القسم أولاً.' });
      return;
    }
    if ((sourceType === 'image' || sourceType === 'file') && !file) {
      setFeedback({
        type: 'error',
        text: sourceType === 'image' ? 'يرجى اختيار صورة (JPG/PNG بحد 5MB).' : 'يرجى اختيار ملف PDF.',
      });
      return;
    }
    if (sourceType === 'image' && file && file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'الحد الأقصى لحجم الصورة هو 5 ميغابايت.' });
      return;
    }
    if (sourceType === 'link' && !sourceUrl.trim().startsWith('https://')) {
      setFeedback({ type: 'error', text: 'يرجى إدخال رابط HTTPS صالح من بوابة الحياة المدرسية.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await reportCardsApi.importBatch({
        class_id: Number(classId),
        term: term.trim(),
        mock_exam: availableMockExams.length > 0 && mockExam ? mockExam : undefined,
        source_type: sourceType,
        file: sourceType === 'link' ? null : file,
        source_url: sourceType === 'link' ? sourceUrl.trim() : undefined,
      });
      setFeedback({ type: 'success', text: res.message || 'تم إرسال النتائج للتحليل بالخلفية بنجاح.' });
      setModalOpen(false);
      setMockExam('');
      setFile(null);
      setSourceUrl('');
      setTab('batches');
      await loadBatches();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'تعذر رفع مصدر النتائج.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openBatchReview = async (batchId: number) => {
    setLoadingReview(true);
    setManualAssign({});
    try {
      const detail = await reportCardsApi.getAdminBatch(batchId);
      setReviewBatch(detail);
      setPublishClassId(String(detail.class_id));
      setPublishTerm(detail.term);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'تعذر فتح تفاصيل الدفعة.' });
    } finally {
      setLoadingReview(false);
    }
  };

  const handlePublishToSection = async () => {
    if (!reviewBatch) return;
    setPublishing(true);
    setFeedback(null);
    try {
      const assignments = Object.entries(manualAssign)
        .filter(([, sid]) => sid > 0)
        .map(([rowIdx, student_id]) => ({ row_index: Number(rowIdx), student_id }));

      const res = await reportCardsApi.publishBatch(reviewBatch.id, {
        class_id: publishClassId ? Number(publishClassId) : reviewBatch.class_id,
        term: publishTerm.trim() || reviewBatch.term,
        assignments,
      });
      setFeedback({ type: 'success', text: res.message });
      setReviewBatch(null);
      await loadBatches();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'تعذر تصدير النتائج للقسم.',
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-pink-50 dark:bg-pink-950/50 text-[#c42e75] dark:text-pink-300 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">نتائج التلاميذ</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              إدخال نتائج الأقسام (صورة / PDF / رابط) وتحليلها بالذكاء الاصطناعي وتصديرها لأولياء الأمور
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 rounded-2xl bg-[#c42e75] hover:bg-[#a92564] text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة نتائج</span>
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tabs + Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('batches')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                tab === 'batches'
                  ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
              }`}
            >
              دفعات التحليل والتصدير
            </button>
            <button
              type="button"
              onClick={() => setTab('archive')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                tab === 'archive'
                  ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
              }`}
            >
              كل نتائج الأقسام
            </button>
          </div>

          <button
            type="button"
            onClick={() => (tab === 'batches' ? void loadBatches() : void loadArchive())}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>تحديث</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <option value="">كل الأقسام</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={filterTerm}
            onChange={(e) => setFilterTerm(e.target.value)}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <option value="">كل الثلاثيات</option>
            {TRIMESTER_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="py-12 text-center text-xs font-bold text-slate-400 flex flex-col items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-[#c42e75]" />
          <span>جاري التحميل...</span>
        </div>
      ) : tab === 'batches' ? (
        batches.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
            لا توجد دفعات نتائج بعد. اضغط «إضافة نتائج» للبدء.
          </div>
        ) : (
          <div className="space-y-3">
            {batches.map((b) => {
              const st = STATUS_META[b.status] || STATUS_META.pending;
              return (
                <div
                  key={b.id}
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm text-slate-900 dark:text-white">
                        {b.section_label || `قسم #${b.class_id}`}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[11px] font-bold">
                        {b.term}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${st.badge}`}>
                        {st.label}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        {b.source_type === 'image' ? (
                          <ImageIcon className="w-3.5 h-3.5" />
                        ) : b.source_type === 'file' ? (
                          <FileText className="w-3.5 h-3.5" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                        <span>{b.original_filename || b.source_url || b.source_type}</span>
                      </span>
                      {(b.status === 'parsed' || b.status === 'published') && (
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          مطابق: {b.matched_count} | غير مطابق: {b.unmatched_count}
                        </span>
                      )}
                      {b.created_at && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {b.created_at.slice(0, 10)}
                        </span>
                      )}
                    </div>

                    {b.error_message && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                        {b.error_message}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(b.status === 'parsed' || b.status === 'published') && (
                      <button
                        type="button"
                        onClick={() => void openBatchReview(b.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
                          b.status === 'parsed'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{b.status === 'parsed' ? 'تصدير للقسم' : 'عرض التفاصيل'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : cards.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
          لا توجد نتائج محفوظة ضمن الفلاتر الحالية.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cards.map((c) => (
            <div
              key={c.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">{c.student_name}</h4>
                  <p className="text-[11px] text-slate-500">
                    {c.section_label} · {c.term}
                  </p>
                </div>
                <div className="text-left">
                  <span className="text-lg font-black font-mono text-[#c42e75] dark:text-pink-300">
                    {c.parsed_data.average !== null ? c.parsed_data.average.toFixed(2) : '—'}
                  </span>
                  <span className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {c.parsed_data.grade_label}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 dark:border-slate-700/70">
                <span className="text-slate-500">المواد: {c.parsed_data.subjects.length}</span>
                <span
                  className={`px-2 py-0.5 rounded-lg font-bold ${
                    c.published_at
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {c.published_at ? 'مُصدَّر للولي' : 'مسودة قبل التصدير'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal 1: Add Results (Image / PDF / Link) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-lg border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#c42e75]" />
                <span>إضافة نتائج جديدة للتحليل بالذكاء الاصطناعي</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
              {/* أ) اختيار القسم */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  القسم:
                </label>
                <select
                  required
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  <option value="">اختر القسم...</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* د) اختيار الثلاثي (قائمة اختيار بثلاثة خيارات فقط) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  الثلاثي:
                </label>
                <select
                  required
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  aria-label="الثلاثي"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  {TRIMESTER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* هـ) حقل التجريبي (اختياري) — يظهر فقط للأقسام من الرابعة إلى السادسة */}
              {availableMockExams.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    التجريبي <span className="text-[11px] font-normal text-slate-400">(اختياري)</span>:
                  </label>
                  <select
                    value={mockExam}
                    onChange={(e) => setMockExam(e.target.value)}
                    aria-label="التجريبي"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  >
                    <option value="">بدون تجريبي (اختياري)</option>
                    {availableMockExams.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* ب) اختيار نوع المصدر */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  نوع المصدر:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'image' as const, label: 'صورة (JPG/PNG)', icon: ImageIcon },
                    { key: 'file' as const, label: 'ملف PDF', icon: FileText },
                    { key: 'link' as const, label: 'رابط (URL)', icon: Link2 },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setSourceType(opt.key);
                          setFile(null);
                        }}
                        className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          sourceType === opt.key
                            ? 'bg-pink-50 dark:bg-pink-950/50 border-[#c42e75] text-[#c42e75] dark:text-pink-300'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ج) رفع الملف/الصورة أو لصق الرابط */}
              {sourceType === 'link' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    رابط النتائج (من بوابة الحياة المدرسية — HTTPS):
                  </label>
                  <input
                    type="url"
                    required
                    dir="ltr"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {sourceType === 'image' ? 'رفع صورة الكشف (حد أقصى 5MB):' : 'رفع ملف PDF:'}
                  </label>
                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl bg-slate-50 dark:bg-slate-900/60 cursor-pointer hover:border-[#c42e75]">
                    <Upload className="w-6 h-6 text-[#c42e75] mb-1.5" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {file ? file.name : 'اضغط لاختيار الملف من جهازك'}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept={sourceType === 'image' ? 'image/jpeg,image/png' : 'application/pdf'}
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#c42e75] hover:bg-[#a92564] disabled:opacity-50 text-white text-xs font-black cursor-pointer"
                >
                  {submitting ? 'جارٍ الإرسال للتحليل...' : 'رفع وتحليل في الخلفية'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Batch Review & Publish to Section («تصدير للقسم») */}
      {(reviewBatch || loadingReview) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-2xl max-h-[88vh] flex flex-col border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  مراجعة وتصدير النتائج للقسم
                </h3>
                {reviewBatch && (
                  <p className="text-[11px] text-slate-500">
                    {reviewBatch.section_label} · {reviewBatch.term}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReviewBatch(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {loadingReview || !reviewBatch ? (
                <div className="py-10 text-center text-xs text-slate-400">جاري تحميل نتائج التحليل...</div>
              ) : (
                <>
                  {/* Confirm target section & term */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">القسم المستهدف:</label>
                      <select
                        value={publishClassId}
                        onChange={(e) => setPublishClassId(e.target.value)}
                        className="w-full p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                      >
                        {sections.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">الثلاثي:</label>
                      <input
                        type="text"
                        value={publishTerm}
                        onChange={(e) => setPublishTerm(e.target.value)}
                        className="w-full p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Matched Students */}
                  <div>
                    <h4 className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mb-2">
                      التلاميذ المطابقون تلقائياً ({reviewBatch.cards.length})
                    </h4>
                    <div className="space-y-2">
                      {reviewBatch.cards.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-black text-slate-900 dark:text-white">{c.student_name}</span>
                            <span className="block text-[11px] text-slate-500">
                              {c.parsed_data.subjects.length} مواد · {c.parsed_data.grade_label}
                            </span>
                          </div>
                          <span className="font-mono font-black text-base text-emerald-700 dark:text-emerald-300">
                            {c.parsed_data.average !== null ? `${c.parsed_data.average.toFixed(2)}/20` : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Unmatched rows with manual section student assignment */}
                  {reviewBatch.unmatched_rows.length > 0 && (
                    <div>
                      <h4 className="text-xs font-extrabold text-amber-700 dark:text-amber-300 mb-2">
                        صفوف بحاجة لربط يدوي ({reviewBatch.unmatched_rows.length})
                      </h4>
                      <div className="space-y-2">
                        {reviewBatch.unmatched_rows.map((u) => (
                          <div
                            key={u.row_index}
                            className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-black text-slate-900 dark:text-white">
                                {u.student_ref || u.student_code || `صف #${u.row_index}`}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                المعدل: {u.average !== null ? u.average.toFixed(2) : '—'} · {u.grade_label}
                              </span>
                            </div>
                            <select
                              value={manualAssign[u.row_index] || ''}
                              onChange={(e) =>
                                setManualAssign((prev) => ({
                                  ...prev,
                                  [u.row_index]: Number(e.target.value),
                                }))
                              }
                              className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-xs font-bold"
                            >
                              <option value="">اختر التلميذ من القسم...</option>
                              {reviewBatch.section_students.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.name} {st.registration_no ? `(${st.registration_no})` : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {reviewBatch && reviewBatch.status !== 'published' && (
              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewBatch(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handlePublishToSection()}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>{publishing ? 'جاري التصدير...' : 'تصدير للقسم وإشعار الأولياء'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
