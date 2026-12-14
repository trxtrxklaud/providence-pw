import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Gamepad2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  assignTeacherSections,
  createTeacherContent,
  deleteTeacherContent,
  extractKidsApiError,
  formatKidsMetaLabel,
  getTeacherContent,
  listTeacherContents,
  listTeacherSections,
  updateTeacherContent,
} from '../kidsApi';
import { KidsContentForm, type KidsContentFormInitial } from '../components/KidsContentForm';
import type {
  KidsContentPayload,
  KidsLevel,
  KidsSectionRef,
  KidsTeacherContentRecord,
} from '../types';

export default function KidsTeacherContentsPage() {
  const [items, setItems] = useState<KidsTeacherContentRecord[]>([]);
  const [sections, setSections] = useState<KidsSectionRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create / Edit modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KidsTeacherContentRecord | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Assign / Send to sections modal
  const [assignTarget, setAssignTarget] = useState<KidsTeacherContentRecord | null>(null);
  const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>([]);
  const [savingAssign, setSavingAssign] = useState(false);

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState<KidsTeacherContentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [contentsList, teacherSections] = await Promise.all([
        listTeacherContents({ mine: 1 }),
        listTeacherSections(),
      ]);
      // عرض ما أنشأه المعلم فقط (can_edit=true)
      setItems(contentsList.filter((item) => item.can_edit));
      setSections(teacherSections);
    } catch (err: unknown) {
      setError(extractKidsApiError(err, 'تعذر تحميل محتويات المعلم').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = async (item: KidsTeacherContentRecord) => {
    if (!item.can_edit) return;
    setFormError(null);
    try {
      const full = await getTeacherContent(item.id);
      if (!full.can_edit) return;
      setEditingItem(full);
      setFormModalOpen(true);
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: extractKidsApiError(err).message });
    }
  };

  const handleSaveForm = async (payload: KidsContentPayload) => {
    setSavingForm(true);
    setFormError(null);
    try {
      if (editingItem) {
        await updateTeacherContent(editingItem.id, payload);
        setFeedback({ type: 'success', text: 'تم تحديث المحتوى بنجاح' });
      } else {
        await createTeacherContent(payload);
        setFeedback({ type: 'success', text: 'تم إنشاء المحتوى بنجاح. يمكنك الآن إرساله لأقسامك.' });
      }
      setFormModalOpen(false);
      setEditingItem(null);
      await loadData();
    } catch (err: unknown) {
      setFormError(extractKidsApiError(err).message);
    } finally {
      setSavingForm(false);
    }
  };

  const openAssignModal = (item: KidsTeacherContentRecord) => {
    if (!item.can_edit) return;
    setAssignTarget(item);
    setSelectedSectionIds(item.sections.map((s) => s.id));
  };

  const toggleSection = (sectionId: number) => {
    setSelectedSectionIds((prev) =>
      prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId]
    );
  };

  const handleSendToSections = async () => {
    if (!assignTarget) return;
    if (selectedSectionIds.length === 0) {
      setFeedback({ type: 'error', text: 'يرجى اختيار قسم واحد على الأقل من أقسامك' });
      return;
    }
    setSavingAssign(true);
    try {
      await assignTeacherSections(assignTarget.id, selectedSectionIds);
      if (!assignTarget.is_active) {
        await updateTeacherContent(assignTarget.id, { is_active: true });
      }
      setFeedback({ type: 'success', text: 'تم إرسال المحتوى ونشره للأقسام المختارة بنجاح' });
      setAssignTarget(null);
      await loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: extractKidsApiError(err).message });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !deleteTarget.can_edit) return;
    setDeleting(true);
    try {
      await deleteTeacherContent(deleteTarget.id);
      setFeedback({ type: 'success', text: 'تم حذف المحتوى بنجاح' });
      setDeleteTarget(null);
      await loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: extractKidsApiError(err).message });
    } finally {
      setDeleting(false);
    }
  };

  const editInitial: KidsContentFormInitial | null = editingItem
    ? {
        type: editingItem.type,
        level: (editingItem.level_id >= 1 && editingItem.level_id <= 6 ? editingItem.level_id : 1) as KidsLevel,
        title: editingItem.title,
        skill: editingItem.skill ?? '',
        theme: editingItem.theme ?? '',
        is_active: editingItem.is_active,
        content_json: editingItem.content_json,
      }
    : null;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white">
            محتوى الأطفال الخاص بي (المعلم)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            إنشاء الألعاب والقصص وإرسالها لأقسامك وتعديل أو حذف ما أنشأته فقط
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تحديث</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء لعبة / قصة</span>
          </button>
        </div>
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

      {/* Notice when teacher has no assigned sections */}
      {!loading && !error && sections.length === 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>لا توجد أقسام مسندة لك حالياً — يمكنك إنشاء المحتوى وحفظه كمسوّدة، ويتعطل الإرسال حتى إسناد قسم.</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-14 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400 flex flex-col items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-indigo-600" />
          <span>جاري تحميل محتوياتك...</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900 space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
          لم تنشئ أي ألعاب أو قصص بعد. اضغط «إنشاء لعبة / قصة» للبدء.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[11px] font-bold">
                    {item.type === 'game' ? (
                      <>
                        <Gamepad2 className="w-3.5 h-3.5 text-indigo-500" />
                        <span>لعبة</span>
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                        <span>قصة</span>
                      </>
                    )}
                  </span>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}
                  >
                    {item.is_active ? 'منشور (published)' : 'مسوّدة (draft)'}
                  </span>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.can_edit
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.can_edit ? 'قابل للتعديل' : 'للقراءة فقط'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {[item.level_name || `السنة ${item.level_id}`, formatKidsMetaLabel(item.skill, item.theme)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400">الأقسام:</span>
                  {item.sections.length === 0 ? (
                    <span className="text-[11px] text-slate-400">غير مرسل بعد</span>
                  ) : (
                    item.sections.map((sec) => (
                      <span
                        key={sec.id}
                        className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold"
                      >
                        {sec.name}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {item.can_edit && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={sections.length === 0}
                    onClick={() => openAssignModal(item)}
                    title={sections.length === 0 ? 'لا توجد أقسام مسندة لك حالياً' : 'إرسال للأقسام'}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال للأقسام</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openEditModal(item)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                    title="تعديل"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {formModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingItem ? 'تعديل المحتوى' : 'إنشاء لعبة أو قصة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <KidsContentForm
                initial={editInitial}
                submitting={savingForm}
                submitLabel={editingItem ? 'حفظ التعديلات' : 'حفظ المحتوى'}
                serverError={formError}
                defaultActive={false}
                onSubmit={handleSaveForm}
                onCancel={() => setFormModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Send to Teacher Sections Modal */}
      {assignTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">إرسال إلى أقسامي</h3>
                <p className="text-[11px] text-slate-500">{assignTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2 max-h-80 overflow-y-auto">
              {sections.length === 0 ? (
                <p className="text-xs text-slate-500">لا توجد أقسام مسندة لك في السنة الدراسية النشطة.</p>
              ) : (
                sections.map((sec) => {
                  const checked = selectedSectionIds.includes(sec.id);
                  return (
                    <label
                      key={sec.id}
                      className={`flex items-center justify-between gap-2 p-3 rounded-2xl border cursor-pointer text-xs font-bold ${
                        checked
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                          : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>
                        {sec.level_name ? `${sec.level_name} — ` : ''}
                        {sec.name}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSection(sec.id)}
                        className="accent-emerald-600"
                      />
                    </label>
                  );
                })
              )}
            </div>
            <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={savingAssign || sections.length === 0}
                onClick={() => void handleSendToSections()}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
              >
                {savingAssign ? 'جارٍ الإرسال...' : 'إرسال للأقسام'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-sm p-5 border border-slate-100 dark:border-slate-700 shadow-2xl space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">تأكيد الحذف</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-6">
              هل أنت متأكد من حذف «{deleteTarget.title}»؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
              >
                {deleting ? 'جارٍ الحذف...' : 'حذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
