import { useState } from 'react';
import type { KidsGameQuestion, KidsStoryQuestion } from '../types';
import { Check, RotateCcw, X } from 'lucide-react';

type QuizQuestion = KidsGameQuestion | KidsStoryQuestion;

interface KidsQuizProps {
  questions: QuizQuestion[];
}

export function KidsQuiz({ questions }: KidsQuizProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const total = questions.length;

  const reset = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  if (total === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد أسئلة متاحة حالياً</p>
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((score / total) * 100);
    const message = pct >= 80 ? 'ممتاز! نتيجة رائعة 🎉' : pct >= 50 ? 'جيد! يمكنك التحسن أكثر 👍' : 'لا بأس، حاول مرة أخرى وستتحسن 💪';
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-2xl">
          {pct >= 80 ? '🏆' : pct >= 50 ? '⭐' : '📖'}
        </div>
        <div>
          <h4 className="text-base font-black text-slate-900 dark:text-white">نتيجتك: {score} من {total}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{message}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const question = questions[index];
  if (!question) {
    return null;
  }

  const isCorrect = selected !== null && selected === question.correctIndex;

  const choose = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    if (i === question.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const next = () => {
    if (index + 1 < total) {
      setIndex((v) => v + 1);
      setSelected(null);
    } else {
      setFinished(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
        <span>السؤال {index + 1} من {total}</span>
        <span>النتيجة: {score}</span>
      </div>

      <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-6">{question.prompt}</p>

      <div className="grid gap-2">
        {question.options.map((opt, i) => {
          const isSelected = selected === i;
          const isRight = i === question.correctIndex;
          let cls = 'border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500';
          if (selected !== null) {
            if (isRight) {
              cls = 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300';
            } else if (isSelected) {
              cls = 'border-red-400 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-300';
            } else {
              cls = 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-60';
            }
          }
          return (
            <button
              key={`opt-${i}`}
              type="button"
              onClick={() => choose(i)}
              disabled={selected !== null}
              className={`flex items-center justify-between gap-3 text-right text-xs font-bold rounded-xl border px-4 py-3 transition-colors ${cls} ${selected !== null ? 'cursor-default' : ''}`}
            >
              <span>{opt}</span>
              {selected !== null && isRight ? (
                <Check className="w-4 h-4 shrink-0 text-emerald-500" />
              ) : selected !== null && isSelected ? (
                <X className="w-4 h-4 shrink-0 text-red-500" />
              ) : null}
            </button>
          );
        })}
      </div>

      {selected !== null ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs leading-5 space-y-1 ${
            isCorrect
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
              : 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
          }`}
        >
          <p className={`font-black ${isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>
            {isCorrect ? 'إجابة صحيحة! أحسنت 🎉' : 'إجابة غير صحيحة'}
          </p>
          <p className="text-slate-700 dark:text-slate-300">{question.explanation}</p>
          <button
            type="button"
            onClick={next}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors"
          >
            {index + 1 < total ? 'السؤال التالي' : 'عرض النتيجة'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
