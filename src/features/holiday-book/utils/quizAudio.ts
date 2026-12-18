/**
 * محرك الصوت البشري الموحد فائق الدقة (Exact Audio/Visual Sync & Decoupled Timer).
 * - قناة صوتية واحدة فقط نشطة في كل لحظة (Max Active Voices = 1).
 * - شريط تكتكة محايد ونقي 100% (timer_tick_pure.mp3) خالٍ تماماً من أي كلام بشري مدمج.
 * - التنبيهات الصوتية للوقت منفصلة ومزامنة حصرياً مع رقم العداد الظاهر على الشاشة:
 *   * عند وصول العداد إلى 10 تماماً -> voice_remaining_10s.mp3 ثم استئناف التكتكة المحايدة.
 *   * عند وصول العداد إلى 5 تماماً  -> voice_remaining_5s.mp3 ثم استئناف التكتكة المحايدة.
 * - تفاعل لحظي عند الضغط: إيقاف فوري -> نطق اسم الخيار المضغوط -> جرس الكشف -> تشجيع أو إعادة محاولة.
 */

export const QUIZ_AUDIO_BASE = '/audio/quiz';

export const UNIVERSAL_TIMER_SECONDS = 25;

export const QUIZ_SFX = {
  timerTickPure: `${QUIZ_AUDIO_BASE}/timer_tick_pure.mp3`,
  timerTick: `${QUIZ_AUDIO_BASE}/timer_tick_pure.mp3`,
  remaining10s: `${QUIZ_AUDIO_BASE}/voice_remaining_10s.mp3`,
  remaining5s: `${QUIZ_AUDIO_BASE}/voice_remaining_5s.mp3`,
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
  specialStudent: `${QUIZ_AUDIO_BASE}/praise_special_student.mp3`,
  mashallah: `${QUIZ_AUDIO_BASE}/praise_mashallah.mp3`,
  veryGood: `${QUIZ_AUDIO_BASE}/praise_very_good.mp3`,
  superheroes: `${QUIZ_AUDIO_BASE}/praise_superheroes.mp3`,
} as const;

export const MATH_RANDOM_PRAISE_POOL: ReadonlyArray<string> = [
  QUIZ_PRAISE.hero,
  QUIZ_PRAISE.bravo,
  QUIZ_PRAISE.amazing,
  QUIZ_PRAISE.creative,
  QUIZ_PRAISE.excellent,
  QUIZ_PRAISE.specialStudent,
  QUIZ_PRAISE.mashallah,
  QUIZ_PRAISE.veryGood,
  QUIZ_PRAISE.superheroes,
];

export type AudioQuestionPhase = 'reading' | 'answering' | 'revealed';

export interface StartAudioFirstOptions {
  questionUrls: ReadonlyArray<string>;
  onReadingStart?: () => void;
  onQuestionEnded?: () => void;
  onTimerStart: () => void;
  /**
   * جسر المرحلة 1 (اختياري): يُستدعى بعد انتهاء تسلسل questionUrls وقبل إطلاق
   * إشارة البدء، مع بقاء قفل القراءة (isReadingLocked === true) والمؤقت مجمّداً
   * عند 25 والتكتكة صامتة. يُتيح لصفحة الدرس نطق نصّ السؤال الخاص (TTS) بصوت هادئ
   * قبل المرحلة 2. يعود بـ void أو Promise يُنهيها صفحة الدرس (مع مهلة أمان).
   */
  onPhase1AudioEnded?: () => void | Promise<void>;
  /**
   * تقرير نتيجة كل خطوة من تسلسل السؤال (questionUrls):
   * ok=true عند انتهاء المقطع بنجاح (onended)، و ok=false عند الفشل
   * (onerror/404/رفض المتصفح للتشغيل). يُتيح لصفحة الدرس تفعيل الجسر الصوتي
   * الاحتياطي (TTS عبر onPhase1AudioEnded) فقط إذا فشل مقطع السؤال البشري فعلاً.
   * يُستدعى قبل onComplete وعند كل خطوة.
   */
  onQuestionStepOutcome?: (index: number, ok: boolean) => void;
}

export interface AnswerEvaluationOptions {
  isCorrect: boolean;
  /** صوت الخيار الذي ضغط عليه الطفل (يُنطق فوراً عند الضغط قبل الجرس والتقييم) */
  tappedOptionVoiceUrl?: string;
  /** صوت كشف النتيجة (يُستخدم في الرياضيات أو عند انتهاء الوقت) */
  resultVoiceUrl?: string;
  praiseUrl?: string;
  onComplete?: () => void;
}

export interface QuizAudioController {
  isReadingLocked: () => boolean;
  playTimerTickLoop: () => void;
  notifyTimerSecond: (remainingSeconds: number) => void;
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
  // قناة صوتية واحدة فقط نشطة في كل لحظة لضمان Max Active Voices = 1
  let activeEl: HTMLAudioElement | null = null;
  let sequenceId = 0;
  let answeringSeqId: number | null = null;
  let readingLockSeqId: number | null = null;
  let lastPraiseIdx = -1;

  const isReadingLocked = () =>
    readingLockSeqId !== null && readingLockSeqId === sequenceId;

  const stopActiveOnly = () => {
    resetAudioElement(activeEl);
    activeEl = null;
  };

  const stopAll = () => {
    sequenceId += 1;
    answeringSeqId = null;
    readingLockSeqId = null;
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

  const startPureTickOnCurrentSeq = (expectedSeq: number) => {
    if (sequenceId !== expectedSeq || answeringSeqId !== expectedSeq) return;
    stopActiveOnly();
    if (typeof Audio === 'undefined') return;
    const tickEl = new Audio(QUIZ_SFX.timerTickPure);
    tickEl.preload = 'auto';
    tickEl.loop = true;
    tickEl.volume = 0.85;
    activeEl = tickEl;
    safePlay(tickEl);
  };

  const playTimerTickLoop = () => {
    stopAll();
    const mySeq = sequenceId;
    answeringSeqId = mySeq;
    startPureTickOnCurrentSeq(mySeq);
  };

  /**
   * يُستدعى عند كل ثانية من العداد الرقمي الظاهر على الشاشة:
   * - عند 25..11: تكتكة محايدة فقط.
   * - حصرياً عند remainingSeconds === 10: يُشغّل voice_remaining_10s.mp3 ثم يستأنف التكتكة.
   * - حصرياً عند remainingSeconds === 5: يُشغّل voice_remaining_5s.mp3 ثم يستأنف التكتكة.
   */
  const notifyTimerSecond = (remainingSeconds: number) => {
    if (answeringSeqId === null || answeringSeqId !== sequenceId) return;
    const cueUrl =
      remainingSeconds === 10
        ? QUIZ_SFX.remaining10s
        : remainingSeconds === 5
          ? QUIZ_SFX.remaining5s
          : null;
    if (!cueUrl || typeof Audio === 'undefined') return;

    const mySeq = sequenceId;
    stopActiveOnly();
    const cueEl = new Audio(cueUrl);
    cueEl.preload = 'auto';
    cueEl.loop = false;
    cueEl.volume = 1.0;
    activeEl = cueEl;

    let resumed = false;
    const resumeTick = () => {
      if (resumed || sequenceId !== mySeq || answeringSeqId !== mySeq) return;
      resumed = true;
      startPureTickOnCurrentSeq(mySeq);
    };
    cueEl.onended = resumeTick;
    cueEl.onerror = resumeTick;
    safePlay(cueEl, resumeTick);
  };

  const playSequenceInternal = (
    mySeq: number,
    urls: ReadonlyArray<string>,
    onComplete?: () => void,
    onStepOutcome?: (index: number, ok: boolean) => void,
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
      const advance = (ok: boolean) => {
        if (settled || sequenceId !== mySeq) return;
        settled = true;
        onStepOutcome?.(idx, ok);
        runStep(idx + 1);
      };
      el.onended = () => advance(true);
      el.onerror = () => advance(false);
      safePlay(el, () => advance(false));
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
    onPhase1AudioEnded,
    onQuestionStepOutcome,
    onTimerStart,
  }: StartAudioFirstOptions) => {
    // حماية الصوت من الانقطاع أو التكرار (Debounce / Playback Lock أثناء قراءة السؤال)
    if (isReadingLocked()) {
      return;
    }

    stopAll();
    const mySeq = sequenceId;
    readingLockSeqId = mySeq;
    onReadingStart?.();

    // المرحلة 1: قراءة السؤال والخيارات بالكامل دون أي انقطاع (المؤقت مجمّد عند 25 والتكتكة صامتة)
    playSequenceInternal(mySeq, questionUrls, () => {
      if (sequenceId !== mySeq) return;
      const beginPhase2 = () => {
        // حماية من أي انقطاع/إيقاف أثناء الجسر: لا نتابع إلا ما دام التسلسل حياً
        if (sequenceId !== mySeq) return;
        readingLockSeqId = null;
        onQuestionEnded?.();

        // المرحلة 2: إشارة البدء السريعة ثم انطلاق مؤقت 25 ثانية + التكتكة المحايدة النقية
        playSequenceInternal(mySeq, [QUIZ_SFX.startCue], () => {
          if (sequenceId !== mySeq) return;
          answeringSeqId = mySeq;
          onTimerStart();
          startPureTickOnCurrentSeq(mySeq);
        });
      };

      // جسر المرحلة 1 (اختياري): نطق السؤال الخاص (TTS) مع بقاء القفل والمؤقت مجمّدين
      if (onPhase1AudioEnded) {
        Promise.resolve()
          .then(onPhase1AudioEnded)
          .then(beginPhase2)
          .catch(beginPhase2);
        return;
      }
      beginPhase2();
    }, onQuestionStepOutcome);
  };

  const playAnswerEvaluation = ({
    isCorrect,
    tappedOptionVoiceUrl,
    resultVoiceUrl,
    praiseUrl,
    onComplete,
  }: AnswerEvaluationOptions) => {
    // إيقاف فوري للتكتكة وأي صوت سابق
    stopAll();
    const mySeq = sequenceId;

    let chain: string[];
    if (tappedOptionVoiceUrl) {
      // ضغط الطفل على خيار: ينطق اسم الخيار المضغوط فوراً -> جرس الكشف -> تشجيع أو إعادة محاولة
      chain = isCorrect
        ? [tappedOptionVoiceUrl, QUIZ_SFX.bellReveal, praiseUrl ?? pickRandomPraise()]
        : [tappedOptionVoiceUrl, QUIZ_SFX.bellReveal, QUIZ_SFX.tryAgain];
    } else {
      // تقييم الرياضيات أو انتهاء الوقت
      const revealUrl = resultVoiceUrl ?? QUIZ_SFX.mathResultReveal;
      chain = isCorrect
        ? [revealUrl, QUIZ_SFX.bellReveal, praiseUrl ?? pickRandomPraise()]
        : [revealUrl, QUIZ_SFX.bellReveal, QUIZ_SFX.tryAgain];
    }

    playSequenceInternal(mySeq, chain, onComplete);
  };

  return {
    isReadingLocked,
    playTimerTickLoop,
    notifyTimerSecond,
    playClip,
    playSequence,
    startAudioFirstQuestion,
    playAnswerEvaluation,
    pickRandomPraise,
    stopAll,
  };
}
