import { useState } from 'react';
import { Check, Delete } from 'lucide-react';
import type { MathQuestion } from './mathCurriculum';

interface KidsMathSessionProps {
  questions: MathQuestion[];
  onAnswerRecorded: (isCorrect: boolean) => void;
  onComplete: (correctCount: number) => void;
}

const KEYPAD_DIGITS: ReadonlyArray<string> = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function isAnswerMatching(question: MathQuestion, rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  if (question.answerMode === 'compare') {
    return trimmed === question.expectedAnswer;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || question.numericAnswer === null) return false;
  return Math.abs(parsed - question.numericAnswer) < 0.001;
}

export function KidsMathSession({
  questions,
  onAnswerRecorded,
  onComplete,
}: KidsMathSessionProps) {
  const [index, setIndex] = useState<number>(0);
  const [input, setInput] = useState<string>('');
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong';
    message: string;
  } | null>(null);

  const current = questions[index];
  if (!current) return null;

  const progressPercent = Math.round(((index + (feedback ? 1 : 0)) / questions.length) * 100);

  const appendChar = (char: string) => {
    if (feedback) return;
    if (char === '.' && input.includes('.')) return;
    if (input.length >= 10) return;
    setInput((prev) => (prev === '' && char === '.' ? '0.' : prev + char));
  };

  const handleBackspace = () => {
    if (feedback) return;
    setInput((prev) => prev.slice(0, -1));
  };

  const handleConfirm = (directValue?: string) => {
    if (feedback) return;
    const answerValue = directValue ?? input;
    if (!answerValue.trim()) return;

    const ok = isAnswerMatching(current, answerValue);
    const nextCorrect = correctCount + (ok ? 1 : 0);
    setCorrectCount(nextCorrect);
    onAnswerRecorded(ok);

    setFeedback({
      status: ok ? 'correct' : 'wrong',
      message: ok
        ? `أحسنت! ${current.explanation}`
        : `محاولة طيبة! الإجابة الصحيحة: ${current.expectedAnswer} (${current.explanation})`,
    });
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      onComplete(correctCount);
      return;
    }
    setIndex((i) => i + 1);
    setInput('');
    setFeedback(null);
  };

  return (
    <div className="space-y-4" dir="rtl" data-testid="kids-math-session">
      {/* شريط التقدم 1 من 10 */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between text-xs font-extrabold text-slate-700 dark:text-slate-200">
          <span data-testid="kids-math-progress-label">
            السؤال {index + 1} من {questions.length}
          </span>
          <span>بلا مؤقت — خذ وقتك</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* السؤال الكبير في الوسط */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs text-center space-y-4">
        <p
          data-testid="kids-math-prompt"
          className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-relaxed"
          dir="auto"
        >
          {current.prompt}
        </p>

        {current.answerMode !== 'compare' ? (
          <div
            data-testid="kids-math-answer-display"
            className="mx-auto max-w-xs min-h-[56px] rounded-2xl border-2 border-indigo-200 dark:border-indigo-700 bg-indigo-50/50 dark:bg-slate-900 flex items-center justify-center text-2xl font-black text-indigo-800 dark:text-indigo-200 tracking-wider"
            dir="ltr"
          >
            {input || '؟'}
          </div>
        ) : null}

        {feedback ? (
          <div
            role="status"
            data-testid="kids-math-feedback"
            className={`rounded-2xl p-3 text-sm font-bold border ${
              feedback.status === 'correct'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            {feedback.message}
          </div>
        ) : null}
      </div>

      {/* لوحة الإجابة */}
      {feedback ? (
        <button
          type="button"
          onClick={handleNext}
          data-testid="kids-math-next-btn"
          className="w-full min-h-[52px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black shadow-xs"
        >
          {index + 1 >= questions.length ? 'عرض النتيجة' : 'السؤال التالي'}
        </button>
      ) : current.answerMode === 'compare' ? (
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          {(['<', '=', '>'] as const).map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => handleConfirm(sym)}
              data-testid={`kids-math-cmp-${sym}`}
              className="min-h-[60px] rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-2xl font-black text-slate-900 dark:text-white shadow-xs"
            >
              {sym}
            </button>
          ))}
        </div>
      ) : (
        <div className="max-w-sm mx-auto space-y-2.5" dir="ltr">
          <div className="grid grid-cols-3 gap-2">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendChar(digit)}
                data-testid={`kids-math-key-${digit}`}
                className="min-h-[54px] rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-xl font-black text-slate-900 dark:text-white shadow-xs"
              >
                {digit}
              </button>
            ))}

            {current.answerMode === 'decimal' ? (
              <button
                type="button"
                onClick={() => appendChar('.')}
                data-testid="kids-math-key-dot"
                className="min-h-[54px] rounded-2xl bg-slate-100 dark:bg-slate-700 text-xl font-black text-slate-900 dark:text-white"
              >
                .
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={() => appendChar('0')}
              data-testid="kids-math-key-0"
              className="min-h-[54px] rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-xl font-black text-slate-900 dark:text-white shadow-xs"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="مسح رقم"
              data-testid="kids-math-key-back"
              className="min-h-[54px] rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-center"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleConfirm()}
            disabled={!input.trim()}
            data-testid="kids-math-confirm-btn"
            className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-xs"
            dir="rtl"
          >
            <Check className="w-5 h-5" />
            تأكيد
          </button>
        </div>
      )}
    </div>
  );
}
