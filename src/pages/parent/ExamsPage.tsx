import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { parentAPI, type ExamItem } from '../../services/parentApi';
import { useVisibilityPolling } from '@/lib/networkState';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  Clock,
  MapPin,
  ChevronRight,
  Calendar,
  Sparkles,
} from 'lucide-react';

export default function ExamsPage() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<{ upcoming: ExamItem[]; past: ExamItem[] }>({ upcoming: [], past: [] });
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load exams with light real-time polling (every 20 seconds)
  const fetchExams = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    Promise.allSettled([
      parentAPI.getAllExams(),
      parentAPI.getChildren(),
    ])
      .then(([examsRes, chRes]) => {
        if (examsRes.status === 'fulfilled') {
          setExams(examsRes.value || { upcoming: [], past: [] });
          setError(null);
        } else {
          console.error('Failed to load exams:', examsRes.reason);
          if (!silent) {
            setError('تعذر تحميل روزنامة الامتحانات. يرجى التحقق من اتصالك بالإنترنت.');
          }
        }
        if (chRes.status === 'fulfilled') {
          const list = Array.isArray(chRes.value) ? chRes.value : (chRes.value as any).data || [];
          setChildren(list);
        }
      })
      .catch((err) => {
        console.error('Failed in fetchExams:', err);
        if (!silent) {
          setError('حدث خطأ أثناء تحميل البيانات.');
        }
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchExams(false);
  }, [fetchExams]);

  useVisibilityPolling(() => {
    fetchExams(true);
  }, 20_000);

  const filterExams = (list: ExamItem[]) => {
    if (selectedChildId === 'all') return list;
    return list.filter((e) => e.student_id === selectedChildId);
  };

  const filteredUpcoming = filterExams(exams.upcoming || []);
  const filteredPast = filterExams(exams.past || []);

  if (loading && exams.upcoming.length === 0 && exams.past.length === 0 && !error) {
    return (
      <div className="space-y-4 animate-pulse" dir="rtl">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-36 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-36 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error && exams.upcoming.length === 0 && exams.past.length === 0) {
    return (
      <div className="space-y-5" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer shadow-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">روزنامة الامتحانات 📝</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مواعيد الاختبارات، الفروض التأليفية، وتوزيع القاعات
              </p>
            </div>
          </div>
        </div>
        <ErrorState
          title="تعذر تحميل روزنامة الامتحانات"
          message={error}
          onRetry={() => {
            setError(null);
            fetchExams(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#c42e75] cursor-pointer shadow-xs"
            title="رجوع"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>الامتحانات والاختبارات</span>
              <span className="text-sm">📝</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              الجدول الزمني المعتمد للامتحانات والعدّ التنازلي (تحيين لحظي من المنصة)
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 bg-pink-50 dark:bg-pink-950/40 text-[#c42e75] dark:text-pink-300 text-xs font-bold rounded-full border border-pink-200/50">
          <Sparkles className="w-3.5 h-3.5" />
          <span>السنة 2026-2027</span>
        </span>
      </div>

      {/* Children Filter */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedChildId('all')}
            className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedChildId === 'all'
                ? 'bg-gradient-to-r from-[#c42e75] to-[#e0569a] text-white shadow-md'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700'
            }`}
          >
            جميع الأبناء ({(exams.upcoming || []).length})
          </button>
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedChildId === c.id
                  ? 'bg-gradient-to-r from-[#c42e75] to-[#e0569a] text-white shadow-md'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Upcoming Exams Timeline */}
      <div className="space-y-3.5">
        <h3 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-1">
          الامتحانات القادمة ({filteredUpcoming.length})
        </h3>

        {filteredUpcoming.length > 0 ? (
          <div className="relative border-r-2 border-[#c42e75]/30 dark:border-pink-900/60 pr-5 mr-3 space-y-4">
            {filteredUpcoming.map((exam) => (
              <div
                key={exam.id}
                className={`relative rounded-3xl p-5 border transition-all ${
                  exam.is_near
                    ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80 shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/80 shadow-xs'
                }`}
              >
                {/* Timeline Dot Indicator */}
                <span
                  className={`absolute -right-[27px] top-6 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                    exam.is_near ? 'bg-amber-500 animate-ping' : 'bg-[#c42e75]'
                  }`}
                />
                <span
                  className={`absolute -right-[27px] top-6 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                    exam.is_near ? 'bg-amber-500' : 'bg-[#c42e75]'
                  }`}
                />

                {/* Top Row: Subject + Countdown Badge */}
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#c42e75] dark:text-pink-400 block mb-0.5">
                      {exam.student_name ? `للتلميذ: ${exam.student_name} (${exam.section || ''})` : `امتحان ${exam.exam_type}`}
                    </span>
                    <h4 className="font-black text-base text-slate-900 dark:text-white">
                      {exam.subject}
                    </h4>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black shadow-xs ${
                      exam.is_near
                        ? 'bg-amber-500 text-slate-950 font-black animate-pulse'
                        : 'bg-pink-50 dark:bg-pink-950/60 text-[#c42e75] dark:text-pink-300 font-bold'
                    }`}
                  >
                    {exam.days_text}
                  </span>
                </div>

                {/* Details Footer */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-[#c42e75]" />
                    <span>{exam.exam_date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <Clock className="w-3.5 h-3.5 text-[#c42e75]" />
                    <span>
                      {exam.start_time?.slice(0, 5)} ({exam.duration_minutes} د)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{exam.room || 'قاعة دراسية'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State when no upcoming exams are published */
          <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/80 shadow-xs">
            <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
              لا توجد روزنامة امتحانات منشورة حالياً
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              سيتم عرض مواعيد وتفاصيل الامتحانات والاختبارات فور اعتمادها ونشرها من قبل إدارة المدرسة.
            </p>
          </div>
        )}
      </div>

      {/* Past Exams */}
      {filteredPast.length > 0 && (
        <div className="space-y-2.5 pt-4">
          <h3 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-1">
            الامتحانات السابقة المنتهية ({filteredPast.length})
          </h3>

          <div className="space-y-2 opacity-80">
            {filteredPast.map((exam) => (
              <div
                key={exam.id}
                className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">{exam.subject}</span>
                  {exam.student_name && (
                    <span className="text-[11px] text-slate-400 mr-2">({exam.student_name})</span>
                  )}
                  <span className="text-[11px] text-slate-400 mr-2 font-mono">{exam.exam_date}</span>
                </div>
                <button
                  onClick={() => navigate('/parent/results')}
                  className="text-[11px] font-bold text-[#c42e75] hover:underline cursor-pointer"
                >
                  عرض النتيجة
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
