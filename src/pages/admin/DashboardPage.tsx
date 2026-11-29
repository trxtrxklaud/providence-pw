import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import adminService, { type AdminStats } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import { SkeletonList } from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import {
  Users,
  GraduationCap,
  Calendar,
  Layers,
  FileSpreadsheet,
  MessageSquare,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Key,
  BookOpen,
  ClipboardList,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { isPrimaryAdmin, hasPermission } = useAuthStore();
  const primaryAdmin = isPrimaryAdmin();
  const canViewStudents = primaryAdmin || hasPermission('view_parents_students');
  const canViewFinance = primaryAdmin || hasPermission('view_financial_summary');
  const canViewMessages = primaryAdmin || hasPermission('manage_announcements');
  const canViewTimetable = primaryAdmin || hasPermission('manage_calendar');
  const canViewAttendance = primaryAdmin || hasPermission('manage_attendance');
  const canViewParentCodes = primaryAdmin || hasPermission('manage_parent_codes');
  const canViewContent = primaryAdmin || hasPermission('manage_content');
  const canViewActivityLog = primaryAdmin || hasPermission('view_activity_log');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const status = err?.response?.status;
        setError(
          status === 401
            ? 'انتهت الجلسة — سجّل الدخول من جديد'
            : status === 403
              ? 'حسابك لا يملك صلاحية عرض الإحصائيات'
              : 'فشل تحميل الإحصائيات',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <SkeletonList count={5} />;

  if (error) {
    return (
      <EmptyState
        icon="❌"
        title="حدث خطأ"
        message={error}
        action={
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-2xl bg-[#252a33] text-white font-bold text-xs"
          >
            إعادة المحاولة
          </button>
        }
      />
    );
  }

  const activeStudents = stats?.active_enrollments ?? stats?.total_students ?? 0;
  const activeTeachers = stats?.active_teachers ?? 0;
  const familiesCount = stats?.families_count ?? 0;

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. بطاقة ملخص الإدارة (Charcoal Hero Card with Amber Accents) */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0e0e16] border border-white/10 text-white p-5 sm:p-6 shadow-xl shadow-slate-950/25">
        <div className="absolute top-0 left-0 w-44 h-44 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-sky-400/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-white/10 backdrop-blur-md rounded-2xl inline-flex">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  لوحة القيادة الإدارية
                </h2>
                <p className="text-xs text-slate-300 font-medium">
                  مركّب العناية الخاصّ — {stats?.academic_year || 'السنة الدراسية الحالية'}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 backdrop-blur-md rounded-full text-xs font-bold border border-white/15 text-slate-100">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>النظام متصل</span>
            </span>
          </div>

          {/* 3 إحصائيات الإدارة الرئيسية: الطلاب | المعلمون | الرسائل/العائلات */}
          <div className="grid grid-cols-3 gap-2.5 mb-2">
            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{activeStudents}</span>
              <span className="text-[11px] text-slate-200 font-medium">الطلاب (تسجيل نشط)</span>
            </div>

            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{activeTeachers}</span>
              <span className="text-[11px] text-slate-200 font-medium">المعلمون النشطون</span>
            </div>

            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{familiesCount}</span>
              <span className="text-[11px] text-slate-200 font-medium">العائلات المسجلة</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. الوصول السريع (بحسب الصلاحيات المخولة للعضو) */}
      <div>
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mb-3 px-1">
          وصول سريع
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {canViewStudents && (
            <Link
              to="/admin/students"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-blue-50 text-blue-600 ring-1 ring-blue-200/70 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                الطلاب والتسجيلات
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                {stats?.total_students ?? 0} طالب مسجل
              </span>
            </Link>
          )}

          {canViewStudents && (
            <Link
              to="/admin/teachers"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-lime-50 text-lime-700 ring-1 ring-lime-300/70 dark:bg-lime-500/20 dark:text-lime-300 dark:ring-lime-400/30">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                الهيئة التدريسية
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                {activeTeachers} أستاذ ومعلم
              </span>
            </Link>
          )}

          {canViewFinance && (
            <Link
              to="/admin/unpaid"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-amber-50 text-amber-600 ring-1 ring-amber-200/80 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                التقارير والمتخلدات
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                متابعة الاستخلاص
              </span>
            </Link>
          )}

          {canViewMessages && (
            <Link
              to="/admin/messages"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-purple-50 text-purple-600 ring-1 ring-purple-200/70 dark:bg-purple-500/20 dark:text-purple-300 dark:ring-purple-400/30">
                <MessageSquare className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                الرسائل والتعميمات
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                كافة المستخدمين
              </span>
            </Link>
          )}

          {canViewAttendance && (
            <Link
              to="/admin/attendance"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/30">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                الحضور والغياب
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                المتابعة اليومية
              </span>
            </Link>
          )}

          {canViewParentCodes && (
            <Link
              to="/admin/activation"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/30">
                <Key className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                رموز تفعيل الأولياء
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                الأكواد والأجهزة
              </span>
            </Link>
          )}

          {canViewContent && (
            <Link
              to="/admin/resources"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-orange-50 text-orange-600 ring-1 ring-orange-200/70 dark:bg-orange-500/20 dark:text-orange-300 dark:ring-orange-400/30">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                الموارد والتمارين
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                المحتوى التعليمي
              </span>
            </Link>
          )}

          {canViewActivityLog && (
            <Link
              to="/admin/activity-log"
              className="bg-white dark:bg-slate-900/95 rounded-3xl p-4 border border-slate-200/95 dark:border-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm hover:shadow-md flex flex-col items-center justify-center active:scale-[0.98] sm:hover:-translate-y-0.5 transition-all"
            >
              <div className="p-2.5 rounded-2xl mb-2 bg-slate-100 text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                <ClipboardList className="w-6 h-6 text-amber-500 dark:text-amber-400" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                سجل النشاط
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                متابعة العمليات
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* 3. المؤشرات التفصيلية (الأقسام، المستويات، توزيع الجنس) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {canViewStudents && (
          <Link
            to="/admin/sections"
            className="bg-white dark:bg-slate-900/95 p-4 rounded-3xl border border-slate-200/95 dark:border-slate-700/90 shadow-sm hover:shadow-md flex items-center justify-between hover:border-slate-300 dark:hover:border-slate-600 transition-all"
          >
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-0.5">
                الأقسام والفصول
              </span>
              <span className="text-xl font-black text-slate-900 dark:text-white">
                {stats?.sections_count ?? 0}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
              <Layers className="w-5 h-5" />
            </div>
          </Link>
        )}

        <div className="bg-white dark:bg-slate-900/95 p-4 rounded-3xl border border-slate-200/95 dark:border-slate-700/90 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-0.5">
              المستويات التعليمية
            </span>
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {stats?.levels_count ?? 0}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {canViewTimetable && (
          <Link
            to="/admin/timetable"
            className="bg-white dark:bg-slate-900/95 p-4 rounded-3xl border border-slate-200/95 dark:border-slate-700/90 shadow-sm hover:shadow-md flex items-center justify-between hover:border-slate-300 dark:hover:border-slate-600 transition-all col-span-2 sm:col-span-1"
          >
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-0.5">
                الجداول المدرسية
              </span>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                محدثة ومعتمدة
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
              <Calendar className="w-5 h-5" />
            </div>
          </Link>
        )}
      </div>

      {/* 4. توزيع التلاميذ (ذكور وإناث) */}
      {(stats?.total_males !== undefined || stats?.total_females !== undefined) && (
        <div className="bg-white dark:bg-slate-900/95 p-4 rounded-3xl border border-slate-200/95 dark:border-slate-700/90 shadow-sm flex items-center justify-around text-xs font-bold text-slate-700 dark:text-slate-200">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>ذكور:</span>
            <strong className="text-slate-900 dark:text-white font-mono text-sm">{stats?.total_males ?? 0}</strong>
          </span>

          <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
            <span>إناث:</span>
            <strong className="text-slate-900 dark:text-white font-mono text-sm">{stats?.total_females ?? 0}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
