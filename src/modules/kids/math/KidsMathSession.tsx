import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Delete, Sparkles, Volume2 } from 'lucide-react';
import {
  createQuizAudioController,
  QUIZ_PRAISE,
  QUIZ_SFX,
  UNIVERSAL_TIMER_SECONDS,
  type AudioQuestionPhase,
  type QuizAudioController,
} from '../../../features/holiday-book/utils/quizAudio';
import type { MathQuestion } from './mathCurriculum';

interface KidsMathSessionProps {
  questions: MathQuestion[];
  onAnswerRecorded: (isCorrect: boolean) => void;
  onComplete: (correctCount: number) => void;
}

const KEYPAD_DIGITS: ReadonlyArray<string> = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const CONFETTI_PIECES = ['🎉', '⭐', '🌟', '✨', '🎈', '🎊', '🏆', '💫'];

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
  const [audioPhase, setAudioPhase] = useState<AudioQuestionPhase>('reading');
  const [timeLeft, setTimeLeft] = useState<number>(UNIVERSAL_TIMER_SECONDS);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong';
    message: string;
  } | null>(null);

  const audioRef = useRef<QuizAudioController | null>(null);
  if (!audioRef.current) {
    audioRef.current = createQuizAudioController();
  }

  const intervalRef = useRef<number | null>(null);
  const remainingRef = useRef<number>(UNIVERSAL_TIMER_SECONDS);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // إطلاق التنبيه الصوتي (10 ثوانٍ / 5 ثوانٍ) فقط بعد رسم الرقم المطابق فعلياً في DOM الشاشة
  useEffect(() => {
    if (audioPhase === 'answering' && !feedback && (timeLeft === 10 || timeLeft === 5)) {
      audioRef.current?.notifyTimerSecond(timeLeft);
    }
  }, [audioPhase, timeLeft, feedback]);

  // إيقاف فوري لكل الأصوات والمؤقت عند مغادرة الصفحة (cleanup on unmount)
  useEffect(() => {
    return () => {
      clearTimer();
      audioRef.current?.stopAll();
    };
  }, [clearTimer]);

  const current = questions[index];

  // المرحلة 1 -> المرحلة 2 (التسلسل الإلزامي: قراءة السؤال والمؤقت 25s مجمّد -> onended -> إشارة بدء -> مؤقت 25s + تكتكة)
  useEffect(() => {
    if (!current || feedback) {
      clearTimer();
      return undefined;
    }

    clearTimer();
    setAudioPhase('reading');
    setTimeLeft(UNIVERSAL_TIMER_SECONDS);
    setShowConfetti(false);

    let cancelled = false;

    audioRef.current?.startAudioFirstQuestion({
      questionUrls: [QUIZ_SFX.mathInstruction],
      onReadingStart: () => {
        if (cancelled) return;
        setAudioPhase('reading');
        remainingRef.current = UNIVERSAL_TIMER_SECONDS;
        setTimeLeft(UNIVERSAL_TIMER_SECONDS);
      },
      onTimerStart: () => {
        if (cancelled) return;
        setAudioPhase('answering');
        remainingRef.current = UNIVERSAL_TIMER_SECONDS;
        setTimeLeft(UNIVERSAL_TIMER_SECONDS);
        clearTimer();
        intervalRef.current = window.setInterval(() => {
          const next = remainingRef.current - 1;
          remainingRef.current = next;
          setTimeLeft(next);
          if (next <= 0) {
            clearTimer();
            setAudioPhase('revealed');
            onAnswerRecorded(false);
            audioRef.current?.playAnswerEvaluation({
              isCorrect: false,
              resultVoiceUrl: QUIZ_SFX.mathResultReveal,
            });
            setFeedback({
              status: 'wrong',
              message: `انتهى الوقت! أعد المحاولة يا بطل — النتيجة هي ${current.expectedAnswer} (${current.explanation})`,
            });
            return;
          }
        }, 1000);
      },
    });

    return () => {
      cancelled = true;
      clearTimer();
      audioRef.current?.stopAll();
    };
  }, [index, current, clearTimer]);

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

    // المرحلة 3: إيقاف السؤال والتكتكة فوراً + قراءة النتيجة + تشجيع/أعد المحاولة
    clearTimer();
    setAudioPhase('revealed');

    const ok = isAnswerMatching(current, answerValue);
    const nextCorrect = correctCount + (ok ? 1 : 0);
    setCorrectCount(nextCorrect);
    onAnswerRecorded(ok);

    setShowConfetti(ok);
    audioRef.current?.playAnswerEvaluation({
      isCorrect: ok,
      resultVoiceUrl: QUIZ_SFX.mathResultReveal,
    });

    setFeedback({
      status: ok ? 'correct' : 'wrong',
      message: ok
        ? `أحسنت يا بطل! النتيجة هي ${current.expectedAnswer} (${current.explanation})`
        : `أعد المحاولة يا بطل! النتيجة هي ${current.expectedAnswer} (${current.explanation})`,
    });
  };

  const handleNext = () => {
    clearTimer();
    audioRef.current?.stopAll();
    if (index + 1 >= questions.length) {
      if (correctCount * 2 >= questions.length) {
        audioRef.current?.playClip(QUIZ_PRAISE.superheroes);
      }
      onComplete(correctCount);
      return;
    }
    setIndex((i) => i + 1);
    setInput('');
    setFeedback(null);
    setShowConfetti(false);
  };

  const timerRadius = 22;
  const timerCircumference = 2 * Math.PI * timerRadius;
  const timerDashOffset = timerCircumference * (1 - timeLeft / UNIVERSAL_TIMER_SECONDS);

  return (
    <div className="space-y-4" dir="rtl" data-testid="kids-math-session">
      {/* شريط التقدم والمؤقت الدائري 25 ثانية */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
          <div className="space-y-1">
            <span data-testid="kids-math-progress-label" dir="ltr" className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200">
              {index + 1} / {questions.length}
            </span>
            <div data-testid="kids-math-score-ratio" dir="ltr" className="text-[11px] text-emerald-700 dark:text-emerald-300">
              النتيجة: {correctCount} / {questions.length}
            </div>
          </div>

          {audioPhase === 'reading' ? (
            <span
              data-testid="audio-phase-listening"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200 text-xs font-black animate-pulse"
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>استمع إلى السؤال</span>
            </span>
          ) : audioPhase === 'answering' ? (
            <span
              data-testid="audio-phase-answering"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 text-xs font-black"
            >
              <span>ابدأ التفكير!</span>
            </span>
          ) : null}

          {/* المؤقت الدائري 25 ثانية (مجمّد أثناء القراءة) */}
          <div
            data-testid="math-timer-25s"
            data-phase={audioPhase}
            className="relative w-14 h-14 flex items-center justify-center shrink-0"
            aria-label={`الوقت المتبقي ${timeLeft} ثانية`}
          >
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r={timerRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                className="text-slate-200 dark:text-slate-700"
              />
              <circle
                cx="28"
                cy="28"
                r={timerRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={timerCircumference}
                strokeDashoffset={timerDashOffset}
                className={
                  audioPhase === 'reading'
                    ? 'text-violet-400'
                    : timeLeft <= 5 && !feedback
                      ? 'text-rose-500 transition-all duration-500'
                      : 'text-indigo-600 transition-all duration-500'
                }
              />
            </svg>
            <span
              dir="ltr"
              data-testid="math-timer-value"
              className={`absolute text-sm font-black ${
                timeLeft <= 5 && audioPhase === 'answering'
                  ? 'text-rose-600 animate-pulse'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {timeLeft}
            </span>
          </div>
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
        {showConfetti ? (
          <div
            data-testid="math-confetti"
            aria-hidden="true"
            className="pointer-events-none flex items-center justify-around text-2xl animate-bounce"
          >
            {CONFETTI_PIECES.map((piece, idx) => (
              <span key={idx}>{piece}</span>
            ))}
          </div>
        ) : null}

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
            className={`rounded-2xl p-3 text-sm font-bold border flex items-center justify-center gap-1.5 ${
              feedback.status === 'correct'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            {feedback.status === 'correct' ? <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" /> : null}
            <span>{feedback.message}</span>
          </div>
        ) : null}
      </div>

      {/* لوحة الإجابة */}
      {feedback ? (
        <button
          type="button"
          onClick={handleNext}
          data-testid="kids-math-next-btn"
          className="w-full min-h-[52px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black shadow-xs cursor-pointer"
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
              className="min-h-[60px] rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-2xl font-black text-slate-900 dark:text-white shadow-xs cursor-pointer"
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
                className="min-h-[54px] rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-xl font-black text-slate-900 dark:text-white shadow-xs cursor-pointer"
              >
                {digit}
              </button>
            ))}

            {current.answerMode === 'decimal' ? (
              <button
                type="button"
                onClick={() => appendChar('.')}
                data-testid="kids-math-key-dot"
                className="min-h-[54px] rounded-2xl bg-slate-100 dark:bg-slate-700 text-xl font-black text-slate-900 dark:text-white cursor-pointer"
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
              className="min-h-[54px] rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-xl font-black text-slate-900 dark:text-white shadow-xs cursor-pointer"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="مسح رقم"
              data-testid="kids-math-key-back"
              className="min-h-[54px] rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleConfirm()}
            disabled={!input.trim()}
            data-testid="kids-math-confirm-btn"
            className="w-full min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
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
