import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useEarlyYearsGuard } from '../hooks/useEarlyYearsGuard';
import { formatLatinNumber, formatLatinRatio } from '../utils/latinDigits';
import {
  createQuizAudioController,
  QUIZ_AUDIO_BASE,
  QUIZ_PRAISE,
  QUIZ_SFX,
  UNIVERSAL_TIMER_SECONDS,
  type AudioQuestionPhase,
  type QuizAudioController,
} from '../utils/quizAudio';

interface QuizOption {
  label: string;
  emoji: string;
  bgClass: string;
}

interface SmartQuizQuestion {
  id: number;
  question: string;
  icon: string;
  options: [QuizOption, QuizOption, QuizOption];
  correctIndex: 0 | 1 | 2;
  answerLabel: string;
  questionAudio: string;
  answerAudio: string;
  praiseAudio: string;
  praiseText: string;
}

const TIMER_SECONDS = UNIVERSAL_TIMER_SECONDS;

const OPTION_PALETTES: readonly [string, string, string] = [
  'bg-sky-50 hover:bg-sky-100 border-sky-300 text-sky-950 dark:bg-sky-950/40 dark:border-sky-700 dark:text-sky-100',
  'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-100',
  'bg-fuchsia-50 hover:bg-fuchsia-100 border-fuchsia-300 text-fuchsia-950 dark:bg-fuchsia-950/40 dark:border-fuchsia-700 dark:text-fuchsia-100',
];

const SMART_QUIZ_QUESTIONS: ReadonlyArray<SmartQuizQuestion> = [
  {
    id: 1,
    question: 'بماذا ننظّف أسناننا؟',
    icon: '🦷',
    options: [
      { label: 'فرشاة الأسنان', emoji: '🪥', bgClass: OPTION_PALETTES[0] },
      { label: 'الملعقة', emoji: '🥄', bgClass: OPTION_PALETTES[1] },
      { label: 'القلم', emoji: '✏️', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 0,
    answerLabel: 'فرشاة الأسنان',
    questionAudio: `${QUIZ_AUDIO_BASE}/q1_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q1_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.hero,
    praiseText: 'أنت بطل التفكير! بداية موفقة',
  },
  {
    id: 2,
    question: 'أيهما أثقل وزناً؟',
    icon: '⚖️',
    options: [
      { label: 'الريشة', emoji: '🪶', bgClass: OPTION_PALETTES[0] },
      { label: 'الصخرة', emoji: '🪨', bgClass: OPTION_PALETTES[1] },
      { label: 'البالون', emoji: '🎈', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'الصخرة',
    questionAudio: `${QUIZ_AUDIO_BASE}/q2_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q2_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.culture,
    praiseText: 'أنت مليء بالثقافة!',
  },
  {
    id: 3,
    question: 'ما هو شكل الكرة؟',
    icon: '⚽',
    options: [
      { label: 'المربع', emoji: '🟦', bgClass: OPTION_PALETTES[0] },
      { label: 'المثلث', emoji: '🔺', bgClass: OPTION_PALETTES[1] },
      { label: 'الدائرة', emoji: '⚪', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 2,
    answerLabel: 'الدائرة',
    questionAudio: `${QUIZ_AUDIO_BASE}/q3_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q3_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.bravo,
    praiseText: 'أحسنتم!',
  },
  {
    id: 4,
    question: 'أيّ حيوان يطير في السماء؟',
    icon: '☁️',
    options: [
      { label: 'العصفور', emoji: '🐦', bgClass: OPTION_PALETTES[0] },
      { label: 'السمكة', emoji: '🐟', bgClass: OPTION_PALETTES[1] },
      { label: 'السلحفاة', emoji: '🐢', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 0,
    answerLabel: 'العصفور',
    questionAudio: `${QUIZ_AUDIO_BASE}/q4_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q4_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.amazing,
    praiseText: 'أنت رائع بالفعل!',
  },
  {
    id: 5,
    question: 'ما معنى كلمة Big بالإنجليزية؟',
    icon: '🔤',
    options: [
      { label: 'صغير', emoji: '🐜', bgClass: OPTION_PALETTES[0] },
      { label: 'كبير', emoji: '🐘', bgClass: OPTION_PALETTES[1] },
      { label: 'سريع', emoji: '⚡', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'كبير',
    questionAudio: `${QUIZ_AUDIO_BASE}/q5_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q5_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.englishKing,
    praiseText: 'أنت ملك الإنجليزية!',
  },
  {
    id: 6,
    question: 'ما هو الرقم الذي يأتي بعد الرقم 9؟',
    icon: '🔢',
    options: [
      { label: 'الرقم 8', emoji: '8️⃣', bgClass: OPTION_PALETTES[0] },
      { label: 'الرقم 10', emoji: '🔟', bgClass: OPTION_PALETTES[1] },
      { label: 'الرقم 7', emoji: '7️⃣', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'الرقم 10',
    questionAudio: `${QUIZ_AUDIO_BASE}/q6_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q6_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.creative,
    praiseText: 'أبدعتم!',
  },
  {
    id: 7,
    question: 'بماذا نقصّ الورق؟',
    icon: '📄',
    options: [
      { label: 'بالمقص', emoji: '✂️', bgClass: OPTION_PALETTES[0] },
      { label: 'بالمسطرة', emoji: '📏', bgClass: OPTION_PALETTES[1] },
      { label: 'بالفرشاة', emoji: '🖌️', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 0,
    answerLabel: 'بالمقص',
    questionAudio: `${QUIZ_AUDIO_BASE}/q7_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q7_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.bravo,
    praiseText: 'أحسنتم!',
  },
  {
    id: 8,
    question: 'أيّ حيوان يقفز كثيراً؟',
    icon: '🌿',
    options: [
      { label: 'الحلزون', emoji: '🐌', bgClass: OPTION_PALETTES[0] },
      { label: 'الأرنب', emoji: '🐇', bgClass: OPTION_PALETTES[1] },
      { label: 'الفيل', emoji: '🐘', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'الأرنب',
    questionAudio: `${QUIZ_AUDIO_BASE}/q8_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q8_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.excellent,
    praiseText: 'ممتاز!',
  },
  {
    id: 9,
    question: 'في أي فصل يتساقط الثلج؟',
    icon: '⛄',
    options: [
      { label: 'الصيف', emoji: '☀️', bgClass: OPTION_PALETTES[0] },
      { label: 'الربيع', emoji: '🌸', bgClass: OPTION_PALETTES[1] },
      { label: 'الشتاء', emoji: '❄️', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 2,
    answerLabel: 'الشتاء',
    questionAudio: `${QUIZ_AUDIO_BASE}/q9_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q9_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.culture,
    praiseText: 'أنت مليء بالثقافة!',
  },
  {
    id: 10,
    question: 'ما معنى كلمة Happy بالإنجليزية؟',
    icon: '🌟',
    options: [
      { label: 'حزين', emoji: '😢', bgClass: OPTION_PALETTES[0] },
      { label: 'سعيد', emoji: '😊', bgClass: OPTION_PALETTES[1] },
      { label: 'نائم', emoji: '😴', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'سعيد',
    questionAudio: `${QUIZ_AUDIO_BASE}/q10_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q10_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.englishKing,
    praiseText: 'أنت ملك الإنجليزية!',
  },
  {
    id: 11,
    question: 'كان معك 5 حبات حلوى وأكلت 3، كم بقي؟',
    icon: '🍬',
    options: [
      { label: 'حبتان (2)', emoji: '🍬', bgClass: OPTION_PALETTES[0] },
      { label: '4 حبات', emoji: '🍭', bgClass: OPTION_PALETTES[1] },
      { label: '1 حبة', emoji: '🍫', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 0,
    answerLabel: 'حبتان (2)',
    questionAudio: `${QUIZ_AUDIO_BASE}/q11_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q11_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.veryGood,
    praiseText: 'جيد جداً!',
  },
  {
    id: 12,
    question: 'ماذا يحدث للماء إذا وضعناه في الفريزر؟',
    icon: '💧',
    options: [
      { label: 'يتبخّر', emoji: '💨', bgClass: OPTION_PALETTES[0] },
      { label: 'يتجمّد', emoji: '🧊', bgClass: OPTION_PALETTES[1] },
      { label: 'يغلي', emoji: '🔥', bgClass: OPTION_PALETTES[2] },
    ],
    correctIndex: 1,
    answerLabel: 'يتجمّد',
    questionAudio: `${QUIZ_AUDIO_BASE}/q12_question.mp3`,
    answerAudio: `${QUIZ_AUDIO_BASE}/q12_answer.mp3`,
    praiseAudio: QUIZ_PRAISE.superheroes,
    praiseText: 'أنتم أبطال!',
  },
];

const CONFETTI_PIECES = [
  '🎉', '⭐', '🌟', '✨', '🎈', '🎊', '🏆', '💫',
];

type QuizPhase = 'intro' | 'playing' | 'result';

interface RevealState {
  status: 'correct' | 'wrong' | 'timeout';
  pickedIndex: number | null;
}

export default function SmartKidsQuizPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const guard = useEarlyYearsGuard(
    childId,
    undefined,
    'لعبة «تحدي ذكاء الأطفال» مخصّصة لأقسام التحضيري والسنة الأولى فقط.',
  );

  const [phase, setPhase] = useState<QuizPhase>('intro');
  const [audioPhase, setAudioPhase] = useState<AudioQuestionPhase>('reading');
  const [qIndex, setQIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(TIMER_SECONDS);
  const [reveal, setReveal] = useState<RevealState | null>(null);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);

  const audioRef = useRef<QuizAudioController | null>(null);
  if (!audioRef.current) {
    audioRef.current = createQuizAudioController();
  }

  const intervalRef = useRef<number | null>(null);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // إيقاف فوري لكل الأصوات والمؤقت عند مغادرة الصفحة (cleanup on unmount)
  useEffect(() => {
    return () => {
      clearTimerInterval();
      audioRef.current?.stopAll();
    };
  }, [clearTimerInterval]);

  const currentQuestion = SMART_QUIZ_QUESTIONS[qIndex] ?? SMART_QUIZ_QUESTIONS[0];

  const handleRevealTimeout = useCallback(
    (question: SmartQuizQuestion) => {
      setAudioPhase('revealed');
      setReveal({ status: 'timeout', pickedIndex: null });
      audioRef.current?.playAnswerEvaluation({
        isCorrect: false,
        resultVoiceUrl: question.answerAudio,
      });
    },
    [],
  );

  const startQuestionRound = useCallback(
    (idx: number, includeCountdown: boolean) => {
      clearTimerInterval();
      audioRef.current?.stopAll();
      setReveal(null);
      setShowConfetti(false);
      setAudioPhase('reading');
      setTimeLeft(TIMER_SECONDS);

      const q = SMART_QUIZ_QUESTIONS[idx];
      if (!q) return;

      // المرحلة 1 -> المرحلة 2: قراءة السؤال والمؤقت 25s مجمّد والتكتكة صامتة -> onended -> إشارة البدء -> عد تنازلي 25s + تكتكة
      const questionUrls = includeCountdown
        ? [QUIZ_SFX.countdown321, q.questionAudio]
        : [q.questionAudio];

      audioRef.current?.startAudioFirstQuestion({
        questionUrls,
        onReadingStart: () => {
          setAudioPhase('reading');
          setTimeLeft(TIMER_SECONDS);
        },
        onTimerStart: () => {
          setAudioPhase('answering');
          setTimeLeft(TIMER_SECONDS);
          clearTimerInterval();
          intervalRef.current = window.setInterval(() => {
            setTimeLeft((prev) => {
              if (prev <= 1) {
                clearTimerInterval();
                handleRevealTimeout(q);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        },
      });
    },
    [clearTimerInterval, handleRevealTimeout],
  );

  const handleStartQuiz = () => {
    setScore(0);
    setQIndex(0);
    setPhase('playing');
    startQuestionRound(0, true);
  };

  const handleSelectOption = (optionIdx: number) => {
    if (reveal) return;
    clearTimerInterval();
    setAudioPhase('revealed');

    const isCorrect = optionIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      setScore((prev) => prev + 1);
      setReveal({ status: 'correct', pickedIndex: optionIdx });
      setShowConfetti(true);
      audioRef.current?.playAnswerEvaluation({
        isCorrect: true,
        resultVoiceUrl: currentQuestion.answerAudio,
        praiseUrl: currentQuestion.praiseAudio,
      });
    } else {
      setReveal({ status: 'wrong', pickedIndex: optionIdx });
      audioRef.current?.playAnswerEvaluation({
        isCorrect: false,
        resultVoiceUrl: currentQuestion.answerAudio,
      });
    }
  };

  const handleNextQuestion = () => {
    clearTimerInterval();
    audioRef.current?.stopAll();
    const nextIdx = qIndex + 1;
    if (nextIdx >= SMART_QUIZ_QUESTIONS.length) {
      setPhase('result');
      setShowConfetti(true);
      audioRef.current?.playClip(QUIZ_PRAISE.superheroes);
      return;
    }
    setQIndex(nextIdx);
    startQuestionRound(nextIdx, false);
  };

  const handleReplayQuestionAudio = () => {
    audioRef.current?.playClip(currentQuestion.questionAudio);
  };

  if (guard.loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-slate-500" dir="rtl">
        جارٍ التحقق من صلاحية الوصول إلى تحدي ذكاء الأطفال...
      </div>
    );
  }

  if (guard.status === 'forbidden') {
    return (
      <div
        dir="rtl"
        data-testid="smart-quiz-forbidden-403"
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
            {guard.message || 'لعبة «تحدي ذكاء الأطفال» مخصّصة لأقسام التحضيري والسنة الأولى فقط.'}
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

  const timerRadius = 26;
  const timerCircumference = 2 * Math.PI * timerRadius;
  const timerDashOffset = timerCircumference * (1 - timeLeft / TIMER_SECONDS);

  return (
    <div
      dir="rtl"
      data-testid="smart-kids-quiz-page"
      className="space-y-5 pb-12"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      {/* Header */}
      <div className="bg-gradient-to-l from-violet-600 via-fuchsia-600 to-amber-500 text-white rounded-3xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                clearTimerInterval();
                audioRef.current?.stopAll();
                navigate(`${guard.basePath}/${guard.childIdNum}/materials`);
              }}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black truncate flex items-center gap-1.5">
                <Brain className="w-5 h-5 shrink-0" />
                <span>تحدي ذكاء الأطفال</span>
              </h1>
              <p className="text-[11px] text-white/90 truncate">
                {guard.child?.name ? `${guard.child.name} · ` : ''}
                12 سؤالاً سريعاً بصوت المعلّقة ومؤقّت 25 ثانية
              </p>
            </div>
          </div>

          {phase === 'playing' && (
            <div
              dir="ltr"
              data-testid="smart-quiz-score-badge"
              className="px-3 py-1.5 rounded-2xl bg-white/20 text-white text-xs font-black shrink-0"
            >
              {formatLatinRatio(score, SMART_QUIZ_QUESTIONS.length)}
            </div>
          )}
        </div>
      </div>

      {/* INTRO PHASE (لا تشغيل تلقائي عند فتح الصفحة) */}
      {phase === 'intro' && (
        <section
          data-testid="smart-quiz-intro"
          className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-violet-200/80 dark:border-violet-800/50 shadow-sm text-center space-y-5"
        >
          <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-violet-100 to-amber-100 dark:from-violet-950/60 dark:to-amber-950/60 flex items-center justify-center text-5xl shadow-inner">
            🧠
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              هل أنت مستعد لتحدي الذكاء والمرح؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              استمع إلى صوت المعلّقة أولاً، ثم فكّر قبل انتهاء مؤقّت الـ 25 ثانية، واجمع 12 نجمة لتصبح من أبطال التفكير!
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span className="px-3 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300">
              12 سؤالاً ممتعاً
            </span>
            <span className="px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
              مؤقّت 25 ثانية
            </span>
            <span className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
              صوت بشري فصيح
            </span>
          </div>
          <button
            type="button"
            data-testid="smart-quiz-start-btn"
            onClick={handleStartQuiz}
            className="min-h-[56px] w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-l from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white text-sm font-black inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-transform active:scale-95"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>ابدأ التحدي (3 - 2 - 1)</span>
          </button>
        </section>
      )}

      {/* PLAYING PHASE */}
      {phase === 'playing' && (
        <section
          data-testid={`smart-quiz-question-${currentQuestion.id}`}
          className="relative overflow-hidden bg-white dark:bg-slate-800 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-700 shadow-sm space-y-5"
        >
          {/* Confetti overlay */}
          {showConfetti && (
            <div
              data-testid="smart-quiz-confetti"
              aria-hidden="true"
              className="pointer-events-none flex items-center justify-around py-1 text-2xl animate-bounce"
            >
              {CONFETTI_PIECES.map((piece, idx) => (
                <span key={idx}>{piece}</span>
              ))}
            </div>
          )}

          {/* Top Bar: Progress + Circular 10s Timer */}
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <span
                data-testid="smart-quiz-progress"
                dir="ltr"
                className="inline-block px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 text-xs font-black"
              >
                {formatLatinRatio(qIndex + 1, SMART_QUIZ_QUESTIONS.length)}
              </span>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                السؤال {formatLatinNumber(currentQuestion.id)} من {formatLatinNumber(SMART_QUIZ_QUESTIONS.length)}
              </p>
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

            {/* Circular 25s Countdown Timer (frozen during reading) */}
            <div
              data-testid="smart-quiz-timer"
              data-phase={audioPhase}
              className="relative w-16 h-16 flex items-center justify-center shrink-0"
              aria-label={`الوقت المتبقي ${formatLatinNumber(timeLeft)} ثانية`}
            >
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={timerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-slate-200 dark:text-slate-700"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={timerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={timerCircumference}
                  strokeDashoffset={timerDashOffset}
                  className={
                    audioPhase === 'reading'
                      ? 'text-violet-400'
                      : timeLeft <= 5 && !reveal
                        ? 'text-rose-500 transition-all duration-500'
                        : 'text-violet-600 transition-all duration-500'
                  }
                />
              </svg>
              <span
                dir="ltr"
                data-testid="smart-quiz-timer-value"
                className={`absolute text-lg font-black ${
                  timeLeft <= 5 && audioPhase === 'answering'
                    ? 'text-rose-600 animate-pulse'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatLatinNumber(timeLeft)}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-violet-600 to-fuchsia-500 transition-all duration-300"
              style={{
                width: `${Math.round(((qIndex + 1) / SMART_QUIZ_QUESTIONS.length) * 100)}%`,
              }}
            />
          </div>

          {/* Question Card */}
          <div className="text-center space-y-3 py-2">
            <div className="text-5xl sm:text-6xl select-none">{currentQuestion.icon}</div>
            <h2
              data-testid="smart-quiz-question-text"
              className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug"
            >
              {currentQuestion.question}
            </h2>
            <button
              type="button"
              data-testid="smart-quiz-replay-btn"
              onClick={handleReplayQuestionAudio}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 text-violet-700 dark:text-violet-200 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>إعادة سماع السؤال</span>
            </button>
          </div>

          {/* 3 Large High-Contrast Rounded/Circular Options (Touch target > 64px) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isCorrect = idx === currentQuestion.correctIndex;
              const isPicked = reveal?.pickedIndex === idx;
              let cardClass = opt.bgClass;
              if (reveal) {
                if (isCorrect) {
                  cardClass =
                    'bg-emerald-100 border-emerald-600 text-emerald-950 dark:bg-emerald-950/60 dark:border-emerald-400 dark:text-emerald-100 ring-2 ring-emerald-400';
                } else if (isPicked) {
                  cardClass =
                    'bg-rose-100 border-rose-500 text-rose-950 dark:bg-rose-950/60 dark:border-rose-400 dark:text-rose-100 opacity-90';
                } else {
                  cardClass =
                    'bg-slate-100 border-slate-200 text-slate-400 dark:bg-slate-800 dark:border-slate-700 opacity-60';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={Boolean(reveal)}
                  data-testid={`smart-quiz-option-${idx + 1}`}
                  onClick={() => handleSelectOption(idx)}
                  className={`min-h-[84px] p-4 rounded-3xl border-2 font-black transition-all flex flex-col items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:cursor-default active:scale-95 ${cardClass}`}
                >
                  <span
                    dir="ltr"
                    className="w-7 h-7 rounded-full bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-white text-xs font-black inline-flex items-center justify-center shadow-2xs"
                  >
                    {formatLatinNumber(idx + 1)}
                  </span>
                  <span className="text-3xl leading-none select-none">{opt.emoji}</span>
                  <span className="text-sm sm:text-base">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Reveal Feedback & Next Button */}
          {reveal && (
            <div className="space-y-3 pt-1">
              <div
                role="status"
                data-testid="smart-quiz-feedback"
                className={`rounded-2xl p-4 border text-center space-y-1 ${
                  reveal.status === 'correct'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200'
                }`}
              >
                <p className="text-sm font-black flex items-center justify-center gap-1.5">
                  {reveal.status === 'correct' ? (
                    <>
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{currentQuestion.praiseText}</span>
                    </>
                  ) : reveal.status === 'timeout' ? (
                    <span>انتهى الوقت! أعد المحاولة يا بطل — الإجابة الصحيحة: {currentQuestion.answerLabel}</span>
                  ) : (
                    <span>أعد المحاولة يا بطل! الإجابة الصحيحة: {currentQuestion.answerLabel}</span>
                  )}
                </p>
              </div>

              <button
                type="button"
                data-testid="smart-quiz-next-btn"
                onClick={handleNextQuestion}
                className="min-h-[52px] w-full rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black shadow-xs cursor-pointer"
              >
                {qIndex + 1 >= SMART_QUIZ_QUESTIONS.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* RESULT PHASE */}
      {phase === 'result' && (
        <section
          data-testid="smart-quiz-result"
          className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-amber-200 dark:border-amber-800/60 shadow-sm text-center space-y-5"
        >
          <div className="flex items-center justify-around text-2xl animate-bounce" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span key={idx}>{piece}</span>
            ))}
          </div>

          <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center">
            <Trophy className="w-11 h-11" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              أنتم أبطال!
            </h2>
            <p
              dir="ltr"
              data-testid="smart-quiz-final-score"
              className="text-3xl font-black text-violet-700 dark:text-violet-300"
            >
              {formatLatinRatio(score, SMART_QUIZ_QUESTIONS.length)}
            </p>
            <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>أحسنت! أنهيت تحدي ذكاء الأطفال بنجاح.</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <button
              type="button"
              data-testid="smart-quiz-restart-btn"
              onClick={handleStartQuiz}
              className="min-h-[52px] px-6 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>العب مجدداً</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.stopAll();
                navigate(`${guard.basePath}/${guard.childIdNum}/materials`);
              }}
              className="min-h-[52px] px-6 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-bold cursor-pointer"
            >
              العودة إلى مساحة الطفل
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
