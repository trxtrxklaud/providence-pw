import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Lock,
  RotateCcw,
  Sparkles,
  Square,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  HOLIDAY_ACTIVITIES,
  HOLIDAY_LESSONS,
  HOLIDAY_MAZE,
  HOLIDAY_SORT_SCENES,
  HOLIDAY_WORDS,
  type HolidayActivity,
  type HolidayLesson,
  type HolidayVisual,
} from '../data/activities';
import { useArabicSpeech } from '../hooks/useArabicSpeech';
import { useFirstYearGuard } from '../hooks/useFirstYearGuard';
import {
  formatLatinNumber,
  formatLatinRatio,
  formatLatinTime,
} from '../utils/latinDigits';

type BookView = 'toc' | 'quiz' | 'result' | 'maze' | 'words' | 'sort';

function normalizeArabicInput(value: string): string {
  return value
    .trim()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'ء')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ');
}

function VisualBlock({ visual }: { visual?: HolidayVisual }) {
  if (!visual) return null;

  if (visual.kind === 'items') {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 py-4 px-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40">
        {visual.items.map((item, idx) => (
          <span key={idx} className="text-4xl sm:text-5xl select-none leading-none">
            {item}
          </span>
        ))}
      </div>
    );
  }

  if (visual.kind === 'coins') {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 py-4">
        {visual.coins.map((c, idx) => (
          <div
            key={idx}
            dir="ltr"
            className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black border-4 shadow-sm ${
              c.silver
                ? 'bg-slate-200 text-slate-800 border-slate-400'
                : 'bg-amber-300 text-amber-950 border-amber-500'
            }`}
          >
            {c.value}
          </div>
        ))}
      </div>
    );
  }

  if (visual.kind === 'amount') {
    return (
      <div className="flex justify-center py-3">
        <span className="px-5 py-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 text-2xl font-black text-indigo-700 dark:text-indigo-200">
          {visual.text}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
      <span className="text-4xl">{visual.emoji}</span>
      {visual.label && (
        <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
          {visual.label}
        </span>
      )}
    </div>
  );
}

interface TtsControlProps {
  supported: boolean;
  speaking: boolean;
  onListen: () => void;
  onStop: () => void;
}

function TtsControl({ supported, speaking, onListen, onStop }: TtsControlProps) {
  if (!supported) {
    return (
      <p
        data-testid="holiday-tts-unsupported"
        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center"
      >
        الصوت غير متاح على هذا الجهاز
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <button
        type="button"
        data-testid="holiday-tts-btn"
        aria-label={speaking ? 'إيقاف القراءة الصوتية' : 'استمع إلى نص النشاط والخيارات'}
        onClick={speaking ? onStop : onListen}
        className={`min-h-[48px] px-4 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-xs ${
          speaking
            ? 'bg-rose-600 hover:bg-rose-700 text-white'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
        }`}
      >
        {speaking ? (
          <>
            <Square className="w-4 h-4 fill-current shrink-0" />
            <span>إيقاف</span>
          </>
        ) : (
          <>
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>استمع</span>
          </>
        )}
      </button>
    </div>
  );
}

export default function HolidayBookPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const guard = useFirstYearGuard(childId);
  const tts = useArabicSpeech();

  const [view, setView] = useState<BookView>('toc');
  const [stars, setStars] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Quiz state
  const [selectedLesson, setSelectedLesson] = useState<HolidayLesson | null>(null);
  const [questions, setQuestions] = useState<HolidayActivity[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [locked, setLocked] = useState(false);

  // Add-activity state
  const [addCount, setAddCount] = useState(0);
  // Multi-select state
  const [multiPicked, setMultiPicked] = useState<number[]>([]);

  // Maze state
  const [mazePos, setMazePos] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  const [mazeSteps, setMazeSteps] = useState(0);
  const [mazeWon, setMazeWon] = useState(false);

  // Words state
  const [wordIdx, setWordIdx] = useState(0);
  const [wordInput, setWordInput] = useState('');
  const [wordFeedback, setWordFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Sort scenes state
  const [sortDone, setSortDone] = useState<Record<number, boolean>>({});

  const timerRef = useRef<number | null>(null);

  // Stop speech automatically on activity/view change or navigation
  useEffect(() => {
    tts.stop();
  }, [view, qIndex, wordIdx, selectedLesson, tts.stop]);

  useEffect(() => {
    if (view !== 'quiz') {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return undefined;
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [view]);

  const currentQuestion = questions[qIndex] ?? null;

  const initQuestionControls = useCallback((activity: HolidayActivity | null) => {
    setFeedback(null);
    setLocked(false);
    setMultiPicked([]);
    if (activity && activity.type === 'add') {
      setAddCount(activity.initial);
    } else {
      setAddCount(0);
    }
  }, []);

  const startLesson = useCallback(
    (lesson: HolidayLesson) => {
      tts.stop();
      if (lesson.id === 'puzzles') {
        setSelectedLesson(lesson);
        setMazePos({ x: 1, y: 1 });
        setMazeSteps(0);
        setMazeWon(false);
        setView('maze');
        return;
      }
      if (lesson.id === 'art') {
        if (guard.childIdNum) {
          navigate(`${guard.basePath}/${guard.childIdNum}/draw`);
        }
        return;
      }

      const lessonQs = HOLIDAY_ACTIVITIES.filter((a) => a.lessonKey === lesson.id);
      const list = lessonQs.length > 0 ? lessonQs : HOLIDAY_ACTIVITIES.slice(0, 6);
      setSelectedLesson(lesson);
      setQuestions(list);
      setQIndex(0);
      setScore(0);
      setElapsedSeconds(0);
      initQuestionControls(list[0] ?? null);
      setView('quiz');
    },
    [guard.basePath, guard.childIdNum, initQuestionControls, navigate, tts],
  );

  const handleCorrectAnswer = useCallback(
    (explainText: string) => {
      if (locked) return;
      setLocked(true);
      setStars((prev) => prev + 1);
      setScore((prev) => Math.min(questions.length, prev + 1));
      setFeedback({
        ok: true,
        text: explainText ? `أحسنت! ${explainText}` : 'أحسنت! إجابة صحيحة.',
      });
    },
    [locked, questions.length],
  );

  const handleWrongAnswer = useCallback(() => {
    if (locked) return;
    setFeedback({ ok: false, text: 'حاول مرة أخرى!' });
  }, [locked]);

  const handleNextQuestion = () => {
    tts.stop();
    const nextIdx = qIndex + 1;
    if (nextIdx >= questions.length) {
      setView('result');
      return;
    }
    setQIndex(nextIdx);
    initQuestionControls(questions[nextIdx] ?? null);
  };

  const handleSpeakCurrentQuestion = () => {
    if (!currentQuestion) return;
    if (currentQuestion.type === 'choice' || currentQuestion.type === 'multi') {
      tts.speakAll(currentQuestion.question, currentQuestion.choices);
    } else if (currentQuestion.type === 'groups') {
      const groupLabels = currentQuestion.groups.map(
        (g, idx) => `المجموعة ${formatLatinNumber(idx + 1)} فيها ${formatLatinNumber(g.count)} عناصر`,
      );
      tts.speakAll(currentQuestion.question, groupLabels);
    } else {
      tts.speakAll(currentQuestion.question);
    }
  };

  const moveMaze = (dir: 'up' | 'down' | 'left' | 'right') => {
    if (mazeWon) return;
    const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
    const dy = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
    const nx = mazePos.x + dx;
    const ny = mazePos.y + dy;
    const row = HOLIDAY_MAZE[ny];
    if (!row || row[nx] === '#') {
      return;
    }
    setMazePos({ x: nx, y: ny });
    setMazeSteps((s) => s + 1);
    if (nx === 9 && ny === 7) {
      setMazeWon(true);
      setStars((s) => s + 2);
    }
  };

  const lessonCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of HOLIDAY_ACTIVITIES) {
      map[a.lessonKey] = (map[a.lessonKey] || 0) + 1;
    }
    return map;
  }, []);

  if (guard.loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-slate-500" dir="rtl">
        جارٍ التحقق من صلاحية الوصول إلى كراس العطلة...
      </div>
    );
  }

  if (guard.status === 'forbidden') {
    return (
      <div
        dir="rtl"
        data-testid="first-year-forbidden-403"
        className="max-w-lg mx-auto my-8 bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/50 p-6 text-center space-y-4 shadow-sm"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold text-rose-500" dir="ltr">
            HTTP {formatLatinNumber(guard.httpStatus)}
          </p>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            الوصول غير متاح
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {guard.message || 'هذا المحتوى مخصص لتلاميذ السنة الأولى فقط.'}
          </p>
        </div>
        <Link
          to={guard.backToListPath}
          className="min-h-[48px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </Link>
      </div>
    );
  }

  const safeTotal = Math.max(1, questions.length);
  const safeScore = Math.max(0, Math.min(safeTotal, score));

  return (
    <div dir="rtl" className="space-y-5 pb-6" data-testid="holiday-book-page">
      {/* Header Bar */}
      <div className="bg-gradient-to-l from-indigo-600 to-[#c42e75] text-white rounded-3xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                tts.stop();
                if (view === 'toc') {
                  navigate(`${guard.basePath}/${guard.childIdNum}/materials`);
                } else {
                  setView('toc');
                }
              }}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer shrink-0"
              aria-label="رجوع"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black truncate flex items-center gap-1.5">
                <BookOpen className="w-5 h-5 shrink-0" />
                <span>كراس العطلة — السنة الأولى</span>
              </h1>
              <p className="text-[11px] text-white/90 truncate">
                {guard.child?.name || 'تلميذ السنة الأولى'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-extrabold inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <span dir="ltr">{formatLatinNumber(stars)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* TOC VIEW */}
      {view === 'toc' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                فهرس كراس العطلة ({formatLatinNumber(HOLIDAY_LESSONS.length)} دروس)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                اختر درساً للبدء بالتمارين التفاعلية
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  tts.stop();
                  setWordIdx(0);
                  setWordInput('');
                  setWordFeedback(null);
                  setView('words');
                }}
                className="min-h-[48px] px-3.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800 text-xs font-bold cursor-pointer"
              >
                ✏️ إكمال الكلمات ({formatLatinNumber(HOLIDAY_WORDS.length)})
              </button>
              <button
                type="button"
                onClick={() => {
                  tts.stop();
                  setSortDone({});
                  setView('sort');
                }}
                className="min-h-[48px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs font-bold cursor-pointer"
              >
                😊 تصنيف السلوك ({formatLatinNumber(HOLIDAY_SORT_SCENES.length)})
              </button>
              <Link
                to={`${guard.basePath}/${guard.childIdNum}/first-year-games`}
                onClick={() => tts.stop()}
                className="min-h-[48px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-bold"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>ألعاب السنة الأولى</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HOLIDAY_LESSONS.map((lesson, idx) => {
              const count = lessonCounts[lesson.id] || 0;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => startLesson(lesson)}
                  data-testid={`holiday-lesson-${lesson.id}`}
                  className="min-h-[48px] text-right bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 shadow-xs transition-all cursor-pointer flex items-start gap-3"
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-2xl shrink-0">
                    {lesson.icon}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        {formatLatinNumber(idx + 1)}. {lesson.subject}
                      </span>
                      {count > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {formatLatinNumber(count)} تمرين
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      {lesson.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lesson.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* QUIZ VIEW */}
      {view === 'quiz' && currentQuestion && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-700 shadow-sm space-y-5">
          {/* Progress + Timer */}
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>{selectedLesson?.title}</span>
            <div className="flex items-center gap-3" dir="ltr">
              <span data-testid="holiday-quiz-progress">
                {formatLatinRatio(qIndex + 1, questions.length)}
              </span>
              <span data-testid="holiday-quiz-timer">
                {formatLatinTime(elapsedSeconds)}
              </span>
            </div>
          </div>

          <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#c42e75] transition-all duration-300"
              style={{ width: `${Math.round(((qIndex + 1) / safeTotal) * 100)}%` }}
            />
          </div>

          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug text-center">
              {currentQuestion.question}
            </h2>
            <TtsControl
              supported={tts.supported}
              speaking={tts.speaking}
              onListen={handleSpeakCurrentQuestion}
              onStop={tts.stop}
            />
          </div>

          {/* TYPE: CHOICE */}
          {currentQuestion.type === 'choice' && (
            <div className="space-y-4">
              <VisualBlock visual={currentQuestion.visual} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {currentQuestion.choices.map((choice, idx) => {
                  const numBadge = formatLatinNumber(idx + 1);
                  const isCorrect = idx === currentQuestion.correctIndex;
                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={locked}
                      data-testid={`answer-option-${idx + 1}`}
                      onClick={() =>
                        isCorrect
                          ? handleCorrectAnswer(currentQuestion.explain)
                          : handleWrongAnswer()
                      }
                      className={`min-h-[48px] p-3.5 rounded-2xl border-2 text-center font-black transition-all cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-1 ${
                        locked && isCorrect
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'bg-slate-50 hover:bg-indigo-50 border-slate-300 hover:border-indigo-500 text-slate-900 dark:bg-slate-700/60 dark:border-slate-600 dark:text-white'
                      }`}
                    >
                      <span
                        dir="ltr"
                        data-testid={`answer-index-${idx + 1}`}
                        className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-xs font-black inline-flex items-center justify-center"
                      >
                        {numBadge}
                      </span>
                      <span className="text-base">{choice}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TYPE: GROUPS */}
          {currentQuestion.type === 'groups' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.groups.map((grp, idx) => {
                const isCorrect = idx === currentQuestion.correctGroupIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={locked}
                    data-testid={`answer-option-${idx + 1}`}
                    onClick={() =>
                      isCorrect
                        ? handleCorrectAnswer(currentQuestion.explain)
                        : handleWrongAnswer()
                    }
                    className={`min-h-[48px] p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 ${
                      locked && isCorrect
                        ? 'bg-emerald-50 border-emerald-600'
                        : 'bg-slate-50 hover:bg-indigo-50 border-slate-300 hover:border-indigo-500 dark:bg-slate-700/60 dark:border-slate-600'
                    }`}
                  >
                    <span
                      dir="ltr"
                      data-testid={`answer-index-${idx + 1}`}
                      className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black inline-flex items-center justify-center"
                    >
                      {formatLatinNumber(idx + 1)}
                    </span>
                    <div className="flex flex-wrap justify-center gap-2 text-3xl">
                      {Array.from({ length: grp.count }).map((_, i) => (
                        <span key={i}>{grp.emoji}</span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* TYPE: ADD */}
          {currentQuestion.type === 'add' && (
            <div className="space-y-4 text-center">
              {currentQuestion.reference !== null && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                    المجموعة الأولى ({formatLatinNumber(currentQuestion.reference)})
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 text-3xl">
                    {Array.from({ length: currentQuestion.reference }).map((_, i) => (
                      <span key={i}>{currentQuestion.emoji}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  العدد الحالي: <strong dir="ltr">{formatLatinNumber(addCount)}</strong>
                </p>
                <div className="flex flex-wrap justify-center gap-2 text-4xl min-h-[48px]">
                  {Array.from({ length: addCount }).map((_, i) => (
                    <span key={i}>{currentQuestion.emoji}</span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={locked || addCount >= currentQuestion.target + 3}
                    onClick={() =>
                      setAddCount((c) => Math.min(currentQuestion.target + 3, c + 1))
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    + أضف
                  </button>
                  <button
                    type="button"
                    disabled={locked || addCount <= currentQuestion.initial}
                    onClick={() =>
                      setAddCount((c) => Math.max(currentQuestion.initial, c - 1))
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    − أنقص
                  </button>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      addCount === currentQuestion.target
                        ? handleCorrectAnswer(
                            `أحسنت! العدد المطلوب هو ${formatLatinNumber(currentQuestion.target)}.`,
                          )
                        : handleWrongAnswer()
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    تحقّق
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TYPE: MULTI */}
          {currentQuestion.type === 'multi' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {currentQuestion.choices.map((choice, idx) => {
                  const selected = multiPicked.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={locked}
                      data-testid={`answer-option-${idx + 1}`}
                      onClick={() =>
                        setMultiPicked((prev) =>
                          prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
                        )
                      }
                      className={`min-h-[48px] p-3.5 rounded-2xl border-2 text-sm font-extrabold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-200'
                          : 'bg-slate-50 border-slate-300 text-slate-900 dark:bg-slate-700/60 dark:border-slate-600 dark:text-white'
                      }`}
                    >
                      <span
                        dir="ltr"
                        data-testid={`answer-index-${idx + 1}`}
                        className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black inline-flex items-center justify-center shrink-0"
                      >
                        {formatLatinNumber(idx + 1)}
                      </span>
                      <span className="flex-1 text-right">{choice}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    const expected = [...currentQuestion.correctIndices].sort((a, b) => a - b);
                    const actual = [...multiPicked].sort((a, b) => a - b);
                    const ok =
                      expected.length === actual.length &&
                      expected.every((v, i) => v === actual[i]);
                    if (ok) handleCorrectAnswer(currentQuestion.explain);
                    else handleWrongAnswer();
                  }}
                  className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
                >
                  تحقّق من الإجابات
                </button>
              </div>
            </div>
          )}

          {/* FEEDBACK + NEXT */}
          {feedback && (
            <div
              role="status"
              className={`p-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {feedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                <span>{feedback.text}</span>
              </span>
              {feedback.ok && (
                <button
                  type="button"
                  data-testid="holiday-next-btn"
                  onClick={handleNextQuestion}
                  className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer shrink-0"
                >
                  {qIndex + 1 >= questions.length ? 'عرض النتيجة' : 'التالي'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* RESULT VIEW (No TTS button here per §2) */}
      {view === 'result' && (
        <div
          data-testid="holiday-result-screen"
          className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 text-center space-y-4 shadow-sm"
        >
          <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
            <Trophy className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            أحسنت! أكملت «{selectedLesson?.title}»
          </h2>
          <div className="flex items-center justify-center gap-4">
            <div className="px-5 py-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
              <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                النتيجة
              </span>
              <span
                dir="ltr"
                data-testid="holiday-result-score"
                className="text-2xl font-black text-indigo-800 dark:text-indigo-200"
              >
                {formatLatinRatio(safeScore, safeTotal)}
              </span>
            </div>
            <div className="px-5 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
              <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                المدة
              </span>
              <span dir="ltr" className="text-2xl font-black text-amber-800 dark:text-amber-200">
                {formatLatinTime(elapsedSeconds)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {selectedLesson && (
              <button
                type="button"
                onClick={() => startLesson(selectedLesson)}
                className="min-h-[48px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#c42e75] hover:bg-[#a92463] text-white text-xs font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة التمارين</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('toc')}
              className="min-h-[48px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>العودة لفهرس الكراس</span>
            </button>
          </div>
        </div>
      )}

      {/* MAZE VIEW (RTL D-pad fixed with dir="ltr" on grid) */}
      {view === 'maze' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 space-y-4 text-center">
          <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
            لغز المتاهة: أُساعد أحمد على الوصول إلى الماء ليتوضّأ 💧
          </h2>
          <TtsControl
            supported={tts.supported}
            speaking={tts.speaking}
            onListen={() => tts.speakPrompt('لغز المتاهة: أُساعد أحمد على الوصول إلى الماء ليتوضّأ')}
            onStop={tts.stop}
          />
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            الخطوات: <span dir="ltr">{formatLatinNumber(mazeSteps)}</span>
          </p>

          <div
            dir="ltr"
            className="grid gap-0.5 max-w-[300px] mx-auto bg-slate-200 dark:bg-slate-700 p-1 rounded-xl"
            style={{ gridTemplateColumns: 'repeat(11, minmax(0, 1fr))' }}
          >
            {HOLIDAY_MAZE.map((row, y) =>
              row.split('').map((cell, x) => {
                const isPlayer = mazePos.x === x && mazePos.y === y;
                const isGoal = x === 9 && y === 7;
                return (
                  <div
                    key={`${x}-${y}`}
                    className={`aspect-square flex items-center justify-center text-xs rounded-xs ${
                      cell === '#'
                        ? 'bg-slate-800 dark:bg-slate-950'
                        : isPlayer
                          ? 'bg-indigo-500 text-white'
                          : isGoal
                            ? 'bg-sky-200'
                            : 'bg-white dark:bg-slate-800'
                    }`}
                  >
                    {isPlayer ? '👦' : isGoal ? '💧' : ''}
                  </div>
                );
              }),
            )}
          </div>

          {mazeWon && (
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-900 text-xs font-black">
              🎉 أحسنت! وصل أحمد إلى الماء في {formatLatinNumber(mazeSteps)} خطوة!
            </div>
          )}

          {/* dir="ltr" fixes the RTL mirrored arrows bug from krs-l-Tl.html */}
          <div dir="ltr" className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
            <span />
            <button
              type="button"
              onClick={() => moveMaze('up')}
              aria-label="إلى الأعلى"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬆️
            </button>
            <span />
            <button
              type="button"
              onClick={() => moveMaze('left')}
              aria-label="إلى اليسار"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬅️
            </button>
            <button
              type="button"
              onClick={() => moveMaze('down')}
              aria-label="إلى الأسفل"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬇️
            </button>
            <button
              type="button"
              onClick={() => moveMaze('right')}
              aria-label="إلى اليمين"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ➡️
            </button>
          </div>
        </div>
      )}

      {/* WORDS VIEW */}
      {view === 'words' && HOLIDAY_WORDS[wordIdx] && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 space-y-4 text-center">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300" dir="ltr">
            {formatLatinRatio(wordIdx + 1, HOLIDAY_WORDS.length)}
          </p>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {HOLIDAY_WORDS[wordIdx].hint}
          </h2>
          <TtsControl
            supported={tts.supported}
            speaking={tts.speaking}
            onListen={() => tts.speakPrompt(`أكمل الكلمة: ${HOLIDAY_WORDS[wordIdx].label}`)}
            onStop={tts.stop}
          />
          <input
            type="text"
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            placeholder="اكتب الكلمة كاملة هنا..."
            className="w-full max-w-xs mx-auto block px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-center text-sm font-bold"
          />
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                const target = HOLIDAY_WORDS[wordIdx];
                const ok = target.answer.some(
                  (a) => normalizeArabicInput(a) === normalizeArabicInput(wordInput),
                );
                if (ok) {
                  setStars((s) => s + 1);
                  setWordFeedback({ ok: true, text: `أحسنت! الكلمة هي: ${target.label}` });
                } else {
                  setWordFeedback({ ok: false, text: 'حاول مرة أخرى!' });
                }
              }}
              className="min-h-[48px] px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              تحقّق
            </button>
            <button
              type="button"
              onClick={() => {
                tts.stop();
                setWordIdx((i) => (i + 1) % HOLIDAY_WORDS.length);
                setWordInput('');
                setWordFeedback(null);
              }}
              className="min-h-[48px] px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-bold cursor-pointer"
            >
              الكلمة التالية
            </button>
          </div>
          {wordFeedback && (
            <p
              className={`text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                wordFeedback.ok ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {wordFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              <span>{wordFeedback.text}</span>
            </p>
          )}
        </div>
      )}

      {/* BEHAVIOUR SORT VIEW */}
      {view === 'sort' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">
              أَختار 😊 للسلوك الحسن و☹️ للسلوك السيئ
            </h2>
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300" dir="ltr">
              {formatLatinRatio(Object.keys(sortDone).length, HOLIDAY_SORT_SCENES.length)}
            </span>
          </div>
          <TtsControl
            supported={tts.supported}
            speaking={tts.speaking}
            onListen={() => tts.speakPrompt('أختار الوجه الضاحك للسلوك الحسن والوجه الحزين للسلوك السيئ')}
            onStop={tts.stop}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HOLIDAY_SORT_SCENES.map((scene, idx) => {
              const solved = Boolean(sortDone[idx]);
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                    solved
                      ? 'bg-emerald-50/70 border-emerald-400 dark:bg-emerald-950/30'
                      : 'bg-slate-50 border-slate-200 dark:bg-slate-700/50 dark:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0">{scene.emoji}</span>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {scene.label}
                    </span>
                  </div>
                  {solved ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`سلوك حسن: ${scene.label}`}
                        onClick={() => {
                          if (scene.good) {
                            setSortDone((d) => ({ ...d, [idx]: true }));
                            setStars((s) => s + 1);
                          }
                        }}
                        className="min-h-[48px] min-w-[48px] rounded-xl bg-white dark:bg-slate-800 border border-slate-300 text-lg cursor-pointer"
                      >
                        😊
                      </button>
                      <button
                        type="button"
                        aria-label={`سلوك سيئ: ${scene.label}`}
                        onClick={() => {
                          if (!scene.good) {
                            setSortDone((d) => ({ ...d, [idx]: true }));
                            setStars((s) => s + 1);
                          }
                        }}
                        className="min-h-[48px] min-w-[48px] rounded-xl bg-white dark:bg-slate-800 border border-slate-300 text-lg cursor-pointer"
                      >
                        ☹️
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
