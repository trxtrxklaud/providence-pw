import { Navigate, useParams } from 'react-router-dom';
import { KIDS_ENABLED } from '../config';
import { STORIES_BY_LEVEL, gradeFromLevel } from '../content';
import { useChildLevel } from '../useChildLevel';
import { KidsQuiz } from '../components/KidsQuiz';
import { AlertCircle, BookOpen, HelpCircle, RefreshCw } from 'lucide-react';

export default function KidsStoriesPage() {
  const { childId } = useParams();
  const { loading, error, child } = useChildLevel(childId);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">{error}</h3>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
        >
          <RefreshCw className="w-4 h-4" />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const grade = child ? gradeFromLevel(child.level) : null;

  if (!child) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-500 dark:text-slate-400">تعذر العثور على بيانات الطفل</p>
      </div>
    );
  }

  if (!grade) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-500 dark:text-slate-400">المستوى غير محدد — القصص ستكون متاحة بعد تحديد السنة الدراسية</p>
      </div>
    );
  }

  const stories = STORIES_BY_LEVEL[grade] ?? [];

  return (
    <div className="space-y-5" dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">قصص {child.name}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">قصص قصيرة مع أسئلة فهم حسب مستوى سنة {grade}</p>
      </div>

      {stories.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد قصص متاحة حالياً لهذا المستوى</p>
        </div>
      ) : (
        <div className="space-y-4">
          {stories.map((story) => (
            <section
              key={story.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{story.title}</h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{story.theme}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700 p-4">
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-7 whitespace-pre-line">{story.text}</p>
              </div>

              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-indigo-500" />
                <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">أسئلة فهم القصة</h4>
              </div>

              <KidsQuiz questions={story.questions} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
