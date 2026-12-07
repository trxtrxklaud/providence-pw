import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  Plus,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { teacherAPI, type TeacherSection } from '@/services/teacherApi';
import {
  formatPdfSize,
  schoolFilesApi,
  type SchoolFileItem,
  type SchoolFilesMeta,
  type SchoolFileType,
} from '@/services/schoolFilesApi';
import {
  clearPendingSharedPdf,
  consumePendingSharedPdf,
} from '@/lib/shareTargetStorage';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export default function TeacherSchoolFilesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<SchoolFileType>('story');
  const [files, setFiles] = useState<SchoolFileItem[]>([]);
  const [meta, setMeta] = useState<SchoolFilesMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<TeacherSection[]>([]);

  // نموذج الإضافة
  const [showAddForm, setShowAddForm] = useState(false);
  const [sharedFromExternal, setSharedFromExternal] = useState(false);
  const [formType, setFormType] = useState<SchoolFileType>('story');
  const [formClassId, setFormClassId] = useState<string>('');
  const [formTitle, setFormTitle] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // تعديل العنوان + فتح/حذف
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [savingEditId, setSavingEditId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);

  const loadFiles = useCallback(async (type: SchoolFileType, page = 1) => {
    setLoading(true);
    try {
      const res = await schoolFilesApi.listTeacher(type, page);
      setFiles(res.data || []);
      setMeta(res.meta || { current_page: page, last_page: 1, per_page: 10, total: 0 });
    } catch {
      setErrorMsg('تعذر تحميل قائمة الملفات حالياً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    teacherAPI
      .getSections()
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setSections(arr);
        if (arr.length === 1) {
          setFormClassId(String(arr[0].id));
        }
      })
      .catch(() => setSections([]));
  }, []);

  useEffect(() => {
    void loadFiles(activeTab, 1);
  }, [activeTab, loadFiles]);

  // التقاط ملف PDF القادم عبر Web Share Target (واتساب / جمايل)
  useEffect(() => {
    const isShared = searchParams.get('shared') === '1';
    if (!isShared) return;

    let cancelled = false;
    (async () => {
      const pending = await consumePendingSharedPdf();
      if (cancelled) return;
      if (pending?.file) {
        setFormFile(pending.file);
        const cleanTitle =
          pending.suggestedTitle ||
          pending.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
        if (cleanTitle) {
          setFormTitle(cleanTitle.slice(0, 180));
        }
        setSharedFromExternal(true);
        setShowAddForm(true);
        setErrorMsg(null);
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('shared');
      setSearchParams(nextParams, { replace: true });
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, setSearchParams]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const chosen = e.target.files?.[0] || null;
    if (!chosen) {
      setFormFile(null);
      return;
    }
    const isPdf = chosen.type === 'application/pdf' || chosen.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg('يُسمح بملفات PDF فقط.');
      e.target.value = '';
      setFormFile(null);
      return;
    }
    if (chosen.size > MAX_PDF_BYTES) {
      setErrorMsg('حجم الملف يتجاوز الحد الأقصى المسموح به (10 ميغابايت).');
      e.target.value = '';
      setFormFile(null);
      return;
    }
    setFormFile(chosen);
    if (!formTitle.trim()) {
      setFormTitle(chosen.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 180));
    }
  };

  const resetForm = async () => {
    setFormTitle('');
    setFormNote('');
    setFormDueDate('');
    setFormFile(null);
    setSharedFromExternal(false);
    setShowAddForm(false);
    setErrorMsg(null);
    await clearPendingSharedPdf();
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!formFile) {
      setErrorMsg('يرجى اختيار ملف PDF أولاً.');
      return;
    }
    if (!formClassId) {
      setErrorMsg('يرجى اختيار القسم من أقسامك.');
      return;
    }
    if (formTitle.trim().length < 2) {
      setErrorMsg('يرجى إدخال عنوان واضح للملف.');
      return;
    }

    setSubmitting(true);
    try {
      await schoolFilesApi.uploadTeacher({
        type: formType,
        title: formTitle.trim(),
        class_id: Number(formClassId),
        note: formNote.trim() || undefined,
        due_date: formType === 'support' && formDueDate ? formDueDate : undefined,
        file: formFile,
      });

      await clearPendingSharedPdf();
      setSuccessMsg('تم نشر الملف وإرسال إشعار لأولياء القسم بنجاح.');
      setShowAddForm(false);
      setSharedFromExternal(false);
      setFormTitle('');
      setFormNote('');
      setFormDueDate('');
      setFormFile(null);

      if (activeTab !== formType) {
        setActiveTab(formType);
      } else {
        await loadFiles(formType, 1);
      }
    } catch (err: any) {
      const apiMsg =
        err?.response?.data?.message ||
        Object.values(err?.response?.data?.errors || {})?.flat()?.[0] ||
        'تعذر رفع الملف. تأكد من نوعه وحجمه وحاول مجدداً.';
      setErrorMsg(String(apiMsg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveTitle = async (fileId: number) => {
    if (editingTitle.trim().length < 2) return;
    setSavingEditId(fileId);
    setErrorMsg(null);
    try {
      const updated = await schoolFilesApi.updateTeacherTitle(fileId, editingTitle);
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
      setEditingId(null);
      setEditingTitle('');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'تعذر تحديث العنوان.');
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDelete = async (fileId: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الملف نهائياً؟')) return;
    setDeletingId(fileId);
    setErrorMsg(null);
    try {
      await schoolFilesApi.deleteTeacher(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      setMeta((m) => ({ ...m, total: Math.max(0, m.total - 1) }));
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'تعذر حذف الملف.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenPdf = async (item: SchoolFileItem) => {
    setOpeningId(item.id);
    setErrorMsg(null);
    try {
      await schoolFilesApi.openPdf('teacher', item);
    } catch {
      setErrorMsg('تعذر فتح الملف حالياً.');
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* رأس الصفحة وزر الإضافة */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-700 shadow-xs flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#c42e75] shrink-0" />
            <span>القصص والتمارين (PDF)</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            نشر ملفات PDF لأقسامك فقط — تصل مباشرة للأولياء مع إشعار فوري
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormType(activeTab);
            setShowAddForm((prev) => !prev);
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#c42e75] hover:bg-[#a92564] text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'إغلاق' : 'إضافة'}</span>
        </button>
      </div>

      {/* تنبيهات النجاح / الخطأ */}
      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* نموذج الرفع (يفتح تلقائياً عند المشاركة من واتساب / جمايل) */}
      {showAddForm && (
        <form
          onSubmit={handleUploadSubmit}
          className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-pink-200 dark:border-pink-900/50 shadow-sm space-y-4"
        >
          {sharedFromExternal && (
            <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 text-xs font-bold flex items-center gap-2">
              <Share2 className="w-4 h-4 shrink-0" />
              <span>تم استلام ملف PDF عبر المشاركة وهو جاهز — اختر النوع والقسم والعنوان ثم انشر.</span>
            </div>
          )}

          {/* اختيار النوع */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
              نوع الملف
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setFormType('story');
                  setFormDueDate('');
                }}
                className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  formType === 'story'
                    ? 'bg-[#181824] text-amber-400 border-[#181824]'
                    : 'bg-slate-50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                قصة
              </button>
              <button
                type="button"
                onClick={() => setFormType('support')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  formType === 'support'
                    ? 'bg-[#181824] text-amber-400 border-[#181824]'
                    : 'bg-slate-50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                تمارين منزلية ودعم
              </button>
            </div>
          </div>

          {/* ملف PDF */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
              ملف PDF (الحد الأقصى 10 ميغابايت)
            </label>
            <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/70 dark:bg-slate-900/30 hover:border-[#c42e75] transition-colors cursor-pointer text-center">
              <Upload className="w-5 h-5 text-[#c42e75]" />
              {formFile ? (
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 break-all">
                  {formFile.name} ({formatPdfSize(formFile.size)})
                </span>
              ) : (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  اضغط لاختيار ملف PDF من جهازك
                </span>
              )}
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* القسم من أقسام المعلم فقط */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
              القسم (من أقسامك فقط)
            </label>
            <select
              value={formClassId}
              onChange={(e) => setFormClassId(e.target.value)}
              required
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              <option value="">— اختر القسم —</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.level ? `${s.level} ${s.name}` : s.name}
                </option>
              ))}
            </select>
          </div>

          {/* العنوان */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
              العنوان
            </label>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder={formType === 'story' ? 'مثال: قصة الأرنب والسلحفاة' : 'مثال: تمارين الكسور - السلسلة 3'}
              maxLength={200}
              required
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100"
            />
          </div>

          {/* تاريخ التسليم الاختياري — يظهر للتمارين والدعم فقط */}
          {formType === 'support' && (
            <div>
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                تاريخ التسليم (اختياري — اتركه فارغاً لملفات الدعم الدائمة)
              </label>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {/* ملاحظة اختيارية */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
              ملاحظة للأولياء (اختياري)
            </label>
            <textarea
              value={formNote}
              onChange={(e) => setFormNote(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="توجيهات إضافية أو صفحات مطلوبة..."
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 rounded-2xl bg-[#c42e75] hover:bg-[#a92564] disabled:opacity-60 text-white text-sm font-extrabold transition-colors cursor-pointer"
            >
              {submitting ? 'جارٍ الرفع والنشر...' : 'نشر الملف'}
            </button>
            <button
              type="button"
              onClick={() => void resetForm()}
              className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* التبويبان: قصص | تمارين منزلية ودعم */}
      <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setActiveTab('story')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'story'
              ? 'bg-[#181824] text-amber-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>قصص</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('support')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'support'
              ? 'bg-[#181824] text-amber-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>تمارين منزلية ودعم</span>
        </button>
      </div>

      {/* قائمة ملفات المعلم */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200/80 dark:border-slate-700">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
            لا توجد ملفات منشورة في هذا التبويب بعد
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            اضغط على «إضافة» أو شارك ملف PDF مباشرة من واتساب أو البريد.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {files.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          maxLength={200}
                          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-bold text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={savingEditId === item.id}
                          onClick={() => void handleSaveTitle(item.id)}
                          className="p-2 rounded-xl bg-emerald-600 text-white cursor-pointer"
                          title="حفظ"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingTitle('');
                          }}
                          className="p-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                          title="إلغاء"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-black text-slate-900 dark:text-white break-words">
                        {item.title}
                      </h3>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                        {item.section_label}
                      </span>
                      <span>{formatPdfSize(item.file_size)}</span>
                      <span>{item.created_at?.slice(0, 10)}</span>
                      {item.due_date && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                          <Calendar className="w-3 h-3" />
                          التسليم: {item.due_date}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.note && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 rounded-2xl p-2.5 leading-relaxed">
                    {item.note}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={openingId === item.id}
                    onClick={() => void handleOpenPdf(item)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{openingId === item.id ? 'جارٍ الفتح...' : 'فتح PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditingTitle(item.title);
                    }}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                    title="تعديل العنوان"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => void handleDelete(item.id)}
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                    title="حذف الملف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* ترقيم الصفحات (10 في كل صفحة) */}
          {meta.last_page > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => void loadFiles(activeTab, meta.current_page - 1)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                صفحة {meta.current_page} من {meta.last_page}
              </span>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => void loadFiles(activeTab, meta.current_page + 1)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
