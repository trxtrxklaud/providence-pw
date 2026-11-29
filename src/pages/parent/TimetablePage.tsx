import { useCallback, useEffect, useState } from 'react';
import { parentAPI } from '../../services/parentApi';
import { useVisibilityPolling } from '@/lib/networkState';
import {
  Calendar,
  Clock,
  BookOpen,
  MapPin,
  AlertTriangle,
  GraduationCap,
  Sparkles,
} from 'lucide-react';

const DAYS_ORDER = [
  { key: 'monday', label: 'الاثنين', dayIndex: 1 },
  { key: 'tuesday', label: 'الثلاثاء', dayIndex: 2 },
  { key: 'wednesday', label: 'الأربعاء', dayIndex: 3 },
  { key: 'thursday', label: 'الخميس', dayIndex: 4 },
  { key: 'friday', label: 'الجمعة', dayIndex: 5 },
  { key: 'saturday', label: 'السبت', dayIndex: 6 },
];

/**
 * اختصار اسم المعلم للعرض داخل بطاقات الحصص (عرض فقط — لا يمس البيانات أو API):
 * «محمد أمين» → «م.أ» / «نجاة عبادلية» → «ن.ع»
 * إن كان الاسم كلمة واحدة: أول حرفين (سماح → سم).
 */
const teacherInitials = (name?: string | null): string => {
  const clean = (name ?? '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';

  const parts = clean.split(' ');
  const firstWord = parts[0] ?? '';
  const lastWord = parts[parts.length - 1] ?? '';

  if (parts.length === 1) {
    return firstWord.slice(0, 2);
  }

  const firstInitial = firstWord.charAt(0);
  const lastInitial = lastWord.charAt(0);

  if (firstInitial === lastInitial) {
    return firstWord.slice(0, 2);
  }

  return `${firstInitial}.${lastInitial}`;
};

export default function ParentTimetablePage() {
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [timetable, setTimetable] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial load of children
  useEffect(() => {
    parentAPI
      .getChildren()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setChildren(list);
        if (list.length > 0) {
          setSelectedChildId(list[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load children for timetable:', err);
        setError('تعذر تحميل بيانات الأبناء');
      })
      .finally(() => setLoading(false));
  }, []);

  const fetchCurrentTimetable = useCallback(
    (silent = false) => {
      if (!selectedChildId) return;
      if (!silent) setLoading(true);
      parentAPI
        .getTimetable(selectedChildId)
        .then((data) => {
          setTimetable(data);
          setError(null);
        })
        .catch((err) => {
          console.error('Failed to load timetable:', err);
          if (!silent) {
            setError('تعذر تحميل جدول الأوقات لهذا التلميذ');
          }
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [selectedChildId]
  );

  // Fetch timetable for selected child cleanly + pause polling when tab hidden or offline
  useEffect(() => {
    if (!selectedChildId) return;
    fetchCurrentTimetable(false);
  }, [selectedChildId, fetchCurrentTimetable]);

  useVisibilityPolling(
    () => {
      fetchCurrentTimetable(true);
    },
    20_000,
    Boolean(selectedChildId)
  );

  const activeChild = children.find((c) => c.id === selectedChildId);

  // Helper to extract sessions for any day format (array of objects or dictionary)
  const getDaySessions = (dayIndex: number, dayKey: string): any[] => {
    if (!timetable) return [];

    // 1. Backend format: timetable.days is array of { day_index, day_name, lessons }
    if (Array.isArray(timetable.days)) {
      const found = timetable.days.find(
        (d: any) => d.day_index === dayIndex || d.day_of_week === dayIndex
      );
      if (found && Array.isArray(found.lessons)) {
        return found.lessons;
      }
    }

    // 2. Object format: timetable.days keyed by dayKey or dayIndex
    if (timetable.days && typeof timetable.days === 'object' && !Array.isArray(timetable.days)) {
      if (Array.isArray(timetable.days[dayKey])) return timetable.days[dayKey];
      if (Array.isArray(timetable.days[dayIndex])) return timetable.days[dayIndex];
      if (Array.isArray(timetable.days[String(dayIndex)])) return timetable.days[String(dayIndex)];
    }

    // 3. Object format: timetable.schedule
    if (timetable.schedule) {
      if (Array.isArray(timetable.schedule[dayKey])) return timetable.schedule[dayKey];
      if (Array.isArray(timetable.schedule[dayIndex])) return timetable.schedule[dayIndex];
      if (Array.isArray(timetable.schedule[String(dayIndex)])) return timetable.schedule[String(dayIndex)];
    }

    return [];
  };

  // Count total sessions across all days to determine empty state
  const totalSessionsCount = DAYS_ORDER.reduce((acc, { key, dayIndex }) => {
    return acc + getDaySessions(dayIndex, key).length;
  }, 0);

  return (
    <div className="space-y-5" dir="rtl">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>جدول الأوقات الأسبوعي</span>
            <Calendar className="w-5 h-5 text-[#c42e75]" />
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            متابعة الحصص اليومية والتوقيت المدرسي لكل ابن (تحيين لحظي من المنصة)
          </p>
        </div>
      </div>

      {/* Children Filter */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {children.map((child) => (
            <button
              key={child.id}
              onClick={() => setSelectedChildId(child.id)}
              className={`py-2 px-4 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedChildId === child.id
                  ? 'bg-gradient-to-r from-[#c42e75] to-[#e0569a] text-white shadow-md'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-pink-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{child.name}</span>
              {child.section && (
                <span className="text-[10px] opacity-80">({child.section})</span>
              )}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        </div>
      ) : error ? (
        <div className="p-6 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-100 dark:border-rose-900/40 shadow-xs">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{error}</p>
        </div>
      ) : timetable && (
        <div className="space-y-4">
          {/* Summary Box */}
          <div className="bg-gradient-to-br from-[#c42e75]/10 via-[#e0569a]/10 to-transparent border border-[#c42e75]/20 p-4 rounded-3xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#c42e75] dark:text-pink-300">
                  {timetable.section || timetable.section_name || activeChild?.section || 'القسم الدراسي'}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  جدول حصص {activeChild?.name || 'التلميذ'}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#c42e75] text-white flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>السنة الدراسية 2026-2027</span>
              </span>
            </div>
          </div>

          {totalSessionsCount === 0 ? (
            /* Clear Empty State when section has no timetable yet */
            <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
              <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
                لا يوجد جدول أوقات مدرج لهذا القسم حالياً
              </h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                سيظهر جدول الأوقات الأسبوعي فور نشره واعتماده من قبل إدارة المدرسة.
              </p>
            </div>
          ) : (
            /* Days Timetable Cards */
            <div className="space-y-3">
              {DAYS_ORDER.map(({ key, label, dayIndex }) => {
                const sessions = getDaySessions(dayIndex, key);
                const hasSessions = Array.isArray(sessions) && sessions.length > 0;

                return (
                  <div
                    key={key}
                    className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                  >
                    <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-700/60 pb-2">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#c42e75]" />
                        {label}
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        {hasSessions ? `${sessions.length} حصص` : 'عطلة أو راحة'}
                      </span>
                    </div>

                    {hasSessions ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sessions.map((sess: any, idx: number) => (
                          <div
                            key={sess.id || idx}
                            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-white">
                                <BookOpen className="w-3.5 h-3.5 text-[#c42e75]" />
                                <span>{sess.subject || sess.title || 'مادة دراسية'}</span>
                              </div>
                              {sess.teacher && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  الأستاذ(ة): {teacherInitials(sess.teacher)}
                                </p>
                              )}
                            </div>

                            <div className="text-left font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>
                                  {sess.start_time?.slice(0, 5) || '08:00'} -{' '}
                                  {sess.end_time?.slice(0, 5) || '10:00'}
                                </span>
                              </span>
                              {sess.room && (
                                <span className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                                  <MapPin className="w-2.5 h-2.5" />
                                  <span>{sess.room}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-2 text-center text-xs text-slate-400">
                        لا توجد حصص مبرمجة في هذا اليوم
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
