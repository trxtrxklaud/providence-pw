import EmptyState from './EmptyState';

export interface Exam {
  id: number;
  subject: string;
  type: 'فرض' | 'امتحان' | 'اختبار';
  date: string; // YYYY-MM-DD (تاريخ محلي)
  time: string; // "08:30"
  duration: number; // دقائق
  room: string;
  teacher: string;
}

interface Props {
  exams?: Exam[];
}

/** تاريخ اليوم المحلي بصيغة YYYY-MM-DD (لا UTC حتى لا ينزاح يوم تونس). */
const localToday = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export default function ExamSchedule({ exams = [] }: Props) {
  if (!exams || exams.length === 0) {
    return (
      <EmptyState
        icon="📝"
        title="لا توجد امتحانات مبرمجة"
        message="لا توجد روزنامة امتحانات أو فروض مراقبة مسجلة حالياً."
      />
    );
  }

  const today = localToday();
  const sorted = [...exams].sort((a, b) => a.date.localeCompare(b.date));
  const todayExams = sorted.filter((e) => e.date === today);
  const upcomingExams = sorted.filter((e) => e.date >= today);
  const pastCount = sorted.length - upcomingExams.length;

  const formatDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return new Date(y, m - 1, d).toLocaleDateString('ar-TN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'فرض':
        return 'bg-blue-500';
      case 'امتحان':
        return 'bg-red-500';
      case 'اختبار':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden" dir="rtl">
      {/* Header */}
      <div className="p-4 bg-black text-white border border-black rounded-[20px]">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <span>📅</span>
          جدول الفروض والامتحانات
        </h2>
      </div>

      {/* Today's alert */}
      {todayExams.length > 0 && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
            <span>🔔</span>
            <span>امتحانات اليوم: {todayExams.length}</span>
          </div>
          <div className="mt-2 space-y-1">
            {todayExams.map((exam) => (
              <div key={exam.id} className="text-sm text-red-700">
                <span className="font-bold">{exam.subject}</span>
                {' '}—{' '}
                <span dir="ltr">{exam.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exams List */}
      <div className="divide-y divide-gray-100">
        {upcomingExams.length === 0 ? (
          <div className="p-8 text-center text-gray-500">جميع الامتحانات انتهت ✅</div>
        ) : (
          upcomingExams.map((exam) => {
            const isToday = exam.date === today;
            return (
              <div
                key={exam.id}
                className={`p-4 hover:bg-gray-50/80 transition-all ${
                  isToday ? 'bg-green-50/80 border-r-4 border-green-500' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white shadow-2xs ${getTypeColor(
                        exam.type,
                      )}`}
                    >
                      {exam.type}
                    </div>
                    {isToday && (
                      <div className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-500 text-white animate-pulse">
                        اليوم
                      </div>
                    )}
                  </div>
                  <div className="text-xl">📚</div>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-2">{exam.subject}</h3>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span>📅</span>
                    <span>{formatDate(exam.date)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>⏰</span>
                    <span>
                      الساعة <span dir="ltr">{exam.time}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>⏱️</span>
                    <span>المدة: {exam.duration} دقيقة</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>🚪</span>
                    <span>القاعة: {exam.room}</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-gray-100 text-xs text-slate-500">
                  👨‍🏫 الأستاذ(ة): {exam.teacher}
                </div>
              </div>
            );
          })
        )}
      </div>

      {pastCount > 0 && (
        <div className="p-3 bg-slate-50 border-t border-gray-100 text-center text-xs text-slate-400">
          {pastCount} امتحان سابق غير معروض
        </div>
      )}
    </div>
  );
}
