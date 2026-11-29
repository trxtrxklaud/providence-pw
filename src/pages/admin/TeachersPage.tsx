import { Fragment, useCallback, useEffect, useState } from 'react';
import adminService, {
  type AdminTeacher,
  type AdminTeacherDetail,
  type AdminSection,
} from '@/services/adminService';
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { exportToCSV } from '@/utils/exportUtils';
import { useAuthStore } from '@/store/useAuthStore';
import { Plus, Download, Edit3, Trash2, X, GraduationCap, Phone } from 'lucide-react';

interface GroupedTeacherSection {
  section_id: number;
  section_name?: string | null;
  level_name?: string | null;
  subjects: string[];
}

function groupTeacherSections(
  sections?: Array<{
    section_id: number;
    section_name?: string | null;
    level_name?: string | null;
    subject?: string | null;
  }>
): GroupedTeacherSection[] {
  if (!sections || sections.length === 0) return [];
  const map = new Map<number, GroupedTeacherSection>();

  for (const s of sections) {
    if (!map.has(s.section_id)) {
      map.set(s.section_id, {
        section_id: s.section_id,
        section_name: s.section_name,
        level_name: s.level_name,
        subjects: [],
      });
    }

    const entry = map.get(s.section_id)!;
    if (s.subject) {
      const sub = s.subject.trim();
      if (sub && !entry.subjects.includes(sub)) {
        entry.subjects.push(sub);
      }
    }
  }

  return Array.from(map.values());
}

export default function TeachersPage() {
  const { isPrimaryAdmin } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<number, AdminTeacherDetail>>({});
  const [detailLoading, setDetailLoading] = useState<number | null>(null);
  const [detailError, setDetailError] = useState<Record<number, boolean>>({});

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSubject, setNewSubject] = useState('اللغة العربية والتربية الإسلامية');
  const [newSectionId, setNewSectionId] = useState<number | ''>('');

  const [editTarget, setEditTarget] = useState<AdminTeacher | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editSectionId, setEditSectionId] = useState<number | ''>('');

  const [deleteTarget, setDeleteTarget] = useState<AdminTeacher | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Load sections for assignment
  useEffect(() => {
    adminService
      .getSections()
      .then((secs) => {
        setSections(secs);
        if (secs.length > 0 && newSectionId === '') {
          setNewSectionId(secs[0].id);
        }
      })
      .catch(() => setSections([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminService.getTeachers(debouncedSearch);
      setTeachers(Array.isArray(list) ? list : []);
    } catch {
      setTeachers([]);
      setError('فشل تحميل قائمة المعلمين من المنظومة.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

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
    await fetchDetail(id);
  };

  const fetchDetail = async (id: number) => {
    setDetailLoading(id);
    setDetailError((prev) => ({ ...prev, [id]: false }));
    try {
      const detail = await adminService.getTeacher(id);
      setDetails((prev) => ({ ...prev, [id]: detail }));
    } catch {
      // فشل الخادم = خطأ صريح مع إعادة محاولة داخل الصف المكشوف
      setDetailError((prev) => ({ ...prev, [id]: true }));
    } finally {
      setDetailLoading(null);
    }
  };

  // ── إضافة معلم جديد ──
  // الإنشاء غير متاح حالياً: معرفيه لا يصل الخادم أصلاً (لا endpoint للإنشاء).
  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim() || !newSubject.trim()) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.addTeacher({
        name: newName.trim(),
        phone: newPhone.trim(),
        subject: newSubject.trim(),
        section_id: Number(newSectionId || (sections[0]?.id ?? 1)),
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'تعذّر حفظ بيانات المعلم.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── فتح نافذة التعديل ──
  const handleOpenEdit = (t: AdminTeacher, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditTarget(t);
    setEditName(t.first_name);
    setEditPhone(t.phone || '');
    setEditSubject(t.job_title || '');
    const currentSecId = t.sections?.[0]?.section_id || (sections[0]?.id ?? 1);
    setEditSectionId(currentSecId);
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editName.trim()) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.updateTeacher(editTarget.id, {
        name: editName.trim(),
        phone: editPhone.trim(),
        subject: editSubject.trim(),
        section_id: Number(editSectionId || 1),
      });
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'تعذّر تحديث بيانات المعلم.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── فتح تأكيد الحذف ──
  const handleOpenDelete = (t: AdminTeacher, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget(t);
  };

  const handleDeleteTeacher = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setActionMsg(null);
    try {
      await adminService.deleteTeacher(deleteTarget.id);
      // النجاح هنا لا يُعرض إلا بعد نجاح الخادم فعلياً
      setActionMsg({ type: 'success', text: 'تم حذف المعلم بنجاح من المنظومة.' });
      setTimeout(() => {
        setDeleteTarget(null);
        setActionMsg(null);
        void load();
      }, 1000);
    } catch (err: any) {
      setActionMsg({
        type: 'error',
        text: err?.response?.data?.message || 'تعذّر حذف المعلم من الخادم.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ── تصدير Excel ──
  const handleExport = () => {
    const headers = ['المعرف', 'اسم المعلم', 'رقم الهاتف', 'المادة / الاختصاص', 'الأقسام المسندة'];
    const rows = safeTeachers.map((t) => {
      const assigned = groupTeacherSections(t.sections)
        .map((s) => `${s.level_name || ''} - ${s.section_name || ''}`)
        .join(' | ');
      return [t.id, t.first_name, t.phone || '', t.job_title || '', assigned || 'غير مسند'];
    });
    exportToCSV('معلمو_المدرسة_2026_2027', headers, rows);
  };

  const safeTeachers = Array.isArray(teachers) ? teachers : [];

  if (loading && safeTeachers.length === 0) return <SkeletonList count={8} />;

  if (error && safeTeachers.length === 0) {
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

  return (
    <div className="space-y-5 p-4 max-w-5xl mx-auto" dir="rtl">
      {/* رأس الصفحة وأزرار الإجراءات */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-100 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">إدارة الإطار التربوي (المعلمون)</h1>
            <p className="text-xs text-slate-500">
              السنة الدراسية 2026-2027 — متابعة المعلمين وإسناد الأقسام والمواد
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {primaryAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة معلّم جديد</span>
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

      {/* حقل البحث */}
      <div className="print:hidden">
        <input
          type="text"
          placeholder="بحث عن معلم بالاسم، الهاتف، أو المادة..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-stone-300 dark:border-stone-700 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 placeholder:text-stone-500 font-medium shadow-xs"
        />
      </div>

      {/* بطاقات الإحصاء السريع */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 print:hidden">
        <div className="bg-indigo-50/70 border border-indigo-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-indigo-600">{safeTeachers.length}</div>
          <div className="text-xs text-slate-600 font-medium">إجمالي المعلمين</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-2xl text-center">
          <div className="text-2xl font-black text-emerald-600">{sections.length}</div>
          <div className="text-xs text-slate-600 font-medium">الأقسام المغطاة</div>
        </div>
        <div className="bg-orange-50/70 border border-orange-100 p-4 rounded-2xl text-center col-span-2 md:col-span-1">
          <div className="text-2xl font-black text-orange-600">2026-2027</div>
          <div className="text-xs text-slate-600 font-medium">السنة الدراسية النشطة</div>
        </div>
      </div>

      {/* جدول المعلمين */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">اسم المعلم</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">الهاتف</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">المادة / الاختصاص</th>
                <th className="p-3.5 text-right text-xs font-bold text-slate-600">الأقسام المسندة</th>
                <th className="p-3.5 text-center text-xs font-bold text-slate-600">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {safeTeachers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 text-sm">
                    {search ? 'لا توجد نتائج مطابقة للبحث' : 'لا يوجد معلمون مسجلون حالياً'}
                  </td>
                </tr>
              ) : (
                safeTeachers.map((t) => {
                  const isOpen = expandedId === t.id;
                  const d = details[t.id];
                  const groupedSecs = groupTeacherSections(t.sections);

                  return (
                    <Fragment key={t.id}>
                      <tr
                        className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                          isOpen ? 'bg-indigo-50/30' : ''
                        }`}
                        onClick={() => void toggleExpand(t.id)}
                      >
                        <td className="p-3.5 font-bold text-slate-900 text-sm">
                          👨‍🏫 {t.first_name} {t.last_name}
                        </td>
                        <td className="p-3.5 text-slate-600 text-sm font-mono" dir="ltr">
                          {t.phone ? (
                            <span className="flex items-center gap-1 justify-end">
                              <span>{t.phone}</span>
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="p-3.5 text-slate-700 text-sm font-medium">
                          {t.job_title || 'تعليم أساسي'}
                        </td>
                        <td className="p-3.5 text-slate-600 text-sm">
                          {groupedSecs.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {groupedSecs.map((gs) => (
                                <span
                                  key={gs.section_id}
                                  className="bg-indigo-50 text-indigo-700 text-[11px] font-bold px-2 py-0.5 rounded-md border border-indigo-100"
                                >
                                  {gs.level_name ? `${gs.level_name} - ` : ''}
                                  {gs.section_name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">غير مسند</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          {primaryAdmin ? (
                            <div
                              className="flex items-center justify-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={(e) => handleOpenEdit(t, e)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="تعديل بيانات المعلم"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => handleOpenDelete(t, e)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="حذف المعلم"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">عرض فقط</span>
                          )}
                        </td>
                      </tr>

                      {/* التفاصيل المنسدلة عند الضغط */}
                      {isOpen && (
                        <tr className="bg-indigo-50/20 border-t border-slate-100">
                          <td colSpan={5} className="p-4">
                            {detailLoading === t.id ? (
                              <p className="text-xs text-slate-500">جارٍ تحميل بيانات الحضور والتلاميذ...</p>
                            ) : detailError[t.id] ? (
                              <ErrorState
                                title="تعذر تحميل تفاصيل المعلم"
                                message="تعذر جلب بيانات هذا المعلم من الخادم. أعد المحاولة."
                                onRetry={() => void fetchDetail(t.id)}
                              />
                            ) : (
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <h3 className="font-bold text-indigo-900 text-xs">معلومات العمل والوظيفة:</h3>
                                  <p className="text-xs text-slate-600">
                                    نوع الموظف: <span className="font-medium">{t.staff_type || 'معلم'}</span>
                                  </p>
                                  <p className="text-xs text-slate-600">
                                    تاريخ المباشرة:{' '}
                                    <span className="font-medium font-mono">{t.hire_date || '2026-09-01'}</span>
                                  </p>
                                  <p className="text-xs text-slate-600">
                                    إجمالي التلاميذ المشرف عليهم:{' '}
                                    <span className="font-bold text-indigo-700">
                                      {d?.total_students ?? '—'} تلميذ
                                    </span>
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <h3 className="font-bold text-indigo-900 text-xs">المواد والأقسام النشطة:</h3>
                                  <ul className="text-xs space-y-1">
                                    {groupedSecs.map((gs) => (
                                      <li key={gs.section_id} className="text-slate-700">
                                        • {gs.level_name} - قسم {gs.section_name} ({t.job_title})
                                      </li>
                                    ))}
                                  </ul>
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

      {/* ── Modal: إضافة معلّم جديد ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">إضافة معلّم جديد</h2>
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

            <form onSubmit={handleCreateTeacher} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الكامل للمعلم:</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: فتيحة حمدي"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف:</label>
                <input
                  type="tel"
                  required
                  placeholder="21717944"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المادة أو الاختصاص:</label>
                <input
                  type="text"
                  required
                  placeholder="اللغة العربية / الرياضيات / الفرنسية..."
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">إسناد إلى القسم المدرسي:</label>
                <select
                  value={newSectionId}
                  onChange={(e) => setNewSectionId(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level?.name ? `${sec.level.name} - ` : ''}قسم {sec.name}
                    </option>
                  ))}
                </select>
              </div>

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
                  disabled={submitting || !newName.trim() || !newPhone.trim()}
                  className="flex-1 py-3 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : 'حفظ المعلم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: تعديل بيانات المعلم ── */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">تعديل بيانات المعلم</h2>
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

            <form onSubmit={handleUpdateTeacher} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الكامل:</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف:</label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المادة / الاختصاص:</label>
                <input
                  type="text"
                  required
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">القسم المسند:</label>
                <select
                  value={editSectionId}
                  onChange={(e) => setEditSectionId(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level?.name ? `${sec.level.name} - ` : ''}قسم {sec.name}
                    </option>
                  ))}
                </select>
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

      {/* ── Modal: تأكيد حذف المعلم ── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">تأكيد حذف المعلم</h3>
              <p className="text-xs text-slate-500">
                هل أنت متأكد من حذف المعلم{' '}
                <span className="font-bold text-slate-900">{deleteTarget.first_name}</span>{' '}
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
                onClick={handleDeleteTeacher}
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
