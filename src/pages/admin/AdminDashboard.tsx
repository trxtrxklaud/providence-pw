import React, { useEffect, useState, useCallback } from 'react';
import {
  Users, School, UserCheck, BookOpen,
  Search, Plus, ChevronLeft, ChevronRight,
  RefreshCw, Trash2, Edit2, X, Bell,
} from 'lucide-react';
import adminService from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { getActiveEnrollment } from '@/utils/enrollment';
import type {
  AdminStats, AdminSection, AdminLevel, AdminTeacher, AdminFamily, AdminStudent,
} from '@/services/adminService';


// ─── كارت إحصاء ──────────────────────────────────────────────────────────────
const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}> = ({ icon, label, value, color }) => (
  <div className={`rounded-2xl p-4 ${color} flex items-center gap-3`}>
    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
      {icon}
    </div>
    <div>
      <p className="text-xs font-semibold opacity-80">{label}</p>
      <p className="text-2xl font-black">{value}</p>
    </div>
  </div>
);

// ─── شريط بحث ────────────────────────────────────────────────────────────────
const SearchBar: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder = 'بحث…' }) => (
  <div className="relative">
    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
    <input
      className="w-full border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
      dir="rtl"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

// ─── تبويبات ─────────────────────────────────────────────────────────────────
type Tab = 'stats' | 'sections' | 'students' | 'teachers' | 'families' | 'notify';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'stats',    label: 'الإحصاءات',   icon: <BookOpen className="w-4 h-4" /> },
  { id: 'sections', label: 'الأقسام',     icon: <School className="w-4 h-4" /> },
  { id: 'students', label: 'التلاميذ',    icon: <Users className="w-4 h-4" /> },
  { id: 'teachers', label: 'المعلمون',    icon: <UserCheck className="w-4 h-4" /> },
  { id: 'families', label: 'العائلات',    icon: <Users className="w-4 h-4" /> },
  { id: 'notify',   label: 'إشعار عام',   icon: <Bell className="w-4 h-4" /> },
];

// ─── Modal إنشاء / تعديل قسم ─────────────────────────────────────────────────
const SectionModal: React.FC<{
  levels: AdminLevel[];
  initial?: Partial<AdminSection>;
  onClose: () => void;
  onSave: (data: { level_id: number; name: string; code?: string; capacity?: number }) => Promise<void>;
}> = ({ levels, initial, onClose, onSave }) => {
  const [levelId, setLevelId]     = useState(initial?.level_id ?? (levels[0]?.id ?? 0));
  const [name, setName]           = useState(initial?.name ?? '');
  const [code, setCode]           = useState(initial?.code ?? '');
  const [capacity, setCapacity]   = useState(String(initial?.capacity ?? ''));
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  const submit = async () => {
    if (!name.trim()) { setError('اسم القسم مطلوب'); return; }
    setSaving(true); setError('');
    try {
      await onSave({
        level_id: Number(levelId),
        name: name.trim(),
        code: code.trim() || undefined,
        capacity: capacity ? Number(capacity) : undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'حدث خطأ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-slate-900">{initial?.id ? 'تعديل القسم' : 'إضافة قسم جديد'}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg p-2">{error}</p>}

        <div className="space-y-3">
          <label className="block text-sm font-semibold text-slate-700">
            المستوى
            <select
              className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm"
              value={levelId}
              onChange={(e) => setLevelId(Number(e.target.value))}
            >
              {levels.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            اسم القسم *
            <input
              className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: القسم أ"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            الرمز (اختياري)
            <input
              className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="مثال: 6A"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            الطاقة الاستيعابية
            <input
              type="number"
              min={1}
              max={100}
              className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="عدد التلاميذ الأقصى"
            />
          </label>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 bg-purple-600 text-white rounded-xl py-2 text-sm font-bold disabled:opacity-50"
          >
            {saving ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 rounded-xl py-2 text-sm font-bold"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── لوحة الإحصاءات ──────────────────────────────────────────────────────────
const StatsTab: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService.getStats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-center text-slate-400 py-12">جارٍ التحميل…</p>;
  if (error) return <p className="text-center text-red-500 py-12">{error}</p>;
  if (!stats) return null;

  return (
    <div className="space-y-4" dir="rtl">
      <h2 className="text-sm font-bold text-slate-500">
        السنة الدراسية: <span className="text-slate-800">{stats.academic_year ?? '—'}</span>
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<Users className="w-5 h-5 text-white" />}  label="تسجيلات نشطة"   value={stats.active_enrollments} color="bg-purple-600 text-white" />
        <StatCard icon={<School className="w-5 h-5 text-white" />} label="إجمالي التلاميذ" value={stats.total_students}     color="bg-orange-500 text-white" />
        <StatCard icon={<Users className="w-5 h-5 text-white" />}  label="ذكور"            value={stats.total_males}        color="bg-blue-500 text-white" />
        <StatCard icon={<Users className="w-5 h-5 text-white" />}  label="إناث"            value={stats.total_females}      color="bg-pink-500 text-white" />
        <StatCard icon={<BookOpen className="w-5 h-5 text-white" />} label="عدد الأقسام"  value={stats.sections_count}     color="bg-teal-600 text-white" />
        <StatCard icon={<UserCheck className="w-5 h-5 text-white" />} label="معلمون نشطون" value={stats.active_teachers}   color="bg-indigo-600 text-white" />
      </div>
    </div>
  );
};

// ─── تبويب الأقسام ────────────────────────────────────────────────────────────
const SectionsTab: React.FC = () => {
  const { isPrimaryAdmin } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [levels, setLevels]     = useState<AdminLevel[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]   = useState<AdminSection | undefined>(undefined);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([adminService.getSections(), adminService.getLevels()])
      .then(([s, l]) => { setSections(s); setLevels(l); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = sections.filter((s) =>
    s.name.includes(search) || (s.code ?? '').includes(search),
  );

  const handleDelete = async (s: AdminSection) => {
    if (!confirm(`حذف قسم "${s.name}"؟`)) return;
    try {
      await adminService.deleteSection(s.id);
      setSections((prev) => prev.filter((x) => x.id !== s.id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'فشل الحذف');
    }
  };

  const handleSave = async (data: Parameters<typeof adminService.createSection>[0]) => {
    if (editing?.id) {
      const updated = await adminService.updateSection(editing.id, data);
      setSections((prev) => prev.map((x) => (x.id === editing.id ? { ...x, ...updated } : x)));
    } else {
      const created = await adminService.createSection(data);
      setSections((prev) => [created, ...prev]);
    }
  };

  if (loading) return <p className="text-center text-slate-400 py-12">جارٍ التحميل…</p>;
  if (error) return <p className="text-center text-red-500 py-12">{error}</p>;

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex gap-2">
        <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder="ابحث عن قسم…" /></div>
        {primaryAdmin && (
          <button
            onClick={() => { setEditing(undefined); setShowModal(true); }}
            className="bg-purple-600 text-white rounded-xl px-4 py-2 text-sm font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> إضافة
          </button>
        )}
      </div>

      <div className="space-y-2">
        {filtered.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">{s.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {s.level?.name} · {s.active_students_count ?? 0} تلميذ
                  {s.capacity ? ` / ${s.capacity}` : ''}
                  {s.code ? ` · ${s.code}` : ''}
                </p>
              </div>
              {primaryAdmin && (
                <div className="flex gap-2">
                  <button
                    onClick={() => { setEditing(s); setShowModal(true); }}
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(s)}
                    className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-slate-400 py-8">لا توجد أقسام</p>
        )}
      </div>

      {showModal && (
        <SectionModal
          levels={levels}
          initial={editing}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

// ─── تبويب التلاميذ ──────────────────────────────────────────────────────────
const StudentsTab: React.FC = () => {
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');
  const [page, setPage]         = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal]       = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    adminService.getStudents({ page, search })
      .then((res) => {
        setStudents(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  // reset page on new search
  useEffect(() => { setPage(1); }, [search]);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <SearchBar value={search} onChange={setSearch} placeholder="اسم أو رمز أو هاتف…" />
        </div>
        <button onClick={load} className="p-2 rounded-xl hover:bg-slate-100">
          <RefreshCw className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <p className="text-xs text-slate-500">الإجمالي: {total} تلميذ(ة)</p>

      {loading ? (
        <p className="text-center text-slate-400 py-12">جارٍ التحميل…</p>
      ) : error ? (
        <p className="text-center text-red-500 py-8">{error}</p>
      ) : (
        <div className="space-y-2">
          {students.map((s) => {
            const activeEnroll = getActiveEnrollment(s.enrollments);
            return (
              <div key={s.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{s.last_name} {s.first_name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.student_code}
                      {activeEnroll?.section ? ` · ${activeEnroll.section.name}` : ' · غير مسجّل'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {s.guardian_first_name} {s.guardian_last_name}
                      {s.guardian_phone ? ` · ${s.guardian_phone}` : ''}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    s.gender === 'male' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'
                  }`}>
                    {s.gender === 'male' ? 'ذكر' : 'أنثى'}
                  </span>
                </div>
              </div>
            );
          })}
          {students.length === 0 && (
            <p className="text-center text-slate-400 py-8">لا توجد نتائج</p>
          )}
        </div>
      )}

      {/* الترقيم */}
      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-30"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-slate-700">
            {page} / {lastPage}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            disabled={page === lastPage}
            className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-30"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

// ─── تبويب المعلمين ───────────────────────────────────────────────────────────
const TeachersTab: React.FC = () => {
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');

  useEffect(() => {
    adminService.getTeachers()
      .then(setTeachers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = teachers.filter((t) =>
    `${t.first_name} ${t.last_name}`.includes(search) ||
    (t.phone ?? '').includes(search),
  );

  if (loading) return <p className="text-center text-slate-400 py-12">جارٍ التحميل…</p>;
  if (error) return <p className="text-center text-red-500 py-12">{error}</p>;
  if (teachers.length === 0)
    return <p className="text-center text-slate-400 py-12">لا يوجد معلمون بعد.</p>;

  return (
    <div className="space-y-4" dir="rtl">
      <SearchBar value={search} onChange={setSearch} placeholder="اسم أو هاتف المعلم…" />

      <div className="space-y-2">
        {filtered.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-slate-900">{t.last_name} {t.first_name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    t.is_active ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {t.is_active ? 'نشط' : 'غير نشط'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.job_title ?? t.staff_type} · {t.phone ?? '—'}
                </p>
                {t.sections.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {t.sections.map((s) => (
                      <span
                        key={s.section_id}
                        className="text-xs bg-purple-50 text-purple-700 rounded-lg px-2 py-0.5"
                      >
                        {s.section_name}
                        {s.subject ? ` (${s.subject})` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-slate-400 py-8">لا توجد نتائج</p>
        )}
      </div>
    </div>
  );
};

// ─── تبويب العائلات ──────────────────────────────────────────────────────────
const FamiliesTab: React.FC = () => {
  const [families, setFamilies] = useState<AdminFamily[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');
  const [page, setPage]         = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal]       = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    adminService.getFamilies(page, 20, search)
      .then((res) => {
        setFamilies(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search]);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <SearchBar value={search} onChange={setSearch} placeholder="اسم الولي أو الهاتف…" />
        </div>
        <button onClick={load} className="p-2 rounded-xl hover:bg-slate-100">
          <RefreshCw className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <p className="text-xs text-slate-500">إجمالي العائلات: {total}</p>

      {loading ? (
        <p className="text-center text-slate-400 py-12">جارٍ التحميل…</p>
      ) : error ? (
        <p className="text-center text-red-500 py-8">{error}</p>
      ) : (
        <div className="space-y-2">
          {families.map((f, i) => (
            <div key={`${f.guardian_phone}-${i}`} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">
                    {f.guardian_last_name} {f.guardian_first_name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{f.guardian_phone ?? '—'}</p>
                </div>
                <span className="text-sm font-black text-purple-700 bg-purple-50 rounded-xl px-3 py-1">
                  {f.student_count} أبناء
                </span>
              </div>
            </div>
          ))}
          {families.length === 0 && (
            <p className="text-center text-slate-400 py-8">لا توجد نتائج</p>
          )}
        </div>
      )}

      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-30">
            <ChevronRight className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-slate-700">{page} / {lastPage}</span>
          <button onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page === lastPage} className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-30">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

// ─── تبويب الإشعارات ─────────────────────────────────────────────────────────
const NotifyTab: React.FC = () => {
  const { isPrimaryAdmin, hasPermission, isViewOnly } = useAuthStore();
  const canSend = isPrimaryAdmin() || (hasPermission('manage_announcements') && !isViewOnly());
  const [title, setTitle]   = useState('');
  const [body, setBody]     = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError]   = useState('');

  if (!canSend) {
    return (
      <div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-xs font-bold text-slate-600" dir="rtl">
        حسابك في وضع «اطلاع فقط» — لا يمكن إرسال إشعارات عامة.
      </div>
    );
  }

  const send = async () => {
    if (!title.trim() || !body.trim()) { setError('العنوان والمحتوى مطلوبان'); return; }
    setSending(true); setError(''); setSuccess('');
    try {
      const res = await adminService.sendNotification({ title: title.trim(), body: body.trim() });
      setSuccess(res.message ?? 'تم إرسال الإشعار بنجاح');
      setTitle(''); setBody('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'فشل الإرسال');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <h2 className="font-bold text-slate-700">إرسال إشعار لجميع أولياء الأمور</h2>

      {success && <p className="bg-green-50 text-green-700 text-sm rounded-xl p-3">{success}</p>}
      {error   && <p className="bg-red-50 text-red-600 text-sm rounded-xl p-3">{error}</p>}

      <label className="block text-sm font-semibold text-slate-700">
        عنوان الإشعار *
        <input
          className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: إعلان مهم"
        />
      </label>

      <label className="block text-sm font-semibold text-slate-700">
        محتوى الإشعار *
        <textarea
          rows={5}
          className="mt-1 w-full border border-slate-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 resize-none"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="اكتب رسالتك هنا…"
        />
      </label>

      <button
        onClick={send}
        disabled={sending}
        className="w-full bg-purple-600 text-white rounded-xl py-3 font-black disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Bell className="w-4 h-4" />
        {sending ? 'جارٍ الإرسال…' : 'إرسال الإشعار'}
      </button>
    </div>
  );
};

// ─── الصفحة الرئيسية ──────────────────────────────────────────────────────────
const AdminDashboard: React.FC = () => {
  const { isPrimaryAdmin, hasPermission } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();
  const canViewStudents = primaryAdmin || hasPermission('view_parents_students');
  const canManageAnnouncements = primaryAdmin || hasPermission('manage_announcements');

  const visibleTabs = TABS.filter((tab) => {
    if (tab.id === 'stats') return true;
    if (tab.id === 'notify') return canManageAnnouncements;
    return canViewStudents;
  });

  const [activeTab, setActiveTab] = useState<Tab>('stats');

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* الرأس */}
      <header className="bg-white border-b border-slate-200 px-4 py-4">
        <h1 className="text-xl font-black text-slate-900">لوحة الإدارة</h1>
        <p className="text-xs text-slate-500 mt-0.5">مركّب العناية الخاصّ — سيدي بوزيد</p>
      </header>

      {/* التبويبات */}
      <div className="bg-white border-b border-slate-200 overflow-x-auto">
        <div className="flex px-2 py-1 gap-1 min-w-max">
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* المحتوى */}
      <main className="p-4 max-w-2xl mx-auto">
        {activeTab === 'stats'    && <StatsTab />}
        {activeTab === 'sections' && canViewStudents && <SectionsTab />}
        {activeTab === 'students' && canViewStudents && <StudentsTab />}
        {activeTab === 'teachers' && canViewStudents && <TeachersTab />}
        {activeTab === 'families' && canViewStudents && <FamiliesTab />}
        {activeTab === 'notify'   && canManageAnnouncements && <NotifyTab />}
      </main>
    </div>
  );
};

export default AdminDashboard;
