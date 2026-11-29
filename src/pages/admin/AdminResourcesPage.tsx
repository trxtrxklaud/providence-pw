import { useCallback, useEffect, useState } from 'react';
import adminService, {
  type AdminSection,
  type AdminTeacher,
} from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import type {
  PwaResource,
  PwaExercise,
  PwaTransfer,
} from '@/db/pwaDb';

const loadPwaDb = () => import('@/db/pwaDb').then((m) => m.default);
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { exportToCSV } from '@/utils/exportUtils';
import {
  BookOpen,
  FileText,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  Download,
  ArrowRightLeft,
  X,
  FileCheck,
} from 'lucide-react';

export default function AdminResourcesPage() {
  const { isPrimaryAdmin, hasPermission, isViewOnly } = useAuthStore();
  const canWriteContent = isPrimaryAdmin() || (hasPermission('manage_content') && !isViewOnly());

  const [activeTab, setActiveTab] = useState<'resources' | 'exercises' | 'transfers'>('resources');
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<number | ''>('');

  const [resources, setResources] = useState<PwaResource[]>([]);
  const [exercises, setExercises] = useState<PwaExercise[]>([]);
  const [transfers, setTransfers] = useState<PwaTransfer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal: Add Resource
  const [showAddResourceModal, setShowAddResourceModal] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resFileName, setResFileName] = useState('');
  const [resSectionId, setResSectionId] = useState<number | ''>('');
  const [resCreatedBy, setResCreatedBy] = useState('إدارة المدرسة');

  // Modal: Add Exercise
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [exTitle, setExTitle] = useState('');
  const [exSubject, setExSubject] = useState('رياضيات');
  const [exDesc, setExDesc] = useState('');
  const [exDueDate, setExDueDate] = useState('');
  const [exSectionId, setExSectionId] = useState<number | ''>('');
  const [exTeacherId, setExTeacherId] = useState<number | ''>('');

  const [submitting, setSubmitting] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pwaDb = await loadPwaDb();
      const [secs, tchs, rList, eList, trList] = await Promise.all([
        adminService.getSections(),
        adminService.getTeachers(),
        pwaDb.getResources(selectedSectionId !== '' ? Number(selectedSectionId) : undefined),
        pwaDb.getExercises(selectedSectionId !== '' ? Number(selectedSectionId) : undefined),
        pwaDb.getTransfers(),
      ]);
      setSections(secs);
      setTeachers(tchs);
      setResources(rList);
      setExercises(eList);
      setTransfers(trList);
      if (secs.length > 0 && resSectionId === '') {
        setResSectionId(secs[0].id);
        setExSectionId(secs[0].id);
      }
      if (tchs.length > 0 && exTeacherId === '') {
        setExTeacherId(tchs[0].id);
      }
    } catch {
      setError('تعذّر تحميل بيانات الموارد والتمارين.');
    } finally {
      setLoading(false);
    }
  }, [selectedSectionId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ── إضافة مورد تعليمي ──
  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      const pwaDb = await loadPwaDb();
      await pwaDb.addResource({
        title: resTitle.trim(),
        section_id: Number(resSectionId || (sections[0]?.id ?? 1)),
        file_name: resFileName.trim() || `${resTitle.trim()}.pdf`,
        file_path: `/resources/${resFileName.trim() || 'document.pdf'}`,
        created_by: resCreatedBy.trim() || 'الإدارة',
      });
      setActionMsg({ type: 'success', text: 'تمت إضافة المورد التعليمي بنجاح.' });
      setResTitle('');
      setResFileName('');
      setTimeout(() => {
        setShowAddResourceModal(false);
        setActionMsg(null);
        void loadData();
      }, 1000);
    } catch {
      setActionMsg({ type: 'error', text: 'تعذّر حفظ المورد.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── حذف مورد ──
  const handleDeleteResource = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المورد؟')) return;
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteResource(id);
    void loadData();
  };

  // ── إضافة تمرين ──
  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;

    setSubmitting(true);
    setActionMsg(null);
    try {
      const pwaDb = await loadPwaDb();
      await pwaDb.addExercise({
        title: exTitle.trim(),
        subject: exSubject.trim(),
        description: exDesc.trim(),
        due_date: exDueDate || new Date().toISOString().slice(0, 10),
        section_id: Number(exSectionId || (sections[0]?.id ?? 1)),
        teacher_id: Number(exTeacherId || (teachers[0]?.id ?? 1)),
      });
      setActionMsg({ type: 'success', text: 'تم إنشاء التمرين وإسناده بنجاح.' });
      setExTitle('');
      setExDesc('');
      setTimeout(() => {
        setShowAddExerciseModal(false);
        setActionMsg(null);
        void loadData();
      }, 1000);
    } catch {
      setActionMsg({ type: 'error', text: 'تعذّر حفظ التمرين.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── اعتماد / رفض تمرين ──
  const handleUpdateStatus = async (id: number, status: 'approved' | 'rejected') => {
    const pwaDb = await loadPwaDb();
    await pwaDb.updateExerciseStatus(id, status);
    void loadData();
  };

  // ── حذف تمرين ──
  const handleDeleteExercise = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا التمرين؟')) return;
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteExercise(id);
    void loadData();
  };

  // ── تصدير Excel ──
  const handleExport = () => {
    if (activeTab === 'resources') {
      const headers = ['المعرف', 'القسم', 'عنوان المورد', 'اسم الملف', 'المُعِدّ', 'تاريخ الإضافة'];
      const rows = resources.map((r) => {
        const sec = sections.find((s) => s.id === r.section_id);
        return [
          r.id,
          sec ? `${sec.level?.name || ''} - ${sec.name}` : `قسم ${r.section_id}`,
          r.title,
          r.file_name || '—',
          r.created_by,
          r.created_at,
        ];
      });
      exportToCSV('الموارد_التعليمية_2026_2027', headers, rows);
    } else if (activeTab === 'exercises') {
      const headers = ['المعرف', 'القسم', 'المادة', 'عنوان التمرين', 'المعلم المشرف', 'تاريخ التسليم', 'الحالة'];
      const rows = exercises.map((e) => {
        const sec = sections.find((s) => s.id === e.section_id);
        const tch = teachers.find((t) => t.id === e.teacher_id);
        return [
          e.id,
          sec ? `${sec.level?.name || ''} - ${sec.name}` : `قسم ${e.section_id}`,
          e.subject || '—',
          e.title,
          tch?.first_name || '—',
          e.due_date,
          e.status === 'approved' ? 'معتمد' : e.status === 'rejected' ? 'مرفوض' : 'معلق',
        ];
      });
      exportToCSV('التمارين_والواجبات_2026_2027', headers, rows);
    } else {
      const headers = ['المعرف', 'اسم التلميذ', 'القسم المصدر', 'القسم الوجهة', 'المسؤول عن النقل', 'التاريخ والوقت'];
      const rows = transfers.map((t) => [
        t.id,
        t.student_name,
        t.from_section_name || `قسم ${t.from_section}`,
        t.to_section_name || `قسم ${t.to_section}`,
        t.created_by,
        t.created_at,
      ]);
      exportToCSV('سجل_حركات_النقل_2026_2027', headers, rows);
    }
  };

  if (loading && sections.length === 0) return <SkeletonList count={8} />;

  if (error && sections.length === 0) {
    return (
      <EmptyState
        icon="❌"
        title="حدث خطأ"
        message={error}
        action={
          <button
            onClick={() => void loadData()}
            className="px-6 py-3 bg-amber-600 text-white rounded-2xl cursor-pointer"
          >
            إعادة المحاولة
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-5 p-4 max-w-5xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-100 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">إدارة الموارد والتمارين وسجل النقل</h1>
            <p className="text-xs text-slate-500">
              السنة الدراسية 2026-2027 — رفع الموارد، مراجعة واعتماد التمارين، وسجل التحويلات
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {activeTab === 'resources' && canWriteContent && (
            <button
              onClick={() => setShowAddResourceModal(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مورد</span>
            </button>
          )}

          {activeTab === 'exercises' && canWriteContent && (
            <button
              onClick={() => setShowAddExerciseModal(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة تمرين</span>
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

      {/* Tabs */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-xs gap-1.5">
        <button
          onClick={() => setActiveTab('resources')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'resources'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>الموارد التعليمية ({resources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('exercises')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'exercises'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>التمارين والواجبات ({exercises.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transfers')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === 'transfers'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>سجل حركات النقل ({transfers.length})</span>
        </button>
      </div>

      {/* فلتر الأقسام */}
      {activeTab !== 'transfers' && (
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center gap-3">
          <label className="text-xs font-bold text-stone-700 shrink-0">فلترة حسب القسم:</label>
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full bg-white text-stone-900 border border-stone-300 rounded-xl p-2.5 text-xs font-medium shadow-xs focus:outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-400/20"
          >
            <option value="">كل الأقسام</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.level?.name ? `${s.level.name} - ` : ''}قسم {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tab Content: الموارد التعليمية */}
      {activeTab === 'resources' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">عنوان المورد</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">القسم الموجه إليه</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">اسم الملف / الرابط</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">المُعِدّ</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">تاريخ الإضافة</th>
                  <th className="p-3.5 text-center text-xs font-bold text-slate-600">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resources.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 text-sm">
                      لا توجد موارد تعليمية مسجلة لهذا القسم حالياً
                    </td>
                  </tr>
                ) : (
                  resources.map((r) => {
                    const sec = sections.find((s) => s.id === r.section_id);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5 font-bold text-slate-900 text-sm flex items-center gap-2">
                          <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>{r.title}</span>
                        </td>
                        <td className="p-3.5 text-slate-600 text-xs">
                          {sec ? `${sec.level?.name || ''} - ${sec.name}` : `قسم ${r.section_id}`}
                        </td>
                        <td className="p-3.5 text-slate-500 text-xs font-mono">
                          {r.file_name || 'document.pdf'}
                        </td>
                        <td className="p-3.5 text-slate-700 text-xs font-medium">{r.created_by}</td>
                        <td className="p-3.5 text-slate-400 text-xs font-mono">{r.created_at}</td>
                        <td className="p-3.5 text-center">
                          {canWriteContent ? (
                            <button
                              onClick={() => handleDeleteResource(r.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="حذف المورد"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: التمارين والواجبات */}
      {activeTab === 'exercises' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">عنوان التمرين</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">المادة</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">القسم</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">تاريخ التسليم</th>
                  <th className="p-3.5 text-center text-xs font-bold text-slate-600">الحالة</th>
                  <th className="p-3.5 text-center text-xs font-bold text-slate-600">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exercises.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 text-sm">
                      لا توجد تمارين مسجلة لهذا القسم حالياً
                    </td>
                  </tr>
                ) : (
                  exercises.map((e) => {
                    const sec = sections.find((s) => s.id === e.section_id);
                    return (
                      <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5 text-slate-900 text-sm">
                          <div className="font-bold">{e.title}</div>
                          {e.description && (
                            <div className="text-slate-400 text-xs mt-0.5 max-w-xs truncate">{e.description}</div>
                          )}
                        </td>
                        <td className="p-3.5 text-slate-700 text-xs font-semibold">{e.subject}</td>
                        <td className="p-3.5 text-slate-600 text-xs">
                          {sec ? `${sec.level?.name || ''} - ${sec.name}` : `قسم ${e.section_id}`}
                        </td>
                        <td className="p-3.5 text-slate-500 text-xs font-mono">{e.due_date}</td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              e.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : e.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {e.status === 'approved' ? 'معتمد' : e.status === 'rejected' ? 'مرفوض' : 'معلق'}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          {canWriteContent ? (
                            <div className="flex items-center justify-center gap-1.5">
                              {e.status !== 'approved' && (
                                <button
                                  onClick={() => handleUpdateStatus(e.id, 'approved')}
                                  className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                  title="اعتماد التمرين"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                              )}
                              {e.status !== 'rejected' && (
                                <button
                                  onClick={() => handleUpdateStatus(e.id, 'rejected')}
                                  className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                  title="رفض التمرين"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteExercise(e.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="حذف التمرين"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">عرض فقط</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: سجل حركات النقل */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">اسم التلميذ</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">القسم المصدر</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">القسم الوجهة</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">المسؤول عن النقل</th>
                  <th className="p-3.5 text-right text-xs font-bold text-slate-600">التاريخ والوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 text-sm">
                      لا توجد حركات نقل مسجلة حتى الآن
                    </td>
                  </tr>
                ) : (
                  transfers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900 text-sm flex items-center gap-2">
                        <ArrowRightLeft className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{tr.student_name}</span>
                      </td>
                      <td className="p-3.5 text-slate-600 text-xs">
                        <span className="bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                          {tr.from_section_name || `قسم ${tr.from_section}`}
                        </span>
                      </td>
                      <td className="p-3.5 text-emerald-700 text-xs">
                        <span className="bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md font-bold">
                          {tr.to_section_name || `قسم ${tr.to_section}`}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-700 text-xs font-medium">{tr.created_by}</td>
                      <td className="p-3.5 text-slate-400 text-xs font-mono">{tr.created_at}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal إضافة مورد جديد ── */}
      {showAddResourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">إضافة مورد تعليمي جديد</h2>
              <button
                onClick={() => setShowAddResourceModal(false)}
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

            <form onSubmit={handleCreateResource} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان المورد:</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: كراس التمارين الصيفية في الرياضيات"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">القسم الموجه إليه:</label>
                <select
                  value={resSectionId}
                  onChange={(e) => setResSectionId(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level?.name ? `${sec.level.name} - ` : ''}قسم {sec.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم الملف أو الرابط:</label>
                <input
                  type="text"
                  placeholder="math_exercises_part1.pdf"
                  value={resFileName}
                  onChange={(e) => setResFileName(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم المُعِدّ / المعلم:</label>
                <input
                  type="text"
                  value={resCreatedBy}
                  onChange={(e) => setResCreatedBy(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddResourceModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || !resTitle.trim()}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : 'حفظ المورد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal إضافة تمرين جديد ── */}
      {showAddExerciseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">إضافة تمرين جديد للقسم</h2>
              <button
                onClick={() => setShowAddExerciseModal(false)}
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

            <form onSubmit={handleCreateExercise} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان التمرين:</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: تطبيقات الحساب الذهني"
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">المادة التعليمية:</label>
                <input
                  type="text"
                  required
                  placeholder="رياضيات / إيقاظ علمي / لغة عربية"
                  value={exSubject}
                  onChange={(e) => setExSubject(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">القسم:</label>
                  <select
                    value={exSectionId}
                    onChange={(e) => setExSectionId(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.level?.name ? `${sec.level.name} - ` : ''}قسم {sec.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المعلم المشرف:</label>
                  <select
                    value={exTeacherId}
                    onChange={(e) => setExTeacherId(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    {teachers.map((tch) => (
                      <option key={tch.id} value={tch.id}>
                        {tch.first_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">آخر أجل للتسليم:</label>
                <input
                  type="date"
                  value={exDueDate}
                  onChange={(e) => setExDueDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">تفاصيل أو تعليمات التمرين:</label>
                <textarea
                  rows={2}
                  placeholder="اكتب التوجيهات أو التعليمات للتلاميذ..."
                  value={exDesc}
                  onChange={(e) => setExDesc(e.target.value)}
                  className="w-full border border-slate-200 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddExerciseModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || !exTitle.trim()}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {submitting ? 'جارٍ الحفظ...' : 'حفظ التمرين'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
