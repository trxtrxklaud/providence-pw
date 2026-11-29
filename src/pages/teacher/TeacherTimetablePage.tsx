import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { teacherAPI, type TeacherSection, type TodayScheduleResponse } from '../../services/teacherApi';
import { useVisibilityPolling } from '@/lib/networkState';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  Calendar,
  Users,
  Clock,
  BookOpen,
  MapPin,
  CalendarDays,
  CalendarX,
  Layers,
  Sparkles,
} from 'lucide-react';

interface TimetableSlot {
  id: number;
  section_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject: string;
  room?: string | null;
  employee?: {
    id: number;
    first_name: string;
    last_name: string;
  } | null;
}

export const ALL_DAYS = [
  { id: 1, name: 'الاثنين' },
  { id: 2, name: 'الثلاثاء' },
  { id: 3, name: 'الأربعاء' },
  { id: 4, name: 'الخميس' },
  { id: 5, name: 'الجمعة' },
  { id: 6, name: 'السبت' },
  { id: 7, name: 'الأحد' },
];

const WEEKLY_DAYS = [
  { id: 1, name: 'الاثنين' },
  { id: 2, name: 'الثلاثاء' },
  { id: 3, name: 'الأربعاء' },
  { id: 4, name: 'الخميس' },
  { id: 5, name: 'الجمعة' },
  { id: 6, name: 'السبت' },
];

export default function TeacherTimetablePage() {
  const { user } = useAuthStore();
  const isFemale = user?.gender === 'female' || (user as any)?.role === 'teacher_female';

  // Navigation tab: 'today' (default) or 'weekly'
  const [activeTab, setActiveTab] = useState<'today' | 'weekly'>('today');

  // ── Today's Schedule State ──────────────────────────────────────────────────
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [todayData, setTodayData] = useState<TodayScheduleResponse | null>(null);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayError, setTodayError] = useState<string | null>(null);
  const todayRequestIdRef = useRef(0);

  // ── Weekly Schedule State ───────────────────────────────────────────────────
  const [sections, setSections] = useState<TeacherSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<TeacherSection | null>(null);
  const [weeklySlots, setWeeklySlots] = useState<TimetableSlot[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [sectionsError, setSectionsError] = useState(false);
  const [sectionsAttempt, setSectionsAttempt] = useState(0);
  const [weeklySlotsLoading, setWeeklySlotsLoading] = useState(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);

  // 1. Fetch Today's Schedule with Race-Condition Protection
  const fetchTodaySchedule = useCallback((dayId?: number) => {
    const currentReq = ++todayRequestIdRef.current;
    setTodayLoading(true);
    setTodayError(null);

    teacherAPI
      .getTodaySchedule(dayId)
      .then((res) => {
        if (currentReq === todayRequestIdRef.current) {
          setTodayData(res);
          setSelectedDay(res.day_of_week);
        }
      })
      .catch((err) => {
        if (currentReq === todayRequestIdRef.current) {
          console.error('Failed to load today schedule:', err);
          setTodayError('تعذر تحميل جدول اليوم من الخادم. يرجى المحاولة مجدداً.');
        }
      })
      .finally(() => {
        if (currentReq === todayRequestIdRef.current) {
          setTodayLoading(false);
        }
      });
  }, []);

  // Initial load of today schedule (backend resolves Tunisia day)
  useEffect(() => {
    fetchTodaySchedule();
  }, [fetchTodaySchedule]);

  // 2. Fetch Teacher Sections for Weekly Tab (run once / on manual retry)
  useEffect(() => {
    let cancelled = false;
    teacherAPI
      .getSections()
      .then((data) => {
        if (cancelled) return;
        setSections(data);
        setSectionsError(false);
        if (data.length > 0) {
          setSelectedSection((prev) => prev || data[0]);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load teacher sections:', err);
          setSectionsError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setSectionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sectionsAttempt]);

  // 3. Fetch Timetable for Selected Section in Weekly Tab
  const fetchWeeklyTimetable = useCallback((sectionId: number, silent = false) => {
    if (!silent) setWeeklySlotsLoading(true);
    teacherAPI
      .getSectionTimetable(sectionId)
      .then((res: any) => {
        const rawSlots = Array.isArray(res) ? res : res.data || [];
        setWeeklySlots(rawSlots);
        setWeeklyError(null);
      })
      .catch((err: any) => {
        console.error('Failed to load section timetable:', err);
        if (!silent) {
          setWeeklyError('تعذر تحميل جدول أوقات هذا القسم من الخادم.');
        }
      })
      .finally(() => {
        if (!silent) setWeeklySlotsLoading(false);
      });
  }, []);

  useEffect(() => {
    if (activeTab !== 'weekly' || !selectedSection) {
      return;
    }
    fetchWeeklyTimetable(selectedSection.id, false);
  }, [activeTab, selectedSection, fetchWeeklyTimetable]);

  useVisibilityPolling(
    () => {
      if (selectedSection) {
        fetchWeeklyTimetable(selectedSection.id, true);
      }
    },
    20_000,
    activeTab === 'weekly' && Boolean(selectedSection)
  );

  const selectedDayInfo = ALL_DAYS.find((d) => d.id === selectedDay) || ALL_DAYS[0];

  return (
    <div className="space-y-5" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>جدول أوقات التدريس</span>
            <Calendar className={`w-5 h-5 ${isFemale ? 'text-[#4f8a14]' : 'text-[#1f7fb5]'}`} />
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            استعراض جدول الحصص اليومية والأسبوعية لأقسامك وفصولك المعتمدة مباشرة من المنظومة
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('today')}
            className={`flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'today'
                ? isFemale
                  ? 'bg-gradient-to-r from-[#4f8a14] to-[#6aa82a] text-white shadow-sm'
                  : 'bg-gradient-to-r from-[#1f7fb5] to-[#3fa3dc] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>جدول اليوم</span>
          </button>
          <button
            onClick={() => setActiveTab('weekly')}
            className={`flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'weekly'
                ? isFemale
                  ? 'bg-gradient-to-r from-[#4f8a14] to-[#6aa82a] text-white shadow-sm'
                  : 'bg-gradient-to-r from-[#1f7fb5] to-[#3fa3dc] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>الجدول الأسبوعي للقسم</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: جدول اليوم (Today's Schedule - Default)                            */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'today' && (
        <div className="space-y-4">
          {/* Day of Week Selector */}
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                اختر اليوم لعرض الحصص:
              </span>
              {todayData?.today_iso && (
                <span className="text-[11px] text-slate-400 font-medium">
                  اليوم بتوقيت تونس: <strong className="text-slate-700 dark:text-slate-300">{ALL_DAYS.find(d => d.id === todayData.today_iso)?.name}</strong>
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {ALL_DAYS.map((day) => {
                const isSelected = selectedDay === day.id;
                const isActualToday = todayData?.today_iso === day.id;
                return (
                  <button
                    key={day.id}
                    onClick={() => {
                      setSelectedDay(day.id);
                      fetchTodaySchedule(day.id);
                    }}
                    className={`relative py-2.5 px-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      isSelected
                        ? isFemale
                          ? 'bg-gradient-to-r from-[#4f8a14] to-[#6aa82a] text-white shadow-md'
                          : 'bg-gradient-to-r from-[#1f7fb5] to-[#3fa3dc] text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{day.name}</span>
                    {isActualToday && (
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                          isSelected
                            ? 'bg-white/25 text-white'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        }`}
                      >
                        اليوم
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Today Schedule Content */}
          {todayLoading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
              <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
            </div>
          ) : todayError ? (
            <ErrorState
              title="تعذر تحميل جدول اليوم"
              message={todayError}
              onRetry={() => fetchTodaySchedule(selectedDay || undefined)}
            />
          ) : todayData && todayData.sections.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-500">
                  حصص يوم {selectedDayInfo.name} — إجمالي {todayData.total_sections} أقسام و {todayData.total_slots} حصة
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  محدّث لحظياً من المنظومة
                </span>
              </div>

              {/* Sections List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {todayData.sections.map((section) => (
                  <div
                    key={section.id}
                    className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      {/* Section Card Header */}
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-2xl flex items-center justify-center ${
                            isFemale ? 'bg-[#4f8a14]/10 text-[#4f8a14]' : 'bg-[#1f7fb5]/10 text-[#1f7fb5]'
                          }`}>
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white">
                              {section.full_name}
                            </h3>
                            <span className="text-[10px] text-slate-400 font-bold font-mono">
                              {section.code || section.name}
                            </span>
                          </div>
                        </div>

                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {section.slots.length} {section.slots.length === 1 ? 'حصة' : 'حصص'}
                        </span>
                      </div>

                      {/* Section Slots (Grouped & Ordered Chronologically) */}
                      <div className="space-y-2">
                        {section.slots.map((slot) => (
                          <div
                            key={slot.id}
                            className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-600/40 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                                <span>{slot.subject}</span>
                              </span>
                              <span
                                className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60"
                                dir="ltr"
                              >
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>{slot.start_time} - {slot.end_time}</span>
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                              {slot.room ? (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-amber-500" />
                                  <span>{slot.room}</span>
                                </span>
                              ) : <span />}

                              {slot.teacher_name && (
                                <span className="font-medium text-slate-600 dark:text-slate-300">
                                  المعلم: {slot.teacher_name}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-2">
              <CalendarX className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
              <h3 className="text-base font-black text-slate-700 dark:text-slate-200">لا توجد حصص في هذا اليوم</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                ليس لديك أي حصص تدريس مجدولة ليوم {selectedDayInfo.name} ضمن جدول أوقاتك المعتمد
              </p>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: الجدول الأسبوعي للقسم (Existing Weekly Section Timetable)           */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'weekly' && (
        <div className="space-y-4">
          {/* Sections Selector */}
          {sections.length > 0 && (
            <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                اختر القسم لعرض جدوله:
              </span>
              <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => setSelectedSection(sec)}
                    className={`flex items-center gap-2 py-2 px-3.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      selectedSection?.id === sec.id
                        ? isFemale
                          ? 'bg-gradient-to-r from-[#4f8a14] to-[#6aa82a] text-white shadow-md'
                          : 'bg-gradient-to-r from-[#1f7fb5] to-[#3fa3dc] text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{sec.level} — {sec.name}</span>
                    <span className="text-[10px] opacity-80">({sec.students_count} تلميذ)</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {sectionsLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
              <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
            </div>
          ) : sectionsError ? (
            <ErrorState
              title="تعذر تحميل أقسام المعلم"
              message="تعذر جلب الأقسام المسندة إليك من الخادم. تحقق من اتصالك بالإنترنت وأعد المحاولة."
              onRetry={() => {
                setSectionsError(false);
                setSectionsAttempt((a) => a + 1);
              }}
            />
          ) : weeklyError && weeklySlots.length === 0 ? (
            <ErrorState
              title="تعذر تحميل جدول القسم"
              message={weeklyError}
              onRetry={() => selectedSection && fetchWeeklyTimetable(selectedSection.id, false)}
            />
          ) : selectedSection ? (
            <div className="space-y-4">
              {weeklySlotsLoading && weeklySlots.length === 0 ? (
                <div className="h-64 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-3xl" />
              ) : weeklySlots.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-slate-500">
                      حصص قسم {selectedSection.level} ({selectedSection.name}) — إجمالي {weeklySlots.length} حصة أسبوعية
                    </span>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      محدّث لحظياً من المنظومة
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {WEEKLY_DAYS.map((day) => {
                      const daySlots = weeklySlots.filter((s) => Number(s.day_of_week) === day.id);
                      return (
                        <div
                          key={day.id}
                          className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col"
                        >
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-700">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                              <CalendarDays className="w-4 h-4 text-slate-400" />
                              <span>{day.name}</span>
                            </span>
                            <span className="text-[11px] font-bold text-slate-400">
                              {daySlots.length} {daySlots.length === 1 ? 'حصة' : 'حصص'}
                            </span>
                          </div>

                          {daySlots.length > 0 ? (
                            <div className="space-y-2 flex-1">
                              {daySlots
                                .sort((a, b) => a.start_time.localeCompare(b.start_time))
                                .map((slot) => (
                                  <div
                                    key={slot.id}
                                    className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600/50 space-y-1"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1">
                                        <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                                        <span>{slot.subject}</span>
                                      </span>
                                      <span className="text-[10px] font-mono font-bold text-slate-500 flex items-center gap-1" dir="ltr">
                                        <Clock className="w-3 h-3 text-slate-400" />
                                        <span>{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</span>
                                      </span>
                                    </div>
                                    {(slot.room || slot.employee) && (
                                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                                        {slot.room ? (
                                          <span className="flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            <span>{slot.room}</span>
                                          </span>
                                        ) : <span />}
                                        {slot.employee && (
                                          <span>{slot.employee.first_name} {slot.employee.last_name}</span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                            </div>
                          ) : (
                            <div className="py-6 text-center text-slate-300 dark:text-slate-600 text-xs font-bold">
                              — لا توجد حصص —
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-10 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 text-slate-400 text-xs">
                  لم تقم إدارة المدرسة بإدراج جدول حصص لهذا القسم بعد.
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 text-slate-400 text-xs">
              لا توجد أقسام مسندة لحسابك حالياً.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
