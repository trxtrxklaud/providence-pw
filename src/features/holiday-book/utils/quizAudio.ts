/**
 * محرك الصوت البشري الموحد ومنطق التدفق الزمني (Universal Audio-First Flow).
 * - قناة صوتية واحدة فقط نشطة في كل لحظة (Max Active Voices = 1):
 *   مستحيل تداخل قراءة السؤال مع تكتكة الساعة أو صوت النتيجة.
 * - لا يستخدم WebAudio oscillators ولا TTS روبوتي.
 * - التسلسل الإلزامي:
 *   1) قراءة السؤال (المؤقت 25s مجمّد والتكتكة صامتة)
 *   2) onended -> إشارة البدء (start_cue.mp3) -> انطلاق مؤقت 25s + تكتكة الساعة (loop)
 *   3) عند الاختيار/الانتهاء -> stopAll() -> قراءة النتيجة -> جرس النجاح + تشجيع / أعد المحاولة
 * - إيقاف فوري عند مغادرة الصفحة (cleanup on unmount).
 */

export const QUIZ_AUDIO_BASE = '/audio/quiz';

export const UNIVERSAL_TIMER_SECONDS = 25;

export const QUIZ_SFX = {
  timerTick: `${QUIZ_AUDIO_BASE}/timer_tick_10s.mp3`,
  bellReveal: `${QUIZ_AUDIO_BASE}/bell_reveal.mp3`,
  countdown321: `${QUIZ_AUDIO_BASE}/countdown_321.mp3`,
  startCue: `${QUIZ_AUDIO_BASE}/start_cue.mp3`,
  mathInstruction: `${QUIZ_AUDIO_BASE}/math_instruction.mp3`,
  mathResultReveal: `${QUIZ_AUDIO_BASE}/math_result_reveal.mp3`,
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

export type AudioQuestionPhase = 'reading' | 'answering' | 'revealed';

export interface StartAudioFirstOptions {
  questionUrls: ReadonlyArray<string>;
  onReadingStart?: () => void;
  onQuestionEnded?: () => void;
  onTimerStart: () => void;
}

export interface AnswerEvaluationOptions {
  isCorrect: boolean;
  resultVoiceUrl?: string;
  praiseUrl?: string;
  onComplete?: () => void;
}

export interface QuizAudioController {
  playTimerTickLoop: () => void;
  playClip: (url: string, onEnd?: () => void) => void;
  playSequence: (urls: ReadonlyArray<string>, onComplete?: () => void) => void;
  startAudioFirstQuestion: (options: StartAudioFirstOptions) => void;
  playAnswerEvaluation: (options: AnswerEvaluationOptions) => void;
  pickRandomPraise: () => string;
  stopAll: () => void;
}

function resetAudioElement(el: HTMLAudioElement | null): void {
  if (!el) return;
  try {
    el.onended = null;
    el.onerror = null;
    el.loop = false;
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
  // قناة صوتية واحدة فقط لضمان Max Active Voices = 1 في جميع الأوقات
  let activeEl: HTMLAudioElement | null = null;
  let sequenceId = 0;
  let lastPraiseIdx = -1;

  const stopActiveOnly = () => {
    resetAudioElement(activeEl);
    activeEl = null;
  };

  const stopAll = () => {
    sequenceId += 1;
    stopActiveOnly();
  };

  const pickRandomPraise = (): string => {
    let idx = Math.floor(Math.random() * MATH_RANDOM_PRAISE_POOL.length);
    if (idx === lastPraiseIdx && MATH_RANDOM_PRAISE_POOL.length > 1) {
      idx = (idx + 1) % MATH_RANDOM_PRAISE_POOL.length;
    }
    lastPraiseIdx = idx;
    return MATH_RANDOM_PRAISE_POOL[idx];
  };

  const playTimerTickLoop = () => {
    stopAll();
    if (typeof Audio === 'undefined') return;
    const el = new Audio(QUIZ_SFX.timerTick);
    el.preload = 'auto';
    el.loop = true;
    el.volume = 0.85;
    activeEl = el;
    safePlay(el);
  };

  const playSequenceInternal = (
    mySeq: number,
    urls: ReadonlyArray<string>,
    onComplete?: () => void,
  ) => {
    if (urls.length === 0 || typeof Audio === 'undefined') {
      if (sequenceId === mySeq) {
        onComplete?.();
      }
      return;
    }

    const runStep = (idx: number) => {
      if (sequenceId !== mySeq) return;
      if (idx >= urls.length) {
        onComplete?.();
        return;
      }
      stopActiveOnly();
      const el = new Audio(urls[idx]);
      el.preload = 'auto';
      el.loop = false;
      el.volume = 1.0;
      activeEl = el;

      let settled = false;
      const advance = () => {
        if (settled || sequenceId !== mySeq) return;
        settled = true;
        runStep(idx + 1);
      };
      el.onended = advance;
      el.onerror = advance;
      safePlay(el, advance);
    };

    runStep(0);
  };

  const playClip = (url: string, onEnd?: () => void) => {
    stopAll();
    const mySeq = sequenceId;
    playSequenceInternal(mySeq, [url], onEnd);
  };

  const playSequence = (urls: ReadonlyArray<string>, onComplete?: () => void) => {
    stopAll();
    const mySeq = sequenceId;
    playSequenceInternal(mySeq, urls, onComplete);
  };

  const startAudioFirstQuestion = ({
    questionUrls,
    onReadingStart,
    onQuestionEnded,
    onTimerStart,
  }: StartAudioFirstOptions) => {
    stopAll();
    const mySeq = sequenceId;
    onReadingStart?.();

    // المرحلة 1: قراءة السؤال والتعليمة (التكتكة صامتة والمؤقت مجمّد عند 25)
    playSequenceInternal(mySeq, questionUrls, () => {
      if (sequenceId !== mySeq) return;
      onQuestionEnded?.();

      // المرحلة 2: إشارة البدء السريعة ثم انطلاق مؤقت 25 ثانية + التكتكة (loop)
      playSequenceInternal(mySeq, [QUIZ_SFX.startCue], () => {
        if (sequenceId !== mySeq) return;
        onTimerStart();
        // تشغيل التكتكة في نفس السلسلة بدون إبطالها
        stopActiveOnly();
        if (typeof Audio !== 'undefined') {
          const tickEl = new Audio(QUIZ_SFX.timerTick);
          tickEl.preload = 'auto';
          tickEl.loop = true;
          tickEl.volume = 0.85;
          activeEl = tickEl;
          safePlay(tickEl);
        }
      });
    });
  };

  const playAnswerEvaluation = ({
    isCorrect,
    resultVoiceUrl = QUIZ_SFX.mathResultReveal,
    praiseUrl,
    onComplete,
  }: AnswerEvaluationOptions) => {
    // المرحلة 3: إيقاف التكتكة فوراً ثم قراءة النتيجة ثم الجرس+التشجيع أو أعد المحاولة
    stopAll();
    const mySeq = sequenceId;
    const chain = isCorrect
      ? [resultVoiceUrl, QUIZ_SFX.bellReveal, praiseUrl ?? pickRandomPraise()]
      : [resultVoiceUrl, QUIZ_SFX.tryAgain];
    playSequenceInternal(mySeq, chain, onComplete);
  };

  return {
    playTimerTickLoop,
    playClip,
    playSequence,
    startAudioFirstQuestion,
    playAnswerEvaluation,
    pickRandomPraise,
    stopAll,
  };
}
