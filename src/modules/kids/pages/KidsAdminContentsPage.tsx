import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Gamepad2,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  assignAdminSections,
  createAdminContent,
  deleteAdminContent,
  extractKidsApiError,
  listAdminContents,
  listAdminSections,
  updateAdminContent,
} from '../kidsApi';
import { KidsContentForm, type KidsContentFormInitial } from '../components/KidsContentForm';
import type {
  KidsAdminContentRecord,
  KidsContentPayload,
  KidsContentType,
  KidsLevel,
  KidsSectionRef,
} from '../types';

const LEVELS: KidsLevel[] = [1, 2, 3, 4, 5, 6];

function getLevelNumber(item: KidsAdminContentRecord): KidsLevel {
  const raw = typeof item.level === 'object' && item.level ? item.level.id : item.level_id ?? item.level;
  const n = Number(raw);
  return n >= 1 && n <= 6 ? (n as KidsLevel) : 1;
}

function getLevelLabel(item: KidsAdminContentRecord): string {
  if (typeof item.level === 'object' && item.level?.name) {
    return item.level.name;
  }
  return `السنة ${getLevelNumber(item)}`;
}

export default function KidsAdminContentsPage() {
  const [items, setItems] = useState<KidsAdminContentRecord[]>([]);
  const [sections, setSections] = useState<KidsSectionRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<KidsContentType | ''>('');
  const [filterLevel, setFilterLevel] = useState<KidsLevel | ''>('');
  const [filterStatus, setFilterStatus] = useState<'1' | '0' | ''>('');
  const [search, setSearch] = useState('');

  // Create / Edit modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KidsAdminContentRecord | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Assign sections modal
  const [assignTarget, setAssignTarget] = useState<KidsAdminContentRecord | null>(null);
  const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>([]);
  const [savingAssign, setSavingAssign] = useState(false);

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState<KidsAdminContentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminContents({
        type: filterType,
        level: filterLevel,
        is_active: filterStatus,
        search: search.trim() || undefined,
        per_page: 50,
      });
      setItems(res.data);
    } catch (err: unknown) {
      setError(extractKidsApiError(err, 'تعذر تحميل محتويات الأطفال').message);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterLevel, filterStatus, search]);

  const loadSections = useCallback(async () => {
    try {
      const list = await listAdminSections();
      setSections(list);
    } catch {
      // handled gracefully when opening modal
    }
  }, []);

  useEffect(() => {
    void loadSections();
  }, [loadSections]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (item: KidsAdminContentRecord) => {
    setEditingItem(item);
    setFormError(null);
    setFormModalOpen(true);
  };

  const handleSaveForm = async (payload: KidsContentPayload) => {
    setSavingForm(true);
    setFormError(null);
    try {
      if (editingItem) {
        await updateAdminContent(editingItem.id, payload);
        setFeedback({ type: 'success', text: 'تم تحديث المحتوى بنجاح' });
      } else {
        await createAdminContent(payload);
        setFeedback({ type: 'success', text: 'تم إنشاء المحتوى بنجاح' });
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

  const openAssignModal = (item: KidsAdminContentRecord) => {
    setAssignTarget(item);
    setSelectedSectionIds(item.sections.map((s) => s.id));
  };

  const toggleSection = (sectionId: number) => {
    setSelectedSectionIds((prev) =>
      prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId]
    );
  };

  const handleAssignSubmit = async () => {
    if (!assignTarget) return;
    if (selectedSectionIds.length === 0) {
      setFeedback({ type: 'error', text: 'يرجى تحديد قسم واحد على الأقل' });
      return;
    }
    setSavingAssign(true);
    try {
      await assignAdminSections(assignTarget.id, selectedSectionIds);
      setFeedback({ type: 'success', text: 'تم تحديث الأقسام المعينة للمحتوى بنجاح' });
      setAssignTarget(null);
      await loadData();
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: extractKidsApiError(err).message });
    } finally {
      setSavingAssign(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminContent(deleteTarget.id);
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
        level: getLevelNumber(editingItem),
        title: editingItem.title,
        skill: editingItem.skill ?? '',
        theme: editingItem.theme ?? '',
        is_active: editingItem.is_active,
        content_json: editingItem.content_json,
      }
    : null;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5" dir="rtl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white">
            إدارة محتوى الأطفال (الإدارة)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            إضافة وتعديل وحذف الألعاب والقصص وتعيينها للأقسام الدراسية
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
            <span>إضافة محتوى</span>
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

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالعنوان..."
            className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          />
        </div>

        <select
          aria-label="فلترة بالنوع"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as KidsContentType | '')}
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
        >
          <option value="">كل الأنواع</option>
          <option value="game">ألعاب (game)</option>
          <option value="story">قصص (story)</option>
        </select>

        <select
          aria-label="فلترة بالمستوى"
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value ? (Number(e.target.value) as KidsLevel) : '')}
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
        >
          <option value="">كل المستويات (1–6)</option>
          {LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              السنة {lvl}
            </option>
          ))}
        </select>

        <select
          aria-label="فلترة بالحالة"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as '1' | '0' | '')}
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
        >
          <option value="">كل الحالات</option>
          <option value="1">منشور (published)</option>
          <option value="0">مسوّدة (draft)</option>
        </select>
      </div>

      {/* Content states */}
      {loading ? (
        <div className="py-14 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400 flex flex-col items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-indigo-600" />
          <span>جاري تحميل المحتويات...</span>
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
          لا توجد محتويات مطابقة للفلاتر الحالية.
        </div>
      ) : (
        <>
          {/* Mobile cards (360px) */}
          <div className="space-y-3 md:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">{item.title}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {item.type === 'game' ? 'لعبة' : 'قصة'} · {getLevelLabel(item)} ·{' '}
                      {item.created_at ? item.created_at.slice(0, 10) : '—'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      item.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}
                  >
                    {item.is_active ? 'منشور' : 'مسوّدة'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.sections.length === 0 ? (
                    <span className="text-[11px] text-slate-400">غير معيّن لأي قسم</span>
                  ) : (
                    item.sections.map((s) => (
                      <span
                        key={s.id}
                        className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                      >
                        {s.name}
                      </span>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => openAssignModal(item)}
                    className="flex-1 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer"
                  >
                    الأقسام
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-bold cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Tablet / Desktop table (768px / 1280px) */}
          <div className="hidden md:block bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4 font-bold">العنوان</th>
                  <th className="py-3 px-4 font-bold">النوع</th>
                  <th className="py-3 px-4 font-bold">المستوى</th>
                  <th className="py-3 px-4 font-bold">الحالة</th>
                  <th className="py-3 px-4 font-bold">الأقسام</th>
                  <th className="py-3 px-4 font-bold">تاريخ الإنشاء</th>
                  <th className="py-3 px-4 font-bold text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                    <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white">
                      <div>{item.title}</div>
                      {(item.skill || item.theme) && (
                        <div className="text-[11px] font-normal text-slate-500">
                          {item.type === 'game' ? item.skill : item.theme}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-bold">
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
                    </td>
                    <td className="py-3 px-4 font-bold">{getLevelLabel(item)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          item.is_active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {item.is_active ? 'منشور' : 'مسوّدة'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {item.sections.length === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.sections.map((s) => (
                            <span
                              key={s.id}
                              className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold"
                            >
                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {item.created_at ? item.created_at.slice(0, 10) : '—'}
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAssignModal(item)}
                          className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer"
                          title="إدارة الأقسام"
                        >
                          <Layers className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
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
                {editingItem ? 'تعديل محتوى' : 'إضافة محتوى جديد'}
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
                submitLabel={editingItem ? 'حفظ التعديلات' : 'إنشاء المحتوى'}
                serverError={formError}
                defaultActive
                onSubmit={handleSaveForm}
                onCancel={() => setFormModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Assign Sections Modal */}
      {assignTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md border border-slate-100 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">تعيين الأقسام</h3>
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
                <p className="text-xs text-slate-500">لا توجد أقسام متاحة حالياً.</p>
              ) : (
                sections.map((sec) => {
                  const checked = selectedSectionIds.includes(sec.id);
                  return (
                    <label
                      key={sec.id}
                      className={`flex items-center justify-between gap-2 p-3 rounded-2xl border cursor-pointer text-xs font-bold ${
                        checked
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200'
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
                        className="accent-indigo-600"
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
                onClick={() => void handleAssignSubmit()}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
              >
                {savingAssign ? 'جارٍ الحفظ...' : 'حفظ الأقسام'}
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
              هل أنت متأكد من حذف «{deleteTarget.title}»؟ سيتم فك ارتباطه بالأقسام ولن يظهر للتلاميذ.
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
                {deleting ? 'جارٍ الحذف...' : 'حذف المحتوى'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
