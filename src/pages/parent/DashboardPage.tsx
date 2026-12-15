import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { parentAPI, type HomeSummaryResponse } from '../../services/parentApi';
import { KIDS_ENABLED } from '../../modules/kids/config';
import {
  CalendarCheck,
  BookOpen,
  Award,
  CreditCard,
  MessageSquare,
  Clock,
  AlertTriangle,
  ChevronLeft,
  GraduationCap,
  Bell,
  Sparkles,
  Users,
  FileText,
} from 'lucide-react';

export default function ParentDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<HomeSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    parentAPI
      .getHomeSummary()
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load parent home data:', err);
          setError('تعذر تحميل بيانات الصفحة الرئيسية. يرجى إعادة المحاولة.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="h-56 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-6 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-100 dark:border-rose-900/40 shadow-xs">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">تنبيه</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{error || 'حدث خطأ غير متوقع'}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-[#c42e75] hover:bg-[#a92564] text-white text-sm font-bold rounded-xl cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { today_summary, children, recent_announcements } = data;

  const paymentStatusConfig = {
    paid: { label: 'مدفوع', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
    partial: { label: 'جزئي', color: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-950/40' },
    unpaid: { label: 'غير مدفوع', color: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  };

  return (
    <div className="space-y-6">
      {/* 1. بطاقة ملخص اليوم بهوية مركّب العناية (Charcoal Hero Card with Warm Accents) */}
      <div className="relative overflow-hidden rounded-3xl bg-[#181824] border border-white/10 text-white p-5 sm:p-6 shadow-xl shadow-black/10">
        {/* Soft decorative background glows */}
        <div className="absolute top-0 left-0 w-52 h-52 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/15 backdrop-blur-md rounded-2xl inline-flex">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-white">ملخص اليوم</h2>
                <p className="text-xs text-pink-100/90 font-medium">
                  {new Date().toLocaleDateString('ar-TN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
            </div>

            {/* Payment status badge (colored only, no numbers) */}
            {today_summary?.payment_status && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold border border-white/20">
              <span className={`w-2.5 h-2.5 rounded-full ${paymentStatusConfig[today_summary.payment_status]?.color || 'bg-slate-300'}`} />
              <span>التسديد: {paymentStatusConfig[today_summary.payment_status]?.label}</span>
            </div>
            )}
          </div>

          {/* Quick Metrics Grid (3 Statistics per role) */}
          <div className="grid grid-cols-3 gap-2.5 mb-4">
            <div className="bg-white/15 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{today_summary?.children_count ?? 0}</span>
              <span className="text-[11px] text-pink-100 font-medium">عدد الأبناء</span>
            </div>

            <div className="bg-white/15 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{today_summary?.homework_due_count ?? 0}</span>
              <span className="text-[11px] text-pink-100 font-medium">واجبات اليوم</span>
            </div>

            <div className="bg-white/15 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black">{today_summary?.upcoming_exams_count ?? 0}</span>
              <span className="text-[11px] text-pink-100 font-medium">امتحانات قادمة</span>
            </div>
          </div>

          {/* Next Exam Countdown Highlight */}
          {today_summary?.next_exam && (
            <div className="bg-amber-400/25 border border-amber-300/40 backdrop-blur-md rounded-2xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-400/30 rounded-xl">
                  <CalendarCheck className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-100">امتحان قادم:</span>
                    <span className="text-xs font-extrabold text-white">{today_summary.next_exam.subject}</span>
                  </div>
                  <p className="text-[11px] text-amber-200/95 flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{today_summary.next_exam.exam_date}</span>
                    <span>•</span>
                    <span>{today_summary.next_exam.start_time}</span>
                  </p>
                </div>
              </div>

              <div className="px-3 py-1 bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-xs">
                {today_summary.next_exam.days_text}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. بطاقة لكل ابن (Swiper / Horizontal Cards) */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">ملف الأبناء</h3>
          </div>
          <Link
            to="/parent/children"
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
          >
            <span>عرض الجميع</span>
            <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>

        {/* Horizontal scrollable row */}
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none">
          {(children || []).map((child) => {
            const statusCfg = child?.indicators?.payment_status
              ? paymentStatusConfig[child?.indicators?.payment_status]
              : null;

            return (
              <div
                key={child.id}
                className="w-[85vw] max-w-[340px] flex-shrink-0 snap-center bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700/80 shadow-sm flex flex-col justify-between"
              >
                {/* Child Header */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/40 flex-shrink-0 flex items-center justify-center font-bold text-indigo-700 dark:text-indigo-300">
                        {child.photo_url ? (
                          <img src={child.photo_url} alt={child.name} className="w-full h-full object-cover" />
                        ) : (
                          child.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-sm line-clamp-1">
                          {child.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {child.level} • {child.section}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      {statusCfg && (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${statusCfg.bg} ${statusCfg.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.color}`} />
                        {statusCfg.label}
                      </span>
                      )}
                    </div>
                  </div>

                  {/* 4 Indicators */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {/* Indicator 1: Today's Homework */}
                    <div className="bg-slate-50 dark:bg-slate-700/40 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="text-[11px] font-bold">واجبات اليوم</span>
                      </div>
                      <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                        {child?.indicators?.today_homework_count > 0
                          ? `${child?.indicators?.today_homework_count} واجب مستحق`
                          : 'لا توجد واجبات'}
                      </span>
                    </div>

                    {/* Indicator 2: Upcoming Exam */}
                    <div className={`p-2.5 rounded-2xl border ${
                      child?.indicators?.upcoming_exam?.is_near
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60'
                        : 'bg-slate-50 dark:bg-slate-700/40 border-slate-100 dark:border-slate-700/50'
                    }`}>
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                        <CalendarCheck className={`w-3.5 h-3.5 ${child?.indicators?.upcoming_exam?.is_near ? 'text-amber-500' : 'text-teal-500'}`} />
                        <span className="text-[11px] font-bold">الامتحان القادم</span>
                      </div>
                      <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100 line-clamp-1">
                        {child?.indicators?.upcoming_exam
                          ? `${child?.indicators?.upcoming_exam.subject} (${child?.indicators?.upcoming_exam.days_text})`
                          : 'لا امتحانات قريبة'}
                      </span>
                    </div>

                    {/* Indicator 3: Latest Result */}
                    <div className="bg-slate-50 dark:bg-slate-700/40 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                        <Award className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[11px] font-bold">آخر نتيجة</span>
                      </div>
                      <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                        {child?.indicators?.latest_result
                          ? `${child?.indicators?.latest_result.score} / ${child?.indicators?.latest_result.max_score}`
                          : 'قيد الإعداد'}
                      </span>
                    </div>

                    {/* Indicator 4: Payment Status Dot */}
                    <div className="bg-slate-50 dark:bg-slate-700/40 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-700/50 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                        <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="text-[11px] font-bold">حالة التسديد</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {statusCfg ? (
                          <>
                            <span className={`w-2.5 h-2.5 rounded-full ${statusCfg.color}`} />
                            <span className={`text-xs font-black ${statusCfg.text}`}>{statusCfg.label}</span>
                          </>
                        ) : (
                          <span className="text-xs font-black text-slate-400">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card CTA */}
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/parent/children/${child.id}`)}
                    className="flex-1 py-2 px-3 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>عرض الملف الأكاديمي الشامل</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {KIDS_ENABLED ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/parent/kids/${child.id}/materials`)}
                      className="shrink-0 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 shadow-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>مساحة الطفل</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. الاختصارات السريعة (6 أيقونات) */}
      <div>
        <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mb-2.5 px-1">
          وصول سريع
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 text-center">
          {[
            { label: 'أبنائي', icon: Users, to: '/parent/children', color: 'bg-pink-50 text-[#c42e75] dark:bg-pink-950/60 dark:text-pink-400' },
            { label: 'الامتحانات', icon: CalendarCheck, to: '/parent/exams', color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' },
            { label: 'الواجبات', icon: BookOpen, to: '/parent/homework', color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400' },
            { label: 'النتائج', icon: Award, to: '/parent/results', color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' },
            { label: 'نتائج التلاميذ', icon: GraduationCap, to: '/parent/report-cards', color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400' },
            { label: 'التسديد', icon: CreditCard, to: '/parent/payments', color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400' },
            { label: 'النوادي', icon: Sparkles, to: '/parent/clubs', color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' },
            { label: 'قصص وتمارين', icon: FileText, to: '/parent/school-files', color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' },
            { label: 'الرسائل', icon: MessageSquare, to: '/parent/messages', color: 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform"
              >
                <div className={`p-2 rounded-xl mb-1.5 ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 4. قسم "آخر الإشعارات" (Recent Announcements) */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">آخر الإعلانات</h3>
          </div>
          <Link
            to="/parent/announcements"
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
          >
            <span>كل الإعلانات</span>
            <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>

        {recent_announcements && recent_announcements.length > 0 ? (
          <div className="space-y-3">
            {recent_announcements.map((ann) => (
              <div
                key={ann.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700/50 hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {ann.title}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {ann.published_at}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {ann.body}
                </p>
                {ann.section && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold rounded-md">
                    خاص بقسم: {ann.section}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-xs">
            لا توجد إعلانات جديدة في الوقت الحالي
          </div>
        )}
      </div>
    </div>
  );
}
