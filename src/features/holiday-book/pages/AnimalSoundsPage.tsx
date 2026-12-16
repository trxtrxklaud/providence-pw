import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Gamepad2,
  Lock,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useEarlyYearsGuard } from '../hooks/useEarlyYearsGuard';
import { formatLatinNumber, formatLatinRatio } from '../utils/latinDigits';

interface AnimalItem {
  id: string;
  nameAr: string;
  emoji: string;
  bgClass: string;
  nameAudio: string;
  soundAudio: string;
}

export const ANIMALS_LIST: readonly AnimalItem[] = [
  { id: 'cow', nameAr: 'البقرة', emoji: '🐄', bgClass: 'from-amber-50 to-orange-100 border-amber-300', nameAudio: '/audio/animals/cow_name.mp3', soundAudio: '/audio/animals/cow_sound.mp3' },
  { id: 'sheep', nameAr: 'الخروف', emoji: '🐑', bgClass: 'from-slate-50 to-sky-100 border-sky-300', nameAudio: '/audio/animals/sheep_name.mp3', soundAudio: '/audio/animals/sheep_sound.mp3' },
  { id: 'horse', nameAr: 'الحصان', emoji: '🐴', bgClass: 'from-orange-50 to-amber-100 border-orange-300', nameAudio: '/audio/animals/horse_name.mp3', soundAudio: '/audio/animals/horse_sound.mp3' },
  { id: 'donkey', nameAr: 'الحمار', emoji: '🫏', bgClass: 'from-stone-50 to-slate-200 border-slate-300', nameAudio: '/audio/animals/donkey_name.mp3', soundAudio: '/audio/animals/donkey_sound.mp3' },
  { id: 'rooster', nameAr: 'الديك', emoji: '🐓', bgClass: 'from-rose-50 to-amber-100 border-rose-300', nameAudio: '/audio/animals/rooster_name.mp3', soundAudio: '/audio/animals/rooster_sound.mp3' },
  { id: 'dog', nameAr: 'الكلب', emoji: '🐶', bgClass: 'from-yellow-50 to-amber-100 border-yellow-300', nameAudio: '/audio/animals/dog_name.mp3', soundAudio: '/audio/animals/dog_sound.mp3' },
  { id: 'hen', nameAr: 'الدجاجة', emoji: '🐔', bgClass: 'from-orange-50 to-rose-100 border-orange-300', nameAudio: '/audio/animals/hen_name.mp3', soundAudio: '/audio/animals/hen_sound.mp3' },
  { id: 'duck', nameAr: 'البطة', emoji: '🦆', bgClass: 'from-emerald-50 to-teal-100 border-teal-300', nameAudio: '/audio/animals/duck_name.mp3', soundAudio: '/audio/animals/duck_sound.mp3' },
  { id: 'cat', nameAr: 'القطة', emoji: '🐱', bgClass: 'from-pink-50 to-purple-100 border-pink-300', nameAudio: '/audio/animals/cat_name.mp3', soundAudio: '/audio/animals/cat_sound.mp3' },
  { id: 'frog', nameAr: 'الضفدع', emoji: '🐸', bgClass: 'from-lime-50 to-emerald-100 border-emerald-300', nameAudio: '/audio/animals/frog_name.mp3', soundAudio: '/audio/animals/frog_sound.mp3' },
  { id: 'pigeon', nameAr: 'الحمامة', emoji: '🕊️', bgClass: 'from-sky-50 to-indigo-100 border-sky-300', nameAudio: '/audio/animals/pigeon_name.mp3', soundAudio: '/audio/animals/pigeon_sound.mp3' },
];

const NOOR_INTRO = '/audio/animals/intro.mp3';
const NOOR_PROMPT = '/audio/animals/prompt_mimic.mp3';
const NOOR_OUTRO = '/audio/animals/outro.mp3';

type GameMode = 'explore' | 'quiz';

function getQuizOptions(targetIndex: number): AnimalItem[] {
  const total = ANIMALS_LIST.length;
  const target = ANIMALS_LIST[targetIndex];
  const d1 = ANIMALS_LIST[(targetIndex + 3) % total];
  const d2 = ANIMALS_LIST[(targetIndex + 7) % total];
  // Deterministic rotation so correct position varies across 0, 1, 2
  const trio = [target, d1, d2];
  const shift = targetIndex % 3;
  return [trio[shift], trio[(shift + 1) % 3], trio[(shift + 2) % 3]];
}

export default function AnimalSoundsPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const guard = useEarlyYearsGuard(childId);

  const [mode, setMode] = useState<GameMode>('explore');
  const [activeAnimalId, setActiveAnimalId] = useState<string | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);

  // Quiz state
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [roundSolved, setRoundSolved] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);

  const stopAllAudio = useCallback(() => {
    playTokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingAudio(false);
    setActiveAnimalId(null);
  }, []);

  // Mandatory cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  const playSequence = useCallback(
    (urls: string[], highlightId: string | null = null) => {
      stopAllAudio();
      if (urls.length === 0) return;

      const myToken = playTokenRef.current;
      setActiveAnimalId(highlightId);
      setPlayingAudio(true);

      const playNext = (idx: number) => {
        if (playTokenRef.current !== myToken) return;
        const src = urls[idx];
        if (!src) {
          setPlayingAudio(false);
          setActiveAnimalId(null);
          return;
        }
        const audio = new Audio(src);
        audioRef.current = audio;
        audio.onended = () => {
          if (playTokenRef.current !== myToken) return;
          playNext(idx + 1);
        };
        audio.onerror = () => {
          if (playTokenRef.current !== myToken) return;
          setPlayingAudio(false);
          setActiveAnimalId(null);
        };
        audio.play().catch(() => {
          if (playTokenRef.current !== myToken) return;
          setPlayingAudio(false);
          setActiveAnimalId(null);
        });
      };

      playNext(0);
    },
    [stopAllAudio],
  );

  const currentTarget = ANIMALS_LIST[roundIdx] ?? ANIMALS_LIST[0];
  const quizOptions = useMemo(() => getQuizOptions(roundIdx), [roundIdx]);

  const switchMode = (next: GameMode) => {
    stopAllAudio();
    setMode(next);
    if (next === 'quiz') {
      setRoundIdx(0);
      setScore(0);
      setRoundSolved(false);
      setFeedback(null);
      setQuizDone(false);
    }
  };

  const handleGuess = (picked: AnimalItem) => {
    if (roundSolved || quizDone) return;
    if (picked.id === currentTarget.id) {
      setRoundSolved(true);
      setScore((s) => Math.min(ANIMALS_LIST.length, s + 1));
      setFeedback({ ok: true, text: `أحسنت! هذا صوت ${currentTarget.nameAr} 👏` });
      playSequence([currentTarget.nameAudio], currentTarget.id);
    } else {
      setFeedback({ ok: false, text: 'حاول مرة أخرى! استمع للصوت جيداً.' });
    }
  };

  const handleNextRound = () => {
    stopAllAudio();
    const next = roundIdx + 1;
    if (next >= ANIMALS_LIST.length) {
      setQuizDone(true);
      playSequence([NOOR_OUTRO]);
      return;
    }
    setRoundIdx(next);
    setRoundSolved(false);
    setFeedback(null);
    const nextAnimal = ANIMALS_LIST[next];
    if (nextAnimal) {
      playSequence([NOOR_PROMPT, nextAnimal.soundAudio]);
    }
  };

  if (guard.loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-slate-500" dir="rtl">
        جارٍ التحقق من صلاحية الوصول إلى لعبة أصوات الحيوانات...
      </div>
    );
  }

  if (guard.status === 'forbidden') {
    return (
      <div
        dir="rtl"
        data-testid="animals-forbidden-403"
        className="max-w-lg mx-auto my-8 bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/50 p-6 text-center space-y-4 shadow-sm"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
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
            {guard.message || 'لعبة أصوات الحيوانات مع ستيتش مخصّصة لأقسام التحضيري والسنة الأولى فقط.'}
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

  return (
    <div dir="rtl" className="space-y-5 pb-8" data-testid="animal-sounds-page">
      {/* Header */}
      <div className="bg-gradient-to-l from-amber-500 to-rose-500 text-white rounded-3xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                navigate(`${guard.basePath}/${guard.childIdNum}/materials`);
              }}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-white/20 hover:bg-white/30 transition-colors cursor-pointer shrink-0"
              aria-label="رجوع"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black truncate">
                🐾 أصوات الحيوانات مع ستيتش
              </h1>
              <p className="text-[11px] text-white/95 font-bold truncate">
                {guard.child?.name || 'تلميذ التحضيري / السنة الأولى'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="noor-intro-btn"
            onClick={() => (playingAudio ? stopAllAudio() : playSequence([NOOR_INTRO]))}
            className="min-h-[48px] px-3.5 py-2 rounded-2xl bg-white/20 hover:bg-white/30 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {playingAudio ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>إيقاف</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>مقدمة ستيتش</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          data-testid="animals-mode-explore"
          onClick={() => switchMode('explore')}
          className={`min-h-[56px] rounded-2xl px-4 py-3 text-sm font-black inline-flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
            mode === 'explore'
              ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>الاستكشاف ({formatLatinNumber(ANIMALS_LIST.length)})</span>
        </button>
        <button
          type="button"
          data-testid="animals-mode-quiz"
          onClick={() => switchMode('quiz')}
          className={`min-h-[56px] rounded-2xl px-4 py-3 text-sm font-black inline-flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
            mode === 'quiz'
              ? 'bg-rose-600 border-rose-700 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white'
          }`}
        >
          <Gamepad2 className="w-5 h-5" />
          <span>التحدي والتمارين</span>
        </button>
      </div>

      {/* MODE 1: EXPLORE (11 Animals) */}
      {mode === 'explore' && (
        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 text-center">
            اضغط على أي حيوان لتسمع اسمه مع ستيتش ثم صوته الطبيعي 🔊
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ANIMALS_LIST.map((animal, idx) => {
              const isActive = activeAnimalId === animal.id;
              return (
                <button
                  key={animal.id}
                  type="button"
                  data-testid={`animal-card-${animal.id}`}
                  onClick={() => playSequence([animal.nameAudio, animal.soundAudio], animal.id)}
                  className={`min-h-[96px] p-4 rounded-3xl bg-gradient-to-b ${animal.bgClass} border-2 flex flex-col items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer shadow-xs ${
                    isActive ? 'ring-4 ring-rose-400 scale-[1.02]' : ''
                  }`}
                >
                  <span className="text-[11px] font-mono font-black text-slate-500" dir="ltr">
                    {formatLatinNumber(idx + 1)}
                  </span>
                  <span className="text-5xl leading-none select-none">{animal.emoji}</span>
                  <span className="text-sm font-black text-slate-900">{animal.nameAr}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: QUIZ / CHALLENGE */}
      {mode === 'quiz' && !quizDone && (
        <div
          data-testid="animals-quiz-view"
          className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5 text-center"
        >
          <div className="flex items-center justify-between text-xs font-black text-slate-600 dark:text-slate-300">
            <span>خمّن صوت مَن هذا؟</span>
            <span dir="ltr" data-testid="animals-quiz-progress">
              {formatLatinRatio(roundIdx + 1, ANIMALS_LIST.length)}
            </span>
          </div>

          <button
            type="button"
            data-testid="animals-play-clue-btn"
            onClick={() => playSequence([NOOR_PROMPT, currentTarget.soundAudio])}
            className="min-h-[64px] w-full px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-base font-black inline-flex items-center justify-center gap-2.5 shadow-sm cursor-pointer"
          >
            <Volume2 className="w-6 h-6" />
            <span>استمع لصوت الحيوان</span>
          </button>

          <div className="grid grid-cols-3 gap-2.5">
            {quizOptions.map((opt, idx) => {
              const isCorrect = opt.id === currentTarget.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={roundSolved}
                  data-testid={`animals-option-${idx + 1}`}
                  data-animal-id={opt.id}
                  onClick={() => handleGuess(opt)}
                  className={`min-h-[96px] p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-default ${
                    roundSolved && isCorrect
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                      : 'bg-slate-50 hover:bg-amber-50 border-slate-300 hover:border-amber-500 text-slate-900 dark:bg-slate-700/60 dark:border-slate-600 dark:text-white'
                  }`}
                >
                  <span
                    dir="ltr"
                    className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black inline-flex items-center justify-center"
                  >
                    {formatLatinNumber(idx + 1)}
                  </span>
                  <span className="text-4xl leading-none">{opt.emoji}</span>
                  <span className="text-xs font-black">{opt.nameAr}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <div
              role="status"
              data-testid="animals-quiz-feedback"
              className={`p-3.5 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-between gap-2 ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                  : 'bg-amber-50 text-amber-900 border border-amber-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {feedback.ok && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                <span>{feedback.text}</span>
              </span>
              {roundSolved && (
                <button
                  type="button"
                  data-testid="animals-next-btn"
                  onClick={handleNextRound}
                  className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer shrink-0"
                >
                  {roundIdx + 1 >= ANIMALS_LIST.length ? 'النتيجة' : 'التالي'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* QUIZ COMPLETE */}
      {mode === 'quiz' && quizDone && (
        <div
          data-testid="animals-result-screen"
          className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 text-center space-y-4 shadow-sm"
        >
          <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Trophy className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            أحسنت يا بطل! تعرّفت على أصوات الحيوانات مع ستيتش 🎉
          </h2>
          <div className="inline-block px-6 py-3 rounded-2xl bg-indigo-50 border border-indigo-200">
            <span className="block text-[11px] font-bold text-slate-600">النتيجة النهائية</span>
            <span
              dir="ltr"
              data-testid="animals-result-score"
              className="text-2xl font-black text-indigo-800"
            >
              {formatLatinNumber(score)} / {formatLatinNumber(ANIMALS_LIST.length)}
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => switchMode('quiz')}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>العب مجدداً</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('explore')}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>العودة للاستكشاف</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
