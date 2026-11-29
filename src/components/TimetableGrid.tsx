import EmptyState from './EmptyState';

export interface Lesson {
  id: number;
  subject: string;
  teacher: string;
  room: string;
  day: number; // 0-6 (0=الأحد ... 6=السبت) — نفس ترميز Date.getDay()
  period: number; // 1-8
  startTime: string; // "08:00"
  endTime: string; // "10:00"
}

interface Props {
  lessons?: Lesson[];
}

const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];
const PERIOD_HINTS = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'];

const toMinutes = (t: string) => {
  const [h = '0', m = '0'] = t.split(':');
  return Number(h) * 60 + Number(m);
};

/**
 * شبكة جدول الحصص — تعرض أعمدة الأيام الموجودة في البيانات فقط (+ اليوم الحالي)،
 * وتُبرز الحصة الجارية بمقارنة الوقت الفعلي مع startTime/endTime.
 */
export default function TimetableGrid({ lessons = [] }: Props) {
  if (!lessons || lessons.length === 0) {
    return (
      <EmptyState
        icon="📅"
        title="لا توجد حصص مسجلة"
        message="لم يتم إدراج جدول الحصص الأسبوعي لهذا القسم بعد."
      />
    );
  }

  const now = new Date();
  const today = now.getDay();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const daysInData = [...new Set(lessons.map((l) => l.day))].sort((a, b) => a - b);
  const visibleDays = [...new Set([...daysInData, today])].sort((a, b) => a - b);

  const getLesson = (day: number, period: number) =>
    lessons.find((l) => l.day === day && l.period === period);

  const isLive = (lesson: Lesson) =>
    lesson.day === today &&
    nowMinutes >= toMinutes(lesson.startTime) &&
    nowMinutes < toMinutes(lesson.endTime);

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden" dir="rtl">
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-black text-white">
              <th className="p-3 border-b border-l border-white/20 min-w-[80px] text-center font-bold">
                الحصة
              </th>
              {visibleDays.map((d) => (
                <th
                  key={d}
                  className={`p-3 border-b border-l border-white/20 min-w-[130px] text-center font-bold ${
                    d === today ? 'bg-white/20' : ''
                  }`}
                >
                  {DAY_NAMES[d]}
                  {d === today && <span className="block text-[10px] font-semibold">اليوم</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map((period, idx) => (
              <tr key={period} className={idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'}>
                <td className="p-2 border-b border-l border-gray-200 text-center font-medium">
                  <div className="text-slate-900 font-bold text-xs">{period}</div>
                  <div className="text-[11px] text-gray-500" dir="ltr">{PERIOD_HINTS[idx]}</div>
                </td>
                {visibleDays.map((d) => {
                  const lesson = getLesson(d, period);
                  const live = lesson ? isLive(lesson) : false;

                  return (
                    <td
                      key={`${d}-${period}`}
                      className={`p-1.5 border-b border-l border-gray-200 align-top ${
                        live ? 'bg-green-100/60 animate-pulse' : ''
                      }`}
                    >
                      {lesson ? (
                        <div
                          className={`p-2 rounded-lg border-2 transition-all ${
                            live
                              ? 'bg-green-100 border-green-500 shadow-xs'
                              : 'bg-blue-50/60 border-blue-200'
                          }`}
                        >
                          <div className="font-bold text-slate-900 text-xs mb-1">
                            {lesson.subject}
                          </div>
                          <div className="text-slate-600 text-[11px] truncate">
                            👨‍🏫 {lesson.teacher}
                          </div>
                          <div className="text-slate-500 text-[10px] mt-0.5">
                            🚪 {lesson.room}
                          </div>
                          <div className="text-slate-400 text-[10px] mt-0.5" dir="ltr">
                            ⏰ {lesson.startTime} - {lesson.endTime}
                          </div>
                        </div>
                      ) : (
                        <div className="h-full min-h-[75px] bg-slate-50/30 rounded-lg border-2 border-dashed border-gray-100"></div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="p-3.5 bg-slate-50 border-t border-gray-100">
        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-green-200 border-2 border-green-500"></div>
            <span>حصة جارية الآن</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-blue-50 border-2 border-blue-200"></div>
            <span>حصة مبرمجة</span>
          </div>
        </div>
      </div>
    </div>
  );
}
