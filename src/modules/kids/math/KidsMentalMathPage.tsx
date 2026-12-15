import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Calculator, Play } from 'lucide-react';
import { useVerifiedKidsChild } from '../art/useVerifiedKidsChild';
import { KIDS_ENABLED } from '../config';
import { KidsMathResult } from './KidsMathResult';
import { KidsMathSession } from './KidsMathSession';
import {
  applyAnswerAdaptation,
  createDefaultProgress,
  getMathProgress,
  saveMathProgress,
  type KidsMathProgress,
} from './kidsMathProgress';
import {
  TUNISIAN_MATH_CURRICULUM,
  TUNISIAN_YEARS_LIST,
  detectTunisianYearFromLabel,
  type MathQuestion,
  type TunisianYear,
} from './mathCurriculum';
import { generateSession } from './mathGenerator';

export default function KidsMentalMathPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const { loading, authorized, error, child, parentId, childIdNum, basePath, backToListPath } = useVerifiedKidsChild(childId);

  const [progress, setProgress] = useState<KidsMathProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(true);
  const [mode, setMode] = useState<'setup' | 'session' | 'result'>('setup');
  const [sessionQuestions, setSessionQuestions] = useState<MathQuestion[]>([]);
  const [lastCorrectCount, setLastCorrectCount] = useState<number>(0);

  useEffect(() => {
    if (!authorized || !childIdNum || !parentId) return;
    let cancelled = false;
    setProgressLoading(true);
    const defaultYear = detectTunisianYearFromLabel(child?.level);

    getMathProgress(childIdNum, parentId, defaultYear)
      .then((loaded) => {
        if (!cancelled) setProgress(loaded);
      })
      .catch(() => {
        if (!cancelled) setProgress(createDefaultProgress(childIdNum, parentId, defaultYear));
      })
      .finally(() => {
        if (!cancelled) setProgressLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authorized, child?.level, childIdNum, parentId]);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (loading || (authorized && progressLoading)) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]" dir="rtl">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!authorized || !parentId || !childIdNum || !progress) {
    return (
      <div
        className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs space-y-4"
        dir="rtl"
      >
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
          {error ?? 'لا يمكنك الوصول إلى الحساب الذهني لهذا الطفل'}
        </h2>
        <button
          type="button"
          onClick={() => navigate(backToListPath)}
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى قسم الأطفال
        </button>
      </div>
    );
  }

  const currentSpec = TUNISIAN_MATH_CURRICULUM[progress.year];

  const handleSelectYear = async (year: TunisianYear) => {
    const updated: KidsMathProgress = {
      ...progress,
      year,
      correctStreak: 0,
      wrongStreak: 0,
      lastPlayedAt: new Date().toISOString(),
    };
    setProgress(updated);
    await saveMathProgress(updated).catch(() => {});
  };

  const handleStartSession = () => {
    const generated = generateSession(progress.year, progress.difficulty, 10);
    setSessionQuestions(generated);
    setLastCorrectCount(0);
    setMode('session');
  };

  const handleAnswerRecorded = (isCorrect: boolean) => {
    setProgress((prev) => {
      if (!prev) return prev;
      const next = applyAnswerAdaptation(prev, isCorrect);
      void saveMathProgress(next).catch(() => {});
      return next;
    });
  };

  const handleCompleteSession = (correctCount: number) => {
    setLastCorrectCount(correctCount);
    setMode('result');
  };

  return (
    <div
      className="space-y-4 pb-24"
      dir="rtl"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            الحساب الذهني {child?.name ? `— ${child.name}` : ''}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            حسب المنهج التونسي · محفوظ على هذا الجهاز فقط
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`${basePath}/${childIdNum}/materials`)}
          className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <ArrowRight className="w-4 h-4" />
          رجوع
        </button>
      </div>

      {mode === 'setup' ? (
        <div className="space-y-4">
          {/* اختيار السنة الدراسية (قرار الولي) */}
          <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                اختر السنة الدراسية
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TUNISIAN_YEARS_LIST.map((yr) => {
                const selected = progress.year === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => void handleSelectYear(yr)}
                    aria-pressed={selected}
                    data-testid={`kids-math-year-${yr}`}
                    className={`min-h-[48px] px-3 rounded-2xl text-xs font-extrabold border transition-colors ${
                      selected
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {TUNISIAN_MATH_CURRICULUM[yr].label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
              {currentSpec.summary}
            </p>
          </section>

          {/* عرض الدرجة 1/2/3 وبدء الجلسة */}
          <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">درجة الصعوبة الحالية</p>
                <p
                  data-testid="kids-math-difficulty-badge"
                  className="text-sm font-black text-indigo-700 dark:text-indigo-300"
                >
                  {currentSpec.difficultyLabels[progress.difficulty]}
                </p>
              </div>
              <div className="flex items-center gap-1.5" aria-label={`الدرجة ${progress.difficulty} من 3`}>
                {([1, 2, 3] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={`min-w-[36px] min-h-[36px] rounded-xl inline-flex items-center justify-center text-xs font-black ${
                      progress.difficulty === lvl
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {lvl}
                  </span>
                ))}
              </div>
            </div>

            {progress.totalAttempts > 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                إجمالي التمارين المنجزة على هذا الجهاز: {progress.totalAttempts} (صحيحة: {progress.totalCorrect})
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleStartSession}
              data-testid="kids-math-start-btn"
              className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-xs"
            >
              <Play className="w-5 h-5" />
              ابدأ 10 أسئلة
            </button>
          </section>
        </div>
      ) : mode === 'session' ? (
        <KidsMathSession
          questions={sessionQuestions}
          onAnswerRecorded={handleAnswerRecorded}
          onComplete={handleCompleteSession}
        />
      ) : (
        <KidsMathResult
          correctCount={lastCorrectCount}
          totalQuestions={sessionQuestions.length}
          year={progress.year}
          difficulty={progress.difficulty}
          onStartAnother={handleStartSession}
          onBackToSetup={() => setMode('setup')}
        />
      )}
    </div>
  );
}
