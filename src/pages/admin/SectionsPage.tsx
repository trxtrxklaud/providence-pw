import { Fragment, useCallback, useEffect, useState } from 'react';
import adminService, {
  type AdminLevel,
  type AdminSection,
  type AdminSectionDetail,
} from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { exportToCSV } from '@/utils/exportUtils';
import { Plus, Download, Edit3, Trash2, X, BookOpen } from 'lucide-react';

interface GroupedSectionTeacher {
  id: number;
  full_name: string;
  subjects: string[];
}

const DEFAULT_LEVELS = [
  'السنة الأولى',
  'السنة الثانية',
  'السنة الثالثة',
  'السنة الرابعة',
  'السنة الخامسة',
  'السنة السادسة',
];

function groupSectionTeachers(
  teachers?: Array<{ id: number; full_name: string; subject?: string | null }>
): GroupedSectionTeacher[] {
  if (!teachers || !Array.isArray(teachers) || teachers.length === 0) return [];
  const map = new Map<string, GroupedSectionTeacher>();

  for (const t of teachers) {
    if (!t) continue;
    const rawName = t.full_name?.trim();
    if (!rawName) continue;

    if (!map.has(rawName)) {
      map.set(rawName, {
        id: t.id,
        full_name: rawName,
        subjects: [],
      });
    }

    const entry = map.get(rawName)!;
    if (t.subject) {
      const sub = t.subject.trim();
      if (sub && !entry.subjects.includes(sub)) {
        entry.subjects.push(sub);
      }
    }
  }

  return Array.from(map.values());
}

export default function SectionsPage() {
  const { isPrimaryAdmin } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();

  const [sections, setSections] = useState<AdminSection[]>([]);
  const [levels, setLevels] = useState<AdminLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<number | ''>('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<number, AdminSectionDetail>>({});
  const [detailLoading, setDetailLoading] = useState<number | null>(null);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState('السنة الأولى');
  const [customLevel, setCustomLevel] = useState('');

  const [editTarget, setEditTarget] = useState<AdminSection | null>(null);
  const [editName, setEditName] = useState('');
  const [editLevel, setEditLevel] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AdminSection | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, l] = await Promise.all([
        adminService.getSections(),
        adminService.getLevels(),
      ]);
      setSections(Array.isArray(s) ? s : []);
      setLevels(Array.isArray(l) ? l : []);
    } catch {
      setSections([]);
      setLevels([]);
      setError('فشل تحميل الأقسام من المنظومة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleExpand = async (id: number) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (details[id]) return;
    setDetailLoading(id);
    try {
      const detail = await adminService.getSection(id);
      setDetails((prev) => ({ ...prev, [id]: detail }));
    } catch {
      // ignore
    } finally {
      setDetailLoading(null);
    }
  };

  // ── إضافة قسم جديد ──
  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const finalLevel = newLevel === 'custom' ? customLevel.trim() : newLevel;
    if (!finalLevel) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.createSection({
        name: newName.trim(),
        level: finalLevel,
      });
      setActionMsg({ type: 'success', text: 'تمت إضافة القسم بنجاح في المنظومة.' });
      setNewName('');
      setTimeout(() => {
        setShowAddModal(false);
        setActionMsg(null);
        void load();
      }, 1000);
    } catch {
      setActionMsg({ type: 'error', text: 'تعذّر حفظ القسم.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── تعديل قسم ──
  const handleOpenEdit = (s: AdminSection, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditTarget(s);
    setEditName(s.name);
    setEditLevel(s.level?.name || 'السنة الأولى');
  };

  const handleUpdateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editName.trim()) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.updateSection(editTarget.id, {
        name: editName.trim(),
        level: editLevel.trim(),
      });
      setActionMsg({ type: 'success', text: 'تم تحديث بيانات القسم بنجاح.' });
      setTimeout(() => {
        setEditTarget(null);
        setActionMsg(null);
        void load();
      }, 1000);
    } catch {
      setActionMsg({ type: 'error', text: 'تعذّر تحديث القسم.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── حذف قسم ──
  const handleOpenDelete = (s: AdminSection, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget(s);
  };

  const handleDeleteSection = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.deleteSection(deleteTarget.id);
      setActionMsg({ type: 'success', text: 'تم حذف القسم بنجاح.' });
      setTimeout(() => {
        setDeleteTarget(null);
        setActionMsg(null);
        void load();
      }, 1000);
    } catch {
      setActionMsg({ type: 'error', text: 'تعذّر حذف القسم.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── تصدير Excel ──
  const handleExport = () => {
    const headers = ['المعرف', 'القسم', 'المستوى', 'رمز القسم', 'عدد التلاميذ النشطين', 'المعلمون'];
    const rows = safeSections.map((s) => {
      const teachersList = groupSectionTeachers(s.teachers)
        .map((t) => t.full_name)
        .join(' - ');
      return [
        s.id,
        s.name,
        s.level?.name || '—',
        s.code || `L-${s.name}`,
        s.active_students_count ?? 0,
        teachersList || 'لا يوجد',
      ];
    });
    exportToCSV('اقسام_المدرسة_2026_2027', headers, rows);
  };

  const safeSections = Array.isArray(sections) ? sections : [];
  const safeLevels = Array.isArray(levels) ? levels : [];

  if (loading && safeSections.length === 0) return <SkeletonList count={10} />;

  if (error && safeSections.length === 0) {
    return (
      <EmptyState
        icon="❌"
        title="حدث خطأ"
        message={error}
        action={
          <button
            onClick={() => void load()}
            className="px-6 py-3 bg-orange-600 text-white rounded-2xl"
          >
            إعادة المحاولة
          </button>
        }
      />
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = safeSections.filter((s) => {
    const matchesSearch =
      q === '' ||
      (s.name ?? '').toLowerCase().includes(q) ||
      (s.code ?? '').toLowerCase().includes(q);
    const matchesLevel = levelFilter === '' || s.level_id === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const totalStudents = safeSections.reduce((sum, s) => sum + (s.active_students_count ?? 0), 0);

  return (
    <div className="space-y-5 p-4 max-w-5xl mx-auto" dir="rtl">
      {/* رأس الصفحة وأزرار الإجراءات */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-100 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">إدارة الأقسام المدرسية</h1>
            <p className="text-xs text-slate-500">
              السنة الدراسية النشطة 2026-2027 — إدارة وإسناد مباشر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {primaryAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة قسم جديد</span>
            </button>
          )}

          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-2xl border border-slate-200 transition-colors cursor-pointer"
            title="تصدير إلى Excel"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">تصدير Excel</span>
          </button>
        </div>
      </div>

      {/* حقول البحث والفلترة */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 print:hidden">
        <input
          type="text"
          placeholder="بحث عن قسم بالاسم أو الرمز..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white text-stone-900 border border-stone-300 rounded-2xl p-3 text-sm font-medium placeholder:text-stone-500 shadow-xs focus:outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-400/20"
        />
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value === '' ? '' : Number(e.target.value))}
          className="w-full bg-white text-stone-900 border border-stone-300 rounded-2xl p-3 text-sm font-medium shadow-xs focus:outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-400/20"
        >
          <option value="">كل المستويات التعليمية</option>
          {safeLevels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {/* بطاقات الإحصاء السريع */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 print:hidden">
        <div className="bg-blue-50/70 border border-blue-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-blue-600">{safeSections.length}</div>
          <div className="text-xs text-slate-600 font-medium">إجمالي الأقسام</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-emerald-600">{totalStudents}</div>
          <div className="text-xs text-slate-600 font-medium">تلاميذ نشطون</div>
        </div>
        <div className="bg-purple-50/70 border border-purple-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-purple-600">{safeLevels.length}</div>
          <div className="text-xs text-slate-600 font-medium">المستويات المتاحة</div>
        </div>
        <div className="bg-orange-50/70 border border-orange-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-orange-600">{filtered.length}</div>
          <div className="text-xs text-slate-600 font-medium">نتائج الفلترة</div>
        </div>
      </div>

      {/* جدول الأقسام */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">القسم</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">المستوى</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">التلاميذ النشطون</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">المعلمون المسندون</th>
                <th className="p-3.5 text-center text-xs font-bold text-slate-600">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 text-sm">
                    {search || levelFilter !== '' ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد أقسام مسجلة حالياً'}
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const isOpen = expandedId === s.id;
                  const d = details[s.id];
                  const rowTeachers = groupSectionTeachers(s.teachers);

                  return (
                    <Fragment key={s.id}>
                      <tr
                        className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                          isOpen ? 'bg-orange-50/40' : ''
                        }`}
                        onClick={() => void toggleExpand(s.id)}
                      >
                        <td className="p-3.5 font-bold text-slate-900 text-sm">
                          📚 {s.level?.name ? `${s.level.name} - ${s.name}` : s.name}
                          {s.code && (
                            <span className="block text-xs font-normal text-slate-400">{s.code}</span>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-600 text-sm">{s.level?.name ?? '—'}</td>
                        <td className="p-3.5 text-slate-600 text-sm font-semibold">
                          {s.active_students_count ?? 0} تلميذ
                        </td>
                        <td className="p-3.5 text-slate-600 text-sm">
                          {rowTeachers.length > 0
                            ? rowTeachers.map((t) => t.full_name).join('، ')
                            : '—'}
                        </td>
                        <td className="p-3.5 text-center">
                          {primaryAdmin ? (
                            <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={(e) => handleOpenEdit(s, e)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="تعديل القسم"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => handleOpenDelete(s, e)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="حذف القسم"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-semibold">عرض فقط</span>
                          )}
                        </td>
                      </tr>

                      {/* التفاصيل المنسدلة */}
                      {isOpen && (
                        <tr className="bg-orange-50/30 border-t border-slate-100">
                          <td colSpan={5} className="p-4">
                            {detailLoading === s.id ? (
                              <p className="text-xs text-slate-500">جارٍ تحميل قائمة التلاميذ والمعلمين...</p>
                            ) : (
                              <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                  {(() => {
                                    const expandedTeachers = groupSectionTeachers(
                                      Array.isArray(d?.teachers) ? d.teachers : s.teachers
                                    );
                                    return (
                                      <>
                                        <h3 className="font-bold text-orange-900 text-xs mb-2">
                                          المعلمون المسندون ({expandedTeachers.length}):
                                        </h3>
                                        {expandedTeachers.length > 0 ? (
                                          <ul className="space-y-1 text-xs">
                                            {expandedTeachers.map((t) => (
                                              <li key={t.id || t.full_name} className="flex items-center gap-1.5">
                                                <span>👨‍🏫 {t.full_name}</span>
                                                {t.subjects.length > 0 && (
                                                  <span className="text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded-full">
                                                    {t.subjects.join(' + ')}
                                                  </span>
                                                )}
                                              </li>
                                            ))}
                                          </ul>
                                        ) : (
                                          <p className="text-slate-400 text-xs">لا يوجد معلمون مسندون حالياً</p>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                                <div>
                                  {(() => {
                                    const studentsList = Array.isArray(d?.students) ? d.students : [];
                                    return (
                                      <>
                                        <h3 className="font-bold text-orange-900 text-xs mb-2">
                                          قائمة التلاميذ ({d ? studentsList.length : (s.active_students_count ?? 0)}):
                                        </h3>
                                        {d ? (
                                          studentsList.length > 0 ? (
                                            <ul className="space-y-1 text-xs max-h-48 overflow-y-auto pr-1">
                                              {studentsList.map((st) => (
                                                <li
                                                  key={st.enrollment_id ?? st.id}
                                                  className="flex items-center justify-between p-1.5 bg-white rounded-lg border border-slate-100"
                                                >
                                                  <span className="font-medium text-slate-800">
                                                    {st.first_name} {st.last_name}
                                                  </span>
                                                  <span className="text-slate-400 text-[10px]">
                                                    {st.student_code}
                                                  </span>
                                                </li>
                                              ))}
                                            </ul>
                                          ) : (
                                            <p className="text-slate-400 text-xs">لا يوجد تلاميذ نشطون في هذا القسم</p>
                                          )
                                        ) : (
                                          <p className="text-slate-400 text-xs">تعذّر جلب قائمة التلاميذ</p>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal: إضافة قسم جديد ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">إضافة قسم جديد</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionMsg && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold ${
                  actionMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            <form onSubmit={handleCreateSection} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  اسم أو رمز القسم (مثل: أ، ب، ج، 1، 2):
                </label>
                <input
                  type="text"
                  required
                  placeholder="أ"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  المستوى الدراسي:
                </label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                >
                  {DEFAULT_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                  <option value="custom">مستوى آخر (تحديد يدوي)...</option>
                </select>
              </div>

              {newLevel === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    اكتب اسم المستوى الجديد:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="التحضيري / الروضة..."
                    value={customLevel}
                    onChange={(e) => setCustomLevel(e.target.value)}
                    className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || !newName.trim()}
                  className="flex-1 py-3 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : 'حفظ القسم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: تعديل قسم ── */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">تعديل بيانات القسم</h2>
              <button
                onClick={() => setEditTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionMsg && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold ${
                  actionMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            <form onSubmit={handleUpdateSection} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  اسم أو رمز القسم:
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  المستوى التعليمي:
                </label>
                <input
                  type="text"
                  required
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="flex-1 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || !editName.trim()}
                  className="flex-1 py-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : 'تحديث البيانات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: تأكيد حذف قسم ── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">تأكيد حذف القسم</h3>
              <p className="text-xs text-slate-500">
                هل أنت متأكد من حذف القسم{' '}
                <span className="font-bold text-slate-900">
                  {deleteTarget.level?.name} - {deleteTarget.name}
                </span>{' '}
                نهائياً من منظومة PWA؟
              </p>
            </div>

            {actionMsg && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold ${
                  actionMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {actionMsg.text}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors cursor-pointer"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleDeleteSection}
                disabled={submitting}
                className="flex-1 py-3 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
              >
                {submitting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
