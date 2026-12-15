import { Fragment, useCallback, useEffect, useState } from 'react';
import adminService, { type AdminStudent, type AdminSection } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { getActiveEnrollment } from '@/utils/enrollment';
import { exportToCSV } from '@/utils/exportUtils';
import { ArrowRightLeft, Trash2, Download, Filter, Plus, X } from 'lucide-react';
import ChildSpaceButton from '@/components/ChildSpaceButton';

const formatTND = (n: number | string | null | undefined) =>
  `${Number(n ?? 0).toFixed(3)} د.ت`;

interface StudentDetail {
  balance: number | null;
  feesTotal: number | null;
  feesRemaining: number | null;
}

export default function StudentsPage() {
  const { isPrimaryAdmin, hasPermission, user, activeRole } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();
  const currentRole = activeRole || (typeof user?.role === 'string' ? user.role : user?.role?.name || '');
  const canAccessKidsSpace = currentRole === 'admin' || currentRole === 'super-admin';
  const canViewFinance = primaryAdmin || hasPermission('view_financial_summary');

  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<number | ''>('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<number, StudentDetail>>({});
  const [detailLoading, setDetailLoading] = useState<number | null>(null);

  // Modals state
  const [transferStudent, setTransferStudent] = useState<AdminStudent | null>(null);
  const [targetSectionId, setTargetSectionId] = useState<number | ''>('');
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferMsg, setTransferMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [deleteStudentTarget, setDeleteStudentTarget] = useState<AdminStudent | null>(null);
  const [cancelReason, setCancelReason] = useState('طلب الولي / مغادرة التلميذ');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add Student State
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentCode, setNewStudentCode] = useState('');
  const [newStudentSectionId, setNewStudentSectionId] = useState<number | ''>('');
  const [newParentName, setNewParentName] = useState('');
  const [newParentPhone, setNewParentPhone] = useState('');
  const [addStudentSubmitting, setAddStudentSubmitting] = useState(false);
  const [addStudentMsg, setAddStudentMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load sections for filter & transfer
  useEffect(() => {
    adminService
      .getSections()
      .then((s) => setSections(Array.isArray(s) ? s : []))
      .catch(() => setSections([]));
  }, []);

  // بحث مؤجّل
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getStudents({
        page,
        per_page: 20,
        search: debouncedSearch || undefined,
        section_id: selectedSection !== '' ? Number(selectedSection) : undefined,
        academic_year_id: 3, // السنة النشطة 2026-2027
      });
      setStudents(res.data);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number } };
      setError(
        e?.response?.status === 401
          ? 'انتهت الجلسة — سجّل الدخول من جديد'
          : e?.response?.status === 403
            ? 'حسابك لا يملك صلاحية عرض التلاميذ'
            : 'فشل تحميل التلاميذ',
      );
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedSection]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleExpand = async (id: number) => {
    if (!canViewFinance) {
      return;
    }
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (details[id]) return;
    setDetailLoading(id);
    try {
      const [balance, feesByEnrollment] = await Promise.all([
        adminService.getStudentBalance(id),
        adminService.getStudentFees(id),
      ]);
      const allFees = feesByEnrollment.flatMap((e) => e.fees);
      setDetails((prev) => ({
        ...prev,
        [id]: {
          balance,
          feesTotal: allFees.reduce((s, f) => s + Number(f.amount_due ?? 0), 0),
          feesRemaining: allFees.reduce((s, f) => s + Number(f.remaining ?? 0), 0),
        },
      }));
    } catch {
      setDetails((prev) => ({
        ...prev,
        [id]: { balance: null, feesTotal: null, feesRemaining: null },
      }));
    } finally {
      setDetailLoading(null);
    }
  };

  // ── تنفيذ نقل التلميذ ──
  const handleExecuteTransfer = async () => {
    if (!transferStudent || !targetSectionId) {
      setTransferMsg({ type: 'error', text: 'يرجى اختيار القسم الوجهة.' });
      return;
    }
    const currentEnr = getActiveEnrollment(transferStudent.enrollments);
    const sourceSectionId = (currentEnr as any)?.section_id || (transferStudent as any)?.section_id;

    if (!sourceSectionId) {
      setTransferMsg({ type: 'error', text: 'تعذّر تحديد القسم المصدر للتلميذ.' });
      return;
    }
    if (sourceSectionId === Number(targetSectionId)) {
      setTransferMsg({ type: 'error', text: 'لا يمكن النقل إلى نفس القسم الحالي.' });
      return;
    }

    setTransferSubmitting(true);
    setTransferMsg(null);
    try {
      const res = await adminService.transferStudent({
        academic_year_id: 3,
        source_section_id: Number(sourceSectionId),
        destination_section_id: Number(targetSectionId),
        student_ids: [transferStudent.id],
      });
      setTransferMsg({ type: 'success', text: res.message || 'تم نقل التلميذ بنجاح.' });
      setTimeout(() => {
        setTransferStudent(null);
        setTargetSectionId('');
        setTransferMsg(null);
        void load();
      }, 1200);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.destination_section_id?.[0] || 'تعذّر نقل التلميذ.';
      setTransferMsg({ type: 'error', text: msg });
    } finally {
      setTransferSubmitting(false);
    }
  };

  // ── تنفيذ أرشفة / إلغاء ترسيم التلميذ ──
  const handleExecuteDelete = async () => {
    if (!deleteStudentTarget) return;
    setDeleteSubmitting(true);
    setDeleteMsg(null);
    try {
      await adminService.cancelEnrollment(deleteStudentTarget.id, cancelReason);
      setDeleteMsg({ type: 'success', text: 'تمت أرشفة وإلغاء ترسيم التلميذ بنجاح.' });
      setTimeout(() => {
        setDeleteStudentTarget(null);
        setDeleteMsg(null);
        void load();
      }, 1200);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'تعذّر إلغاء الترسيم أو الأرشفة.';
      setDeleteMsg({ type: 'error', text: msg });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // ── إضافة تلميذ جديد ──
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    setAddStudentSubmitting(true);
    setAddStudentMsg(null);
    try {
      await adminService.addStudent({
        name: newStudentName.trim(),
        student_code: newStudentCode.trim(),
        section_id: Number(newStudentSectionId || (sections[0]?.id ?? 1)),
        parent_name: newParentName.trim(),
        parent_phone: newParentPhone.trim(),
      });
      setAddStudentMsg({ type: 'success', text: 'تمت إضافة التلميذ بنجاح في المنظومة.' });
      setNewStudentName('');
      setNewStudentCode('');
      setNewParentName('');
      setNewParentPhone('');
      setTimeout(() => {
        setShowAddStudentModal(false);
        setAddStudentMsg(null);
        void load();
      }, 1000);
    } catch {
      setAddStudentMsg({ type: 'error', text: 'تعذّر حفظ بيانات التلميذ.' });
    } finally {
      setAddStudentSubmitting(false);
    }
  };

  // ── تصدير Excel ──
  const handleExport = () => {
    const headers = [
      'المعرف',
      'اللقب والاسم',
      'رمز التلميذ',
      'الجنس',
      'المستوى والقسم',
      'ولي الأمر',
      'هاتف الولي',
    ];
    const rows = students.map((s) => {
      const enr = getActiveEnrollment(s.enrollments);
      const secName = (enr as any)?.section?.name || (s.enrollments?.[0] as any)?.section?.name || 'غير محدد';
      const lvlName = (enr as any)?.level?.name || (enr as any)?.section?.level?.name || '';
      return [
        s.id,
        `${s.last_name} ${s.first_name}`,
        s.student_code || '—',
        s.gender === 'male' ? 'ذكر' : 'أنثى',
        lvlName ? `${lvlName} - ${secName}` : secName,
        `${s.guardian_first_name || ''} ${s.guardian_last_name || ''}`.trim() || '—',
        s.guardian_phone || '—',
      ];
    });

    const secLabel = selectedSection ? `_قسم_${selectedSection}` : '';
    exportToCSV(`قائمة_تلاميذ_العناية_2026_2027${secLabel}`, headers, rows);
  };

  if (loading && students.length === 0) return <SkeletonList count={10} />;

  if (error && students.length === 0) {
    return (
      <EmptyState
        icon="❌"
        title="حدث خطأ"
        message={error}
        action={
          <button
            onClick={() => void load()}
            className="px-6 py-3 bg-orange-600 text-white rounded-lg cursor-pointer"
          >
            إعادة المحاولة
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4 p-1 sm:p-4" dir="rtl">
      {/* رأس الصفحة وأزرار التحكم */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900/95 p-4 rounded-2xl shadow-sm border border-slate-200/90 dark:border-slate-700/90">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50">
            إدارة التلاميذ (السنة النشطة 2026-2027)
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            الإجمالي: <strong className="text-slate-900 dark:text-white font-extrabold">{total}</strong> تلميذ(ة) نشط(ة)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {primaryAdmin && (
            <button
              onClick={() => setShowAddStudentModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>إضافة تلميذ جديد</span>
            </button>
          )}
          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>تصدير إلى Excel</span>
          </button>
        </div>
      </div>

      {/* شريط البحث والفلترة حسب القسم */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="بحث بالاسم أو الكود أو هاتف الولي..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-slate-300/90 dark:border-slate-700 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white dark:bg-slate-800/95 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm shadow-2xs"
          />
        </div>
        <div>
          <div className="relative">
            <select
              value={selectedSection}
              onChange={(e) => {
                setPage(1);
                setSelectedSection(e.target.value === '' ? '' : Number(e.target.value));
              }}
              className="w-full border border-slate-300/90 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800/95 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none pr-9 pl-3 shadow-2xs"
            >
              <option value="">جميع الأقسام</option>
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.level?.name ? `${sec.level.name} - ${sec.name}` : sec.name}
                </option>
              ))}
            </select>
            <Filter className="w-4 h-4 text-slate-500 dark:text-slate-300 absolute right-3 top-3.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* بطاقات التلاميذ على شاشات الهاتف (دون تمرير أفقي) */}
      <div className="sm:hidden space-y-2.5">
        {students.length === 0 ? (
          <div className="bg-white dark:bg-slate-900/95 rounded-2xl p-8 text-center text-slate-600 dark:text-slate-300 font-semibold border border-slate-200/90 dark:border-slate-700/90 shadow-xs text-sm">
            لا توجد نتائج مطابقة في السنة النشطة 2026-2027
          </div>
        ) : (
          students.map((s) => {
            const enr = getActiveEnrollment(s.enrollments);
            const sectionName =
              (enr as any)?.section?.name || (s.enrollments?.[0] as any)?.section?.name || 'غير محدد';
            const levelName = (enr as any)?.level?.name || (enr as any)?.section?.level?.name || '';
            const isOpen = expandedId === s.id;
            const d = details[s.id];

            return (
              <div
                key={s.id}
                onClick={() => void toggleExpand(s.id)}
                className={`rounded-2xl bg-white dark:bg-slate-900/95 border transition-all p-3.5 space-y-2.5 shadow-xs ${
                  isOpen
                    ? 'border-orange-400 dark:border-amber-400/70 ring-1 ring-orange-400/30 dark:ring-amber-400/30'
                    : 'border-slate-200/90 dark:border-slate-700/90'
                } ${canViewFinance ? 'cursor-pointer' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
                        {s.last_name} {s.first_name}
                      </span>
                      {(s.gender === 'male' || s.gender === 'female') && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            s.gender === 'male'
                              ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 border-blue-200/80 dark:border-blue-400/30'
                              : 'bg-pink-50 dark:bg-amber-500/20 text-pink-700 dark:text-amber-200 border-pink-200/80 dark:border-amber-400/30'
                          }`}
                        >
                          {s.gender === 'male' ? 'ذكر' : 'أنثى'}
                        </span>
                      )}
                    </div>
                    <span
                      className="inline-block mt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300"
                      dir="ltr"
                    >
                      {s.student_code || '—'}
                    </span>
                  </div>

                  <span className="shrink-0 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 rounded-xl text-[11px] font-bold">
                    {levelName ? `${levelName} - ${sectionName}` : sectionName}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="min-w-0">
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">الولي: </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {`${s.guardian_first_name || ''} ${s.guardian_last_name || ''}`.trim() || '—'}
                    </span>
                    {s.guardian_phone && (
                      <span
                        className="block text-[11px] text-slate-600 dark:text-slate-300 font-mono mt-0.5"
                        dir="ltr"
                      >
                        {s.guardian_phone}
                      </span>
                    )}
                  </div>

                  <div className="shrink-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canAccessKidsSpace && (
                        <ChildSpaceButton childId={s.id} basePath="/admin/kids" />
                      )}
                      {primaryAdmin ? (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setTransferStudent(s);
                              setTargetSectionId('');
                              setTransferMsg(null);
                            }}
                            title="نقل إلى قسم آخر"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-200 border border-blue-200/70 dark:border-blue-400/30 text-xs font-bold transition-all cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>نقل</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteStudentTarget(s);
                              setDeleteMsg(null);
                            }}
                            title="أرشفة / إلغاء ترسيم"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-200 border border-rose-200/70 dark:border-rose-400/30 text-xs font-bold transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>أرشفة</span>
                          </button>
                        </>
                      ) : !canAccessKidsSpace ? (
                        <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                          عرض فقط
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/80 -mx-3.5 -mb-3.5 p-3.5 rounded-b-2xl">
                    {detailLoading === s.id ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300">جارٍ فحص المستحقات المالية...</p>
                    ) : d && d.balance !== null ? (
                      <div className="flex flex-col gap-1 text-xs font-medium">
                        <span className="text-slate-800 dark:text-slate-100">
                          المتخلد:{' '}
                          <strong className="text-red-600 dark:text-rose-400 font-bold">
                            {formatTND(d.balance)}
                          </strong>
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          إجمالي الأقساط: {formatTND(d.feesTotal)} — المتبقي تفصيلاً: {formatTND(d.feesRemaining)}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        لا توجد بيانات مالية متوفرة لهذا التلميذ.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* جدول التلاميذ للشاشات المتوسطة والكبيرة */}
      <div className="hidden sm:block bg-white dark:bg-slate-900/95 rounded-2xl shadow-sm border border-slate-200/90 dark:border-slate-700/90 overflow-x-auto">
        <table className="w-full min-w-[700px] text-right">
          <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 text-xs font-bold border-b border-slate-200/80 dark:border-slate-700">
            <tr>
              <th className="p-3">الاسم واللقب</th>
              <th className="p-3">الكود</th>
              <th className="p-3">القسم</th>
              <th className="p-3">الولي</th>
              <th className="p-3 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {students.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-slate-600 dark:text-slate-300 font-medium">
                  لا توجد نتائج مطابقة في السنة النشطة 2026-2027
                </td>
              </tr>
            ) : (
              students.map((s) => {
                const enr = getActiveEnrollment(s.enrollments);
                const sectionName = (enr as any)?.section?.name || (s.enrollments?.[0] as any)?.section?.name || 'غير محدد';
                const levelName = (enr as any)?.level?.name || (enr as any)?.section?.level?.name || '';
                const isOpen = expandedId === s.id;
                const d = details[s.id];

                return (
                  <Fragment key={s.id}>
                    <tr
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors ${
                        isOpen ? 'bg-slate-50/90 dark:bg-slate-800/80' : ''
                      }`}
                    >
                      <td
                        onClick={() => void toggleExpand(s.id)}
                        className="p-3 font-bold text-slate-900 dark:text-slate-50 cursor-pointer"
                      >
                        {s.last_name} {s.first_name}{' '}
                        {(s.gender === 'male' || s.gender === 'female') && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold mr-1 border ${
                              s.gender === 'male'
                                ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 border-blue-200/80 dark:border-blue-400/30'
                                : 'bg-pink-50 dark:bg-amber-500/20 text-pink-700 dark:text-amber-200 border-pink-200/80 dark:border-amber-400/30'
                            }`}
                          >
                            {s.gender === 'male' ? 'ذكر' : 'أنثى'}
                          </span>
                        )}
                      </td>
                      <td
                        onClick={() => void toggleExpand(s.id)}
                        className="p-3 text-slate-600 dark:text-slate-300 font-mono text-xs cursor-pointer"
                      >
                        {s.student_code || '—'}
                      </td>
                      <td
                        onClick={() => void toggleExpand(s.id)}
                        className="p-3 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                      >
                        <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-lg text-xs font-semibold">
                          {levelName ? `${levelName} - ${sectionName}` : sectionName}
                        </span>
                      </td>
                      <td
                        onClick={() => void toggleExpand(s.id)}
                        className="p-3 text-slate-700 dark:text-slate-200 text-xs cursor-pointer"
                      >
                        {s.guardian_first_name} {s.guardian_last_name}
                        {s.guardian_phone && (
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                            {s.guardian_phone}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {canAccessKidsSpace && (
                            <ChildSpaceButton childId={s.id} basePath="/admin/kids" />
                          )}
                          {primaryAdmin ? (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setTransferStudent(s);
                                  setTargetSectionId('');
                                  setTransferMsg(null);
                                }}
                                title="نقل إلى قسم آخر"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-200 border border-blue-200/70 dark:border-blue-400/30 text-xs font-bold transition-all cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                <span>نقل</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteStudentTarget(s);
                                  setDeleteMsg(null);
                                }}
                                title="أرشفة / إلغاء ترسيم"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-200 border border-rose-200/70 dark:border-rose-400/30 text-xs font-bold transition-all cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>أرشفة</span>
                              </button>
                            </>
                          ) : !canAccessKidsSpace ? (
                            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">عرض فقط</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-slate-50/80 dark:bg-slate-800/90 border-t border-slate-200/80 dark:border-slate-700">
                        <td colSpan={5} className="p-3">
                          {detailLoading === s.id ? (
                            <p className="text-xs text-slate-600 dark:text-slate-300">جارٍ فحص المستحقات المالية...</p>
                          ) : d && d.balance !== null ? (
                            <div className="flex flex-wrap gap-4 text-xs font-medium">
                              <span className="text-slate-800 dark:text-slate-100">
                                المتخلد:{' '}
                                <strong className="text-red-600 dark:text-rose-400 font-bold">
                                  {formatTND(d.balance)}
                                </strong>
                              </span>
                              <span className="text-slate-600 dark:text-slate-300">
                                إجمالي الأقساط: {formatTND(d.feesTotal)} — المتبقي تفصيلاً: {formatTND(d.feesRemaining)}
                              </span>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              لا توجد بيانات مالية متوفرة لهذا التلميذ.
                            </p>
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

      {/* الترقيم */}
      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold shadow-xs disabled:opacity-40 cursor-pointer"
          >
            السابق
          </button>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {page} / {lastPage}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            disabled={page === lastPage}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold shadow-xs disabled:opacity-40 cursor-pointer"
          >
            التالي
          </button>
        </div>
      )}

      {/* ── Modal نقل التلميذ ── */}
      {transferStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span>نقل تلميذ إلى قسم جديد</span>
              </h3>
              <button
                onClick={() => setTransferStudent(null)}
                className="text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 p-3.5 rounded-xl space-y-1">
                <p className="text-slate-600 dark:text-slate-300">التلميذ:</p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  {transferStudent.last_name} {transferStudent.first_name} ({transferStudent.student_code || '—'})
                </p>
                <p className="text-slate-600 dark:text-slate-300 pt-1">القسم الحالي:</p>
                <p className="font-semibold text-blue-700 dark:text-blue-300">
                  {(() => {
                    const enr = getActiveEnrollment(transferStudent.enrollments);
                    return (enr as any)?.section?.name || 'غير مسجّل بقسم نشط';
                  })()}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">اختر القسم الوجهة:</label>
                <select
                  value={targetSectionId}
                  onChange={(e) => setTargetSectionId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="">-- اضغط لاختيار القسم --</option>
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level?.name ? `${sec.level.name} - ${sec.name}` : sec.name}
                    </option>
                  ))}
                </select>
              </div>

              {transferMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border ${
                    transferMsg.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700/60'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-700/60'
                  }`}
                >
                  {transferMsg.text}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setTransferStudent(null)}
                disabled={transferSubmitting}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={handleExecuteTransfer}
                disabled={transferSubmitting || !targetSectionId}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {transferSubmitting ? 'جارٍ النقل...' : 'تأكيد النقل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal أرشفة / إلغاء ترسيم ── */}
      {deleteStudentTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <span>أرشفة وإلغاء ترسيم تلميذ</span>
              </h3>
              <button
                onClick={() => setDeleteStudentTarget(null)}
                className="text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                هل أنت متأكد من رغبتك في أرشفة وإلغاء ترسيم التلميذ{' '}
                <strong className="text-slate-900 dark:text-white font-bold">
                  {deleteStudentTarget.last_name} {deleteStudentTarget.first_name}
                </strong>{' '}
                للسنة الدراسية الحالية 2026-2027؟
              </p>
              <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-700/60 rounded-xl text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed">
                🛡️ <strong>حماية البيانات:</strong> لن يتم حذف سجلات التلميذ أو العمليات المالية السابقة، بل سيتم إلغاء
                ترسيم السنة النشطة وأرشفة ملفه.
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1.5">سبب الأرشفة / الإلغاء:</label>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  placeholder="أدخل سبب الإلغاء (3 أحرف على الأقل)..."
                />
              </div>

              {deleteMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border ${
                    deleteMsg.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700/60'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-700/60'
                  }`}
                >
                  {deleteMsg.text}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setDeleteStudentTarget(null)}
                disabled={deleteSubmitting}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                تراجع
              </button>
              <button
                onClick={handleExecuteDelete}
                disabled={deleteSubmitting || cancelReason.trim().length < 3}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {deleteSubmitting ? 'جارٍ المعالجة...' : 'تأكيد الأرشفة'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── Modal إضافة تلميذ جديد ── */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Plus className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                <span>إضافة تلميذ جديد (2026-2027)</span>
              </h3>
              <button
                onClick={() => setShowAddStudentModal(false)}
                className="text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addStudentMsg && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold border ${
                  addStudentMsg.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700/60'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-700/60'
                }`}
              >
                {addStudentMsg.text}
              </div>
            )}

            <form onSubmit={handleCreateStudent} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  الاسم الكامل للتلميذ:
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: يوسف العكرمي"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  رمز التلميذ (اختياري):
                </label>
                <input
                  type="text"
                  placeholder="PRV-2026-XXX (يولّد تلقائياً إن ترك فارغاً)"
                  value={newStudentCode}
                  onChange={(e) => setNewStudentCode(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">القسم المدرسي:</label>
                <select
                  value={newStudentSectionId}
                  onChange={(e) => setNewStudentSectionId(Number(e.target.value))}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level?.name ? `${sec.level.name} - ` : ''}قسم {sec.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">اسم ولي الأمر:</label>
                <input
                  type="text"
                  placeholder="مثال: حبيب العكرمي"
                  value={newParentName}
                  onChange={(e) => setNewParentName(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">هاتف ولي الأمر:</label>
                <input
                  type="tel"
                  placeholder="97123456"
                  value={newParentPhone}
                  onChange={(e) => setNewParentPhone(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  dir="ltr"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-2xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={addStudentSubmitting || !newStudentName.trim()}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
                >
                  {addStudentSubmitting ? 'جارٍ الحفظ...' : 'حفظ التلميذ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
