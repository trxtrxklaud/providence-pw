import { Navigate, useParams } from 'react-router-dom';
import { KIDS_ENABLED } from '../config';
import { GAMES_BY_LEVEL, gradeFromLevel } from '../content';
import { useChildLevel } from '../useChildLevel';
import { KidsQuiz } from '../components/KidsQuiz';
import { AlertCircle, Gamepad2, RefreshCw } from 'lucide-react';

export default function KidsGamesPage() {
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
        <p className="text-xs text-slate-500 dark:text-slate-400">المستوى غير محدد — الألعاب ستكون متاحة بعد تحديد السنة الدراسية</p>
      </div>
    );
  }

  const games = GAMES_BY_LEVEL[grade] ?? [];

  return (
    <div className="space-y-5" dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">ألعاب {child.name}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">ألعاب معرفية حسب مستوى سنة {grade} — اختر لعبة للبدء</p>
      </div>

      {games.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد ألعاب متاحة حالياً لهذا المستوى</p>
        </div>
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <section
              key={game.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{game.title}</h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{game.skill}</span>
                </div>
              </div>

              <KidsQuiz questions={game.questions} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
