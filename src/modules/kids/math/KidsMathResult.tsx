import { CheckCircle2, RefreshCw } from 'lucide-react';
import type { MathDifficulty, TunisianYear } from './mathCurriculum';
import { TUNISIAN_MATH_CURRICULUM } from './mathCurriculum';

interface KidsMathResultProps {
  correctCount: number;
  totalQuestions: number;
  year: TunisianYear;
  difficulty: MathDifficulty;
  onStartAnother: () => void;
  onBackToSetup: () => void;
}

function getEncouragementMessage(correctCount: number, total: number): string {
  const ratio = total > 0 ? correctCount / total : 0;
  if (ratio >= 0.9) return 'عمل رائع جداً! ذهنك حاضر وسريع ما شاء الله.';
  if (ratio >= 0.7) return 'أحسنت! تقدم جميل ومثابرة ممتازة.';
  if (ratio >= 0.5) return 'مجهود طيّب! كل تمرين يجعلك أقوى في الحساب الذهني.';
  return 'بداية جميلة! التدريب الهادئ المستمر يصنع الفارق.';
}

export function KidsMathResult({
  correctCount,
  totalQuestions,
  year,
  difficulty,
  onStartAnother,
  onBackToSetup,
}: KidsMathResultProps) {
  const spec = TUNISIAN_MATH_CURRICULUM[year];
  const message = getEncouragementMessage(correctCount, totalQuestions);

  return (
    <div
      data-testid="kids-math-result"
      className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs text-center space-y-5"
      dir="rtl"
    >
      <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />

      <div className="space-y-1.5">
        <p
          dir="ltr"
          data-testid="kids-math-final-ratio"
          className="text-3xl font-black text-indigo-700 dark:text-indigo-300"
        >
          {correctCount} / {totalQuestions}
        </p>
        <h3 className="text-xl font-black text-slate-900 dark:text-white">
          أجبت بشكل صحيح عن {correctCount} من {totalQuestions}
        </h3>
        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{message}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {spec.label} · الدرجة الحالية: {difficulty} من 3
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
        <button
          type="button"
          onClick={onStartAnother}
          data-testid="kids-math-another-btn"
          className="min-h-[48px] px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          جلسة أخرى
        </button>
        <button
          type="button"
          onClick={onBackToSetup}
          className="min-h-[48px] px-5 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-bold"
        >
          تغيير السنة
        </button>
      </div>
    </div>
  );
}
