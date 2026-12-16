/**
 * محرك الصوت البشري والمؤثرات التفاعلية (MP3 محلي مستخرج من فيديو «أنامل الاكتشاف»).
 * - لا يستخدم WebAudio oscillators ولا TTS روبوتي.
 * - يوقف كل صوت فوراً عند استدعاء stopAll() أو مغادرة الصفحة (cleanup on unmount).
 * - لا يشغّل أي صوت تلقائياً عند تحميل الصفحة.
 */

export const QUIZ_AUDIO_BASE = '/audio/quiz';

export const QUIZ_SFX = {
  timerTick: `${QUIZ_AUDIO_BASE}/timer_tick_10s.mp3`,
  bellReveal: `${QUIZ_AUDIO_BASE}/bell_reveal.mp3`,
  countdown321: `${QUIZ_AUDIO_BASE}/countdown_321.mp3`,
  tryAgain: `${QUIZ_AUDIO_BASE}/praise_try_again.mp3`,
} as const;

export const QUIZ_PRAISE = {
  hero: `${QUIZ_AUDIO_BASE}/praise_hero.mp3`,
  culture: `${QUIZ_AUDIO_BASE}/praise_culture.mp3`,
  bravo: `${QUIZ_AUDIO_BASE}/praise_bravo.mp3`,
  amazing: `${QUIZ_AUDIO_BASE}/praise_amazing.mp3`,
  englishKing: `${QUIZ_AUDIO_BASE}/praise_english_king.mp3`,
  creative: `${QUIZ_AUDIO_BASE}/praise_creative.mp3`,
  excellent: `${QUIZ_AUDIO_BASE}/praise_excellent.mp3`,
  veryGood: `${QUIZ_AUDIO_BASE}/praise_very_good.mp3`,
  superheroes: `${QUIZ_AUDIO_BASE}/praise_superheroes.mp3`,
} as const;

export const MATH_RANDOM_PRAISE_POOL: ReadonlyArray<string> = [
  QUIZ_PRAISE.hero,
  QUIZ_PRAISE.bravo,
  QUIZ_PRAISE.amazing,
  QUIZ_PRAISE.creative,
  QUIZ_PRAISE.excellent,
  QUIZ_PRAISE.veryGood,
  QUIZ_PRAISE.superheroes,
];

export interface QuizAudioController {
  playTimerTick: () => void;
  stopTimerTick: () => void;
  playClip: (url: string, onEnd?: () => void) => void;
  playSequence: (urls: ReadonlyArray<string>, onComplete?: () => void) => void;
  playBellReveal: (onEnd?: () => void) => void;
  playCountdown321: (onEnd?: () => void) => void;
  playBellAndRandomPraise: () => string;
  playTryAgain: () => void;
  stopVoice: () => void;
  stopAll: () => void;
}

function resetAudioElement(el: HTMLAudioElement | null): void {
  if (!el) return;
  try {
    el.onended = null;
    el.onerror = null;
    el.pause();
    el.currentTime = 0;
  } catch {
    // ignore browser audio reset errors
  }
}

function safePlay(el: HTMLAudioElement, onFail?: () => void): void {
  try {
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        onFail?.();
      });
    }
  } catch {
    onFail?.();
  }
}

export function createQuizAudioController(): QuizAudioController {
  let timerEl: HTMLAudioElement | null = null;
  let voiceEl: HTMLAudioElement | null = null;
  let sequenceId = 0;
  let lastPraiseIdx = -1;

  const stopTimerTick = () => {
    resetAudioElement(timerEl);
    timerEl = null;
  };

  const stopVoice = () => {
    sequenceId += 1;
    resetAudioElement(voiceEl);
    voiceEl = null;
  };

  const stopAll = () => {
    stopTimerTick();
    stopVoice();
  };

  const playTimerTick = () => {
    stopTimerTick();
    if (typeof Audio === 'undefined') return;
    const el = new Audio(QUIZ_SFX.timerTick);
    el.preload = 'auto';
    el.volume = 0.85;
    timerEl = el;
    safePlay(el);
  };

  const playClip = (url: string, onEnd?: () => void) => {
    stopVoice();
    if (typeof Audio === 'undefined') {
      onEnd?.();
      return;
    }
    const mySeq = sequenceId;
    const el = new Audio(url);
    el.preload = 'auto';
    el.volume = 1.0;
    voiceEl = el;
    el.onended = () => {
      if (sequenceId === mySeq) {
        onEnd?.();
      }
    };
    el.onerror = () => {
      if (sequenceId === mySeq) {
        onEnd?.();
      }
    };
    safePlay(el, () => {
      if (sequenceId === mySeq) {
        onEnd?.();
      }
    });
  };

  const playSequence = (urls: ReadonlyArray<string>, onComplete?: () => void) => {
    stopVoice();
    if (urls.length === 0 || typeof Audio === 'undefined') {
      onComplete?.();
      return;
    }
    const mySeq = sequenceId;

    const runStep = (idx: number) => {
      if (sequenceId !== mySeq) return;
      if (idx >= urls.length) {
        onComplete?.();
        return;
      }
      const el = new Audio(urls[idx]);
      el.preload = 'auto';
      el.volume = 1.0;
      voiceEl = el;
      const advance = () => {
        if (sequenceId === mySeq) {
          runStep(idx + 1);
        }
      };
      el.onended = advance;
      el.onerror = advance;
      safePlay(el, advance);
    };

    runStep(0);
  };

  const playBellReveal = (onEnd?: () => void) => {
    playClip(QUIZ_SFX.bellReveal, onEnd);
  };

  const playCountdown321 = (onEnd?: () => void) => {
    playClip(QUIZ_SFX.countdown321, onEnd);
  };

  const playBellAndRandomPraise = (): string => {
    let idx = Math.floor(Math.random() * MATH_RANDOM_PRAISE_POOL.length);
    if (idx === lastPraiseIdx && MATH_RANDOM_PRAISE_POOL.length > 1) {
      idx = (idx + 1) % MATH_RANDOM_PRAISE_POOL.length;
    }
    lastPraiseIdx = idx;
    const praiseUrl = MATH_RANDOM_PRAISE_POOL[idx];
    playSequence([QUIZ_SFX.bellReveal, praiseUrl]);
    return praiseUrl;
  };

  const playTryAgain = () => {
    playClip(QUIZ_SFX.tryAgain);
  };

  return {
    playTimerTick,
    stopTimerTick,
    playClip,
    playSequence,
    playBellReveal,
    playCountdown321,
    playBellAndRandomPraise,
    playTryAgain,
    stopVoice,
    stopAll,
  };
}
