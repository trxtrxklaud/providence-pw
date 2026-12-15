import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { parentAPI, type ExamItem, type ResultItem, type PaymentStatusResponse } from '../../services/parentApi';
import {
  Calendar,
  Award,
  BookOpen,
  CreditCard,
  Clock,
  MapPin,
  AlertTriangle,
  ChevronRight,
  UserCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  PhoneCall,
  CalendarCheck,
  Download,
  Sparkles,
} from 'lucide-react';
import { exportToCSV } from '../../utils/exportUtils';
import { KIDS_ENABLED } from '../../modules/kids/config';

export default function ChildDetailPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const id = Number(childId);
  const activeTab = searchParams.get('tab') || 'timetable';

  const [child, setChild] = useState<any>(null);
  const [timetable, setTimetable] = useState<any>(null);
  const [exams, setExams] = useState<{ upcoming: ExamItem[]; past: ExamItem[] }>({ upcoming: [], past: [] });
  const [results, setResults] = useState<ResultItem[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);

    Promise.allSettled([
      parentAPI.getChild(id),
      parentAPI.getTimetable(id),
      parentAPI.getChildExams(id),
      parentAPI.getChildResults(id),
      parentAPI.getChildAttendance(id),
      parentAPI.getPaymentStatus(id),
    ])
      .then(([childRes, ttRes, examsRes, resultsRes, attRes, payRes]) => {
        if (cancelled) return;

        if (childRes.status === 'fulfilled') setChild(childRes.value);
        if (ttRes.status === 'fulfilled') setTimetable(ttRes.value);
        if (examsRes.status === 'fulfilled') setExams(examsRes.value);
        if (resultsRes.status === 'fulfilled') setResults(resultsRes.value.results || []);
        if (attRes.status === 'fulfilled') setAttendance(attRes.value.attendance || []);
        if (payRes.status === 'fulfilled') setPaymentStatus(payRes.value);

        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load child details:', err);
          setError('تعذر تحميل بيانات التلميذ');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const setTab = (t: string) => {
    setSearchParams({ tab: t });
  };

  const handleExport = () => {
    if (!child) return;
    const filename = `تقرير_${child.name?.replace(/\s+/g, '_') || 'تلميذ'}_2026_2027`;
    const headers = ['التصنيف', 'البيان / المادة', 'القيمة / العدد', 'الفترة / العملة', 'ملاحظات', 'التاريخ'];
    const rows: (string | number | null | undefined)[][] = [
      ['بيانات عامة', 'اسم التلميذ', child.name, '', '', ''],
      ['بيانات عامة', 'معرّف التلميذ', child.student_code || '', '', '', ''],
      ['بيانات عامة', 'المستوى والقسم', `${child.level} - قسم ${child.section}`, '', '', ''],
      ['بيانات عامة', 'السنة الدراسية', child.academic_year || '2026-2027', '', '', ''],
      [
        'التسديد المالي',
        'ملخص الخلاص',
        paymentStatus?.summary_text || (paymentStatus?.has_delay ? 'توجد متخلدات' : 'الوضع منتظم'),
        '',
        paymentStatus?.has_delay ? 'تنبيه: توجد دفعات غير مسددة' : 'خالص',
        '',
      ],
    ];

    if (paymentStatus?.months && paymentStatus.months.length > 0) {
      paymentStatus.months.forEach((m) => {
        rows.push([
          'أشهر الدراسة والتسديد',
          m.month_name,
          m.status === 'paid' ? 'خالص' : m.status === 'partial' ? 'خلاص جزئي' : 'غير مسدد',
          m.is_due_now ? 'مستحق الآن' : 'لاحق',
          '',
          '',
        ]);
      });
    }

    if (results && results.length > 0) {
      results.forEach((r) => {
        rows.push([
          'النتائج والتقييمات',
          r.subject,
          `${r.score} / ${r.max_score}`,
          r.term,
          r.remarks || '',
          r.published_at || '',
        ]);
      });
    }

    if (attendance && attendance.length > 0) {
      attendance.forEach((a) => {
        rows.push([
          'الغياب والسلوك',
          a.status === 'present' ? 'حاضر' : a.status === 'absent' ? 'غائب' : a.status === 'late' ? 'متأخر' : 'مبرر',
          a.delay_minutes ? `${a.delay_minutes} دقيقة` : '',
          '',
          a.reason || '',
          a.date || '',
        ]);
      });
    }

    exportToCSV(filename, headers, rows);
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error || !child) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-rose-100 dark:border-rose-900/40 shadow-xs">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">
          {error || 'لم يتم العثور على التلميذ'}
        </h3>
        <button
          onClick={() => navigate('/parent/children')}
          className="mt-3 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          العودة لقائمة الأبناء
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'timetable', label: 'الجدول الدراسي', icon: Calendar },
    { id: 'exams', label: 'الامتحانات', icon: CalendarCheck },
    { id: 'results', label: 'النتائج', icon: Award },
    { id: 'payments', label: 'التسديد', icon: CreditCard },
    { id: 'attendance', label: 'الغياب والسلوك', icon: UserCheck },
  ];

  return (
    <div className="space-y-5">
      {/* Top Bar with Back Button & Export */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/parent/children')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-xs cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>كل الأبناء</span>
        </button>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {KIDS_ENABLED ? (
            <button
              type="button"
              onClick={() => navigate(`/parent/kids/${child.id}/materials`)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>مساحة الطفل</span>
            </button>
          ) : null}
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير ملف الابن (Excel)</span>
          </button>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 hidden sm:inline">
            السنة {child.academic_year || '2026-2027'}
          </span>
        </div>
      </div>

      {/* Child Profile Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center font-bold text-2xl text-indigo-700 dark:text-indigo-300 shadow-xs flex-shrink-0">
          {child.photo_url ? (
            <img src={child.photo_url} alt={child.name} className="w-full h-full object-cover" />
          ) : (
            child.name?.charAt(0) || 'ت'
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white truncate">
            {child.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {child.level} • <span className="font-semibold text-slate-700 dark:text-slate-200">قسم {child.section}</span>
          </p>
          {child.student_code && (
            <span className="inline-block mt-1.5 px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-mono rounded-md">
              معرّف التلميذ: {child.student_code}
            </span>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={`flex items-center gap-1.5 py-2 px-3.5 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700/80'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}

      {/* 1. Timetable (الجدول الدراسي الأسبوعي) */}
      {activeTab === 'timetable' && (
        <div className="space-y-4">
          {timetable?.days && timetable.days.length > 0 ? (
            timetable.days.map((day: any) => (
              <div
                key={day.day_index}
                className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700/80 shadow-xs"
              >
                <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">{day.day_name}</h4>
                </div>

                <div className="space-y-2">
                  {(day.lessons && day.lessons.length > 0) ? (
                    day.lessons.map((lesson: any) => (
                      <div
                        key={lesson.id}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700/40"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="block text-xs font-extrabold text-slate-900 dark:text-white">
                              {lesson.subject}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              <span>{lesson.room || 'قاعة دراسية'}</span>
                              {lesson.teacher && (
                                <>
                                  <span>•</span>
                                  <span>{lesson.teacher}</span>
                                </>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-100 dark:border-slate-700">
                          <Clock className="w-3 h-3 text-indigo-500" />
                          <span>{lesson.start_time?.slice(0, 5)} - {lesson.end_time?.slice(0, 5)}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-2 text-center text-xs text-slate-400">
                      عطلة أو راحة
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl text-slate-400 text-xs">
              لم يتم إدراج جدول حصص لهذا القسم بعد
            </div>
          )}
        </div>
      )}

      {/* 2. Exams (جدول الامتحانات) */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          {/* Upcoming Exams */}
          <div>
            <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-1">
              الامتحانات القادمة
            </h4>
            {exams.upcoming.length > 0 ? (
              <div className="space-y-3">
                {exams.upcoming.map((exam) => (
                  <div
                    key={exam.id}
                    className={`p-4 rounded-3xl border transition-all ${
                      exam.is_near
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/80 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-2xl ${exam.is_near ? 'bg-amber-500 text-slate-950' : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600'}`}>
                          <CalendarCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h5 className="font-black text-sm text-slate-900 dark:text-white">
                            {exam.subject}
                          </h5>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            امتحان {exam.exam_type} • {exam.duration_minutes} دقيقة
                          </span>
                        </div>
                      </div>

                      {/* Countdown Badge */}
                      <span className={`px-3 py-1 rounded-full text-xs font-black shadow-xs ${
                        exam.is_near
                          ? 'bg-amber-500 text-slate-950 animate-pulse'
                          : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      }`}>
                        {exam.days_text}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{exam.exam_date} ({exam.start_time})</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.room}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center bg-white dark:bg-slate-800 rounded-3xl text-slate-400 text-xs">
                لا توجد امتحانات مبرمجة حالياً
              </div>
            )}
          </div>

          {/* Past Exams */}
          {exams.past.length > 0 && (
            <div>
              <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5 px-1">
                الامتحانات السابقة
              </h4>
              <div className="space-y-2 opacity-80">
                {exams.past.map((exam) => (
                  <div
                    key={exam.id}
                    className="p-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{exam.subject}</span>
                      <span className="text-[11px] text-slate-400 mr-2">{exam.exam_date}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">مكتمل</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Results (النتائج والتقديرات) */}
      {activeTab === 'results' && (
        <div className="space-y-3">
          {results.length > 0 ? (
            results.map((res) => {
              const score = res.score;
              const max = res.max_score;
              const isExcellent = score >= 16;
              const isGood = score >= 12 && score < 16;
              const isPassing = score >= 10 && score < 12;

              const badgeColor = isExcellent
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : isGood
                ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                : isPassing
                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';

              return (
                <div
                  key={res.id}
                  className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center justify-between"
                >
                  <div>
                    <h5 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {res.subject}
                    </h5>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {res.term || 'الفصل الأول'}
                    </p>
                    {res.remarks && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 italic">
                        « {res.remarks} »
                      </p>
                    )}
                  </div>

                  <div className="text-left flex flex-col items-end">
                    <span className={`px-3 py-1 rounded-2xl text-sm font-black font-mono ${badgeColor}`}>
                      {score} <span className="text-[11px] font-normal opacity-70">/ {max}</span>
                    </span>
                    {res.published_at && (
                      <span className="text-[10px] text-slate-400 mt-1">{res.published_at}</span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl text-slate-400 text-xs">
              لم تُنشر نتائج رسمية بعد لهذا الفصل
            </div>
          )}
        </div>
      )}

      {/* 4. Payments (التسديد — أسماء فقط وبدون أرقام/مبالغ) */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="font-black text-sm text-slate-900 dark:text-white">
                  {paymentStatus?.section_title || 'التسديد'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {paymentStatus?.summary_text || 'متابعة الأقساط الشهرية'}
                </p>
              </div>

              {/* Status Legend */}
              <div className="flex items-center gap-2 text-[10px] font-bold">
                <span className="flex items-center gap-1 text-emerald-600"><span className="w-2 h-2 rounded-full bg-emerald-500" />مدفوع</span>
                <span className="flex items-center gap-1 text-amber-600"><span className="w-2 h-2 rounded-full bg-amber-500" />جزئي</span>
                <span className="flex items-center gap-1 text-rose-600"><span className="w-2 h-2 rounded-full bg-rose-500" />غير مدفوع</span>
              </div>
            </div>

            {/* Months List (Names only, no numbers, no amounts!) */}
            <div className="grid grid-cols-2 gap-2.5">
              {paymentStatus?.months.map((m) => {
                const isPaid = m.status === 'paid';
                const isPartial = m.status === 'partial';

                const cardStyle = isPaid
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                  : isPartial
                  ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                  : 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200';

                const dotColor = isPaid ? 'bg-emerald-500' : isPartial ? 'bg-amber-500' : 'bg-rose-500';
                const label = isPaid ? 'مدفوع' : isPartial ? 'جزئي' : 'غير مدفوع';

                return (
                  <div
                    key={m.month_name}
                    className={`p-3 rounded-2xl border flex items-center justify-between ${cardStyle}`}
                  >
                    <span className="font-extrabold text-xs">{m.month_name}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                      <span>{label}</span>
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Contact School Button upon delay */}
            {paymentStatus?.has_delay && (
              <div className="mt-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-200 block">
                    يوجد أقساط مستحقة
                  </span>
                  <span className="text-[11px] text-amber-700 dark:text-amber-300">
                    يمكنك التواصل المباشر مع إدارة المدرسة للاستفسار
                  </span>
                </div>
                <button
                  onClick={() => navigate('/parent/messages')}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>تواصل مع الإدارة</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Attendance & Behavior (الغياب والسلوك) */}
      {activeTab === 'attendance' && (
        <div className="space-y-3">
          {attendance.length > 0 ? (
            attendance.map((rec) => {
              const isPresent = rec.status === 'present';
              const isAbsent = rec.status === 'absent';
              const isLate = rec.status === 'late';

              const icon = isPresent ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : isAbsent ? (
                <XCircle className="w-4 h-4 text-rose-500" />
              ) : isLate ? (
                <Clock className="w-4 h-4 text-amber-500" />
              ) : (
                <HelpCircle className="w-4 h-4 text-teal-500" />
              );

              const label = isPresent
                ? 'حاضر'
                : isAbsent
                ? 'غائب'
                : isLate
                ? 'متأخر'
                : 'غياب مبرر';

              return (
                <div
                  key={rec.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-3.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {icon}
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100">{rec.date}</span>
                      {rec.note && <p className="text-[11px] text-slate-400 mt-0.5">{rec.note}</p>}
                    </div>
                  </div>
                  <span className="font-extrabold text-[11px]">{label}</span>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl text-slate-400 text-xs">
              سجل الحضور والغياب سليم، لا توجد غيابات مسجلة
            </div>
          )}
        </div>
      )}
    </div>
  );
}
