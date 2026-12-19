import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Gamepad2,
  History,
  ImagePlus,
  Lock,
  Pencil,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Volume2,
  X,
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
import {
  deleteHolidayBookAsset,
  EMPTY_HOLIDAY_BOOK_OVERLAY,
  getAdminHolidayBookActivities,
  hideHolidayBookActivity,
  reorderHolidayBookActivities,
  restoreHolidayBookActivity,
  uploadHolidayBookAsset,
  type HolidayBookAssetItem,
  type HolidayBookOverlayState,
} from '../api/holidayBookApi';
import { useArabicSpeech } from '../hooks/useArabicSpeech';
import { useFirstYearGuard } from '../hooks/useFirstYearGuard';
import {
  formatLatinNumber,
  formatLatinRatio,
  formatLatinTime,
} from '../utils/latinDigits';
import { vocalizeKidsDisplayText } from '../utils/displayTashkeel';
import { questionMp3Url } from '../utils/holidayBookAudio';
import {
  createQuizAudioController,
  QUIZ_PRAISE,
  QUIZ_SFX,
  UNIVERSAL_TIMER_SECONDS,
  type AudioQuestionPhase,
  type QuizAudioController,
} from '../utils/quizAudio';

const MATH_QUESTION_TIMER_SECONDS = UNIVERSAL_TIMER_SECONDS;
const HOLIDAY_CONFETTI_PIECES = ['🎉', '⭐', '🌟', '✨', '🎈', '🎊', '🏆', '💫'];

export interface HolidayBookPageProps {
  mode?: 'parent' | 'admin';
}

type BookView = 'toc' | 'quiz' | 'result' | 'maze' | 'words' | 'sort';

type ConfirmDialogState =
  | { kind: 'hide'; activityId: string; title: string }
  | { kind: 'restore'; activityId: string; resetAssets: boolean; title: string }
  | { kind: 'delete_asset'; assetId: number; name: string }
  | null;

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

function extractApiErrorMessage(err: unknown, fallback: string): string {
  const maybeErr = err as {
    response?: {
      data?: {
        message?: string;
        errors?: Record<string, string[]>;
      };
    };
  };
  const errors = maybeErr.response?.data?.errors;
  if (errors) {
    const firstKey = Object.keys(errors)[0];
    if (firstKey && Array.isArray(errors[firstKey]) && errors[firstKey][0]) {
      return errors[firstKey][0];
    }
  }
  return maybeErr.response?.data?.message || fallback;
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

interface ActivityAttachmentsProps {
  assets: HolidayBookAssetItem[];
  canDelete: boolean;
  onRequestDelete: (asset: HolidayBookAssetItem) => void;
}

function ActivityAttachments({
  assets,
  canDelete,
  onRequestDelete,
}: ActivityAttachmentsProps) {
  if (assets.length === 0) return null;

  const images = assets.filter((a) => a.type === 'image');
  const pdfs = assets.filter((a) => a.type === 'pdf');

  return (
    <div
      data-testid="holiday-activity-attachments"
      className="space-y-3 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/40 p-3"
    >
      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative bg-white dark:bg-slate-800 rounded-2xl p-2 border border-slate-200 dark:border-slate-700 space-y-1.5"
            >
              <img
                src={img.url}
                alt={img.original_name}
                data-testid="holiday-activity-image"
                className="w-full max-h-56 object-contain rounded-xl bg-slate-50 dark:bg-slate-900"
              />
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">
                  {img.original_name}
                </span>
                {canDelete && (
                  <button
                    type="button"
                    data-testid={`btn-delete-asset-${img.id}`}
                    onClick={() => onRequestDelete(img)}
                    className="text-rose-600 hover:text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pdfs.length > 0 && (
        <div className="space-y-2">
          {pdfs.map((pdf) => (
            <div
              key={pdf.id}
              className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700"
            >
              <a
                href={pdf.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="holiday-activity-pdf"
                className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:underline min-w-0"
              >
                <FileText className="w-4 h-4 shrink-0 text-rose-600" />
                <span className="truncate">{pdf.original_name}</span>
              </a>
              {canDelete && (
                <button
                  type="button"
                  data-testid={`btn-delete-asset-${pdf.id}`}
                  onClick={() => onRequestDelete(pdf)}
                  className="text-rose-600 hover:text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              )}
            </div>
          ))}
        </div>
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

function TtsControl({ supported, speaking, onListen }: TtsControlProps) {
  if (!supported) {
    return (
      <p
        data-testid="holiday-tts-unsupported"
        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center"
      >
        الصَّوْتُ غَيْرُ مُتَاحٍ عَلَى هَذَا الْجِهَازِ
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <button
        type="button"
        disabled={speaking}
        aria-busy={speaking}
        data-testid="holiday-tts-btn"
        aria-label={speaking ? 'جَارٍ الِاسْتِمَاعُ إِلَى السُّؤَالِ' : 'اِسْتَمِعْ إِلَى نَصِّ النَّشَاطِ وَالْخِيَارَاتِ'}
        onClick={() => {
          if (!speaking) onListen();
        }}
        className={`min-h-[48px] px-5 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 transition-colors shadow-xs ${
          speaking
            ? 'bg-violet-600 text-white cursor-not-allowed ring-2 ring-violet-300'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
        }`}
      >
        <Volume2 className={`w-4 h-4 shrink-0 ${speaking ? 'animate-bounce' : ''}`} />
        {speaking ? (
          <span data-testid="listen-active-badge">جَارٍ الِاسْتِمَاعُ...</span>
        ) : (
          <span>اِسْتَمِعْ</span>
        )}
      </button>
    </div>
  );
}

export default function HolidayBookPage({ mode }: HolidayBookPageProps = {}) {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const guard = useFirstYearGuard(childId);
  const tts = useArabicSpeech();

  // Admin editor tools are strictly locked to admin role AND admin mode
  const isAdminMode = (mode ?? (guard.mode === 'admin' ? 'admin' : 'parent')) === 'admin' && guard.mode === 'admin';
  const [previewAsParent, setPreviewAsParent] = useState(false);
  const showAdminTools = isAdminMode && !previewAsParent;

  // Server overlay state (applied non-destructively above HOLIDAY_ACTIVITIES)
  const [overlay, setOverlay] = useState<HolidayBookOverlayState>(EMPTY_HOLIDAY_BOOK_OVERLAY);
  const [editorPanelOpen, setEditorPanelOpen] = useState(false);
  const [reorderPanelOpen, setReorderPanelOpen] = useState(false);
  const [editorLessonKey, setEditorLessonKey] = useState<string>(HOLIDAY_LESSONS[0]?.id ?? 'compare');
  const [selectedEditActivityId, setSelectedEditActivityId] = useState<string>(
    HOLIDAY_ACTIVITIES[0]?.id ?? 'cmp-1',
  );
  const [reorderDraft, setReorderDraft] = useState<string[]>([]);
  const [busyAction, setBusyAction] = useState(false);
  const [editorBanner, setEditorBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const [view, setView] = useState<BookView>('toc');
  const [stars, setStars] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Quiz state
  const [selectedLesson, setSelectedLesson] = useState<HolidayLesson | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [locked, setLocked] = useState(false);
  const [mathTimerLeft, setMathTimerLeft] = useState(MATH_QUESTION_TIMER_SECONDS);
  const [mathAudioPhase, setMathAudioPhase] = useState<AudioQuestionPhase>('reading');
  const [showMathConfetti, setShowMathConfetti] = useState(false);

  const mathAudioRef = useRef<QuizAudioController | null>(null);
  if (!mathAudioRef.current) {
    mathAudioRef.current = createQuizAudioController();
  }
  const mathIntervalRef = useRef<number | null>(null);
  // مهلة انتهاء العدّاد الزمني (ختم زمني): يُحسب المتبقي منها عند كل نبضة — لا يعتمد على
  // تراكم النبضات، فيبقى دقيقًا حتى لو خنق المتصفّح interval أثناء خمول التبويب.
  const mathTimerEndRef = useRef<number | null>(null);
  // جولة رياضيات كانت جارية عند إخفاء التبويب → تُستأنف من البداية عند العودة.
  const resumeMathRoundOnVisibleRef = useRef(false);
  // فشل تحميل/تشغيل MP3 السؤال في الدورة الحالية → يُفعّل fallback TTS في جسر المرحلة 1.
  const questionMp3FailedRef = useRef(false);
  // أحدث سؤال معروض: يقرأه startHolidayMathRound (useCallback ثابت) فيبقى على القيمة الحية.
  const currentQuestionRef = useRef<HolidayActivity | null>(null);

  const clearMathInterval = useCallback(() => {
    if (mathIntervalRef.current !== null) {
      window.clearTimeout(mathIntervalRef.current);
      mathIntervalRef.current = null;
    }
    mathTimerEndRef.current = null;
  }, []);

  const isMathLesson = selectedLesson?.subject === 'الرياضيات';
  const isHolidayReadingLocked =
    (isMathLesson && mathAudioPhase === 'reading') || (!isMathLesson && tts.speaking);

  const startHolidayMathRound = useCallback(
    (forceRestart: boolean) => {
      if (!forceRestart && mathAudioRef.current?.isReadingLocked()) {
        return;
      }
      clearMathInterval();
      if (forceRestart) {
        tts.stop();
        mathAudioRef.current?.stopAll();
      }
      setMathAudioPhase('reading');
      setMathTimerLeft(MATH_QUESTION_TIMER_SECONDS);

      // مسار ملف السؤال البشري من المصدر الموحّد (holidayBookAudio.ts):
      // /audio/holiday-book/questions/q_<lessonKey>_<nn>.mp3 (nn = id.split("-")[-1]).
      // يُقرأ من ref لأن useCallback ثابت — القراءة المباشرة تثبّت قيمة currentQuestion القديمة.
      const q = currentQuestionRef.current;
      const questionUrl = q ? questionMp3Url(q) : undefined;
      questionMp3FailedRef.current = false;

      mathAudioRef.current?.startAudioFirstQuestion({
        questionUrls: [QUIZ_SFX.mathInstruction, questionUrl].filter((u): u is string => Boolean(u)),
        onReadingStart: () => {
          setMathAudioPhase('reading');
          setMathTimerLeft(MATH_QUESTION_TIMER_SECONDS);
        },
        onTimerStart: () => {
          setMathAudioPhase('answering');
          setMathTimerLeft(MATH_QUESTION_TIMER_SECONDS);
          clearMathInterval();
          // ختم زمني: بدء العدّاد الزمني بدلاً من setInterval التراكمي
          mathTimerEndRef.current = Date.now() + MATH_QUESTION_TIMER_SECONDS * 1000;
          const tick = () => {
            const deadline = mathTimerEndRef.current;
            if (deadline === null) return;
            const remaining = Math.max(0, deadline - Date.now());
            const seconds = Math.ceil(remaining / 1000);
            setMathTimerLeft(seconds);
            if (seconds > 0) {
              // عند آخر ثانية (المتبقي ≤ 1000ms) نضبط النبضة على المتبقي بالضبط لتصل 0 في موعدها.
              mathIntervalRef.current = window.setTimeout(tick, Math.min(1000, remaining));
            } else {
              clearMathInterval();
              setMathAudioPhase('revealed');
              mathAudioRef.current?.playAnswerEvaluation({
                isCorrect: false,
                resultVoiceUrl: QUIZ_SFX.mathResultReveal,
              });
              setFeedback({ ok: false, text: 'اِنْتَهَى الْوَقْتُ! أَعِدِ الْمُحَاوَلَةَ يَا بَطَلُ.' });
            }
          };
          mathIntervalRef.current = window.setTimeout(tick, 1000);
        },
        // تقرير نتيجة كل خطوة من تسلسل السؤال: index 0 = math_instruction، index 1 = MP3 السؤال.
        onQuestionStepOutcome: (index, ok) => {
          if (index === 1) questionMp3FailedRef.current = !ok;
        },
        // جسر المرحلة 1 (بعد صوتيات السؤال وقبل start_cue): عند فشل MP3 السؤال فقط
        // يُقرأ الصياغة القابلة للسّمع (spoken ?? question) عبر TTS، بسقّين زمنيين:
        //  - سقف بدء 1500ms: إن لم يبدأ المحرّك (مسارات early-return: لا محرّك/صوت)
        //    يُطلَق start_cue دون إلغاء — لم يبدأ الكلام أصلاً.
        //  - سقف نهاية أمان 20s: ما دام الكلام جارياً، يُلغى speechSynthesis.cancel() أولًا
        //    ثم يُطلَق — لا يُطلَق start_cue أبدًا أثناء كلام جارٍ.
        onPhase1AudioEnded: () => {
          const question = currentQuestionRef.current;
          if (!questionMp3FailedRef.current || !question) return undefined;
          return new Promise<void>((resolve) => {
            let released = false;
            let startTimer: number | null = null;
            let endTimer: number | null = null;
            const release = () => {
              if (released) return;
              released = true;
              if (startTimer !== null) window.clearTimeout(startTimer);
              if (endTimer !== null) window.clearTimeout(endTimer);
              resolve();
            };
            startTimer = window.setTimeout(release, 1500);
            tts.speakPrompt(question.spoken ?? question.question, {
              onstart: () => {
                if (released) return;
                if (startTimer !== null) window.clearTimeout(startTimer);
                startTimer = null;
                endTimer = window.setTimeout(() => {
                  // سقف نهاية الأمان: أوقف الكلام الجاري أولًا ثم اُطلِق.
                  window.speechSynthesis.cancel();
                  release();
                }, 20_000);
              },
              onend: () => {
                release();
              },
            });
          });
        },
      });
    },
    [clearMathInterval, tts.speakPrompt, tts.stop],
  );

  // سياسة التجاهل (قرار 3): الضغط على «استمع» أثناء دورة جارية يُتجاهَل (الحارس أعلاه)
  // — لا دورة جديدة ولا تداخل؛ إعادة التشغيل من السؤال التالي أو دورة جديدة فقط.
  const handleMathListenButton = useCallback(() => {
    if (locked || mathAudioPhase === 'reading' || mathAudioRef.current?.isReadingLocked()) {
      return;
    }
    clearMathInterval();
    tts.stop();
    mathAudioRef.current?.stopAll();
    startHolidayMathRound(false);
  }, [clearMathInterval, locked, mathAudioPhase, startHolidayMathRound, tts.stop]);

  // Add-activity state
  const [addCount, setAddCount] = useState(0);
  // Multi-select state
  const [multiPicked, setMultiPicked] = useState<number[]>([]);

  // Maze state (سليم والماء — إعادة للبداية بعد 3 محاولات خاطئة فقط)
  const [mazePos, setMazePos] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  const [mazeSteps, setMazeSteps] = useState(0);
  const [mazeMistakes, setMazeMistakes] = useState(0);
  const [mazeMessage, setMazeMessage] = useState<string | null>(null);
  const [mazeWon, setMazeWon] = useState(false);

  // Words state
  const [wordIdx, setWordIdx] = useState(0);
  const [wordInput, setWordInput] = useState('');
  const [wordFeedback, setWordFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Sort scenes state
  const [sortDone, setSortDone] = useState<Record<number, boolean>>({});

  const timerRef = useRef<number | null>(null);

  // Sync overlay from initial guard payload
  useEffect(() => {
    setOverlay(guard.initialOverlay);
  }, [guard.initialOverlay]);

  // Refresh live admin overlay state on mount when in admin mode
  useEffect(() => {
    if (!isAdminMode || guard.status !== 'allowed' || !guard.childIdNum) return;
    let cancelled = false;
    getAdminHolidayBookActivities(guard.childIdNum)
      .then((fresh) => {
        if (!cancelled) setOverlay(fresh);
      })
      .catch(() => {
        // Keep initialOverlay from materials endpoint
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminMode, guard.status, guard.childIdNum]);

  const hiddenSet = useMemo(() => new Set(overlay.hidden_activity_ids), [overlay.hidden_activity_ids]);
  const modifiedSet = useMemo(() => new Set(overlay.modified_activity_ids), [overlay.modified_activity_ids]);

  const getOrderedLessonActivities = useCallback(
    (lessonKey: string, includeHidden: boolean): HolidayActivity[] => {
      const base = HOLIDAY_ACTIVITIES.filter((a) => a.lessonKey === lessonKey);
      const customOrder = overlay.lesson_orders[lessonKey];
      let ordered = base;
      if (Array.isArray(customOrder) && customOrder.length > 0) {
        const orderIndex = new Map<string, number>();
        customOrder.forEach((id, idx) => orderIndex.set(id, idx));
        ordered = [...base].sort((a, b) => {
          const ia = orderIndex.has(a.id) ? (orderIndex.get(a.id) as number) : 9999;
          const ib = orderIndex.has(b.id) ? (orderIndex.get(b.id) as number) : 9999;
          return ia - ib;
        });
      }
      return includeHidden ? ordered : ordered.filter((a) => !hiddenSet.has(a.id));
    },
    [hiddenSet, overlay.lesson_orders],
  );

  // Active quiz questions reactively derived from selectedLesson + overlay
  const questions = useMemo(() => {
    if (!selectedLesson) return [];
    const lessonQs = getOrderedLessonActivities(selectedLesson.id, false);
    return lessonQs;
  }, [selectedLesson, getOrderedLessonActivities]);

  // Keep qIndex in bounds if admin hides the last question
  useEffect(() => {
    if (view === 'quiz' && questions.length > 0 && qIndex >= questions.length) {
      setQIndex(Math.max(0, questions.length - 1));
    }
  }, [view, questions.length, qIndex]);

  const currentQuestion = questions[qIndex] ?? null;
  // مزامنة ref بأحدث سؤال حتى تقرأ startHolidayMathRound (useCallback ثابت) القيمة الحية.
  currentQuestionRef.current = currentQuestion;

  // Target activity ID for admin toolbar actions
  const activeTargetActivityId =
    view === 'quiz' && currentQuestion ? currentQuestion.id : selectedEditActivityId;

  const activeTargetLessonKey =
    view === 'quiz' && selectedLesson ? selectedLesson.id : editorLessonKey;

  const editorLessonActivities = useMemo(
    () => getOrderedLessonActivities(activeTargetLessonKey, true),
    [activeTargetLessonKey, getOrderedLessonActivities],
  );

  // Ensure selectedEditActivityId belongs to activeTargetLessonKey when switching lessons in editor panel
  useEffect(() => {
    if (view !== 'quiz' && editorLessonActivities.length > 0) {
      const exists = editorLessonActivities.some((a) => a.id === selectedEditActivityId);
      if (!exists) {
        setSelectedEditActivityId(editorLessonActivities[0].id);
      }
    }
  }, [view, editorLessonActivities, selectedEditActivityId]);

  // Stop speech & human audio automatically on activity/view change or unmount
  useEffect(() => {
    tts.stop();
    clearMathInterval();
    mathAudioRef.current?.stopAll();
  }, [view, qIndex, wordIdx, selectedLesson, tts.stop, clearMathInterval]);

  useEffect(() => {
    return () => {
      clearMathInterval();
      mathAudioRef.current?.stopAll();
    };
  }, [clearMathInterval]);

  // إطلاق التنبيه الصوتي (10 ثوانٍ / 5 ثوانٍ) فقط بعد رسم الرقم المطابق فعلياً في DOM الشاشة
  useEffect(() => {
    if (
      view === 'quiz' &&
      isMathLesson &&
      mathAudioPhase === 'answering' &&
      !locked &&
      (mathTimerLeft === 10 || mathTimerLeft === 5)
    ) {
      mathAudioRef.current?.notifyTimerSecond(mathTimerLeft);
    }
  }, [view, isMathLesson, mathAudioPhase, mathTimerLeft, locked]);
  useEffect(() => {
    if (view !== 'quiz' || !isMathLesson || !currentQuestion) {
      clearMathInterval();
      return undefined;
    }

    setShowMathConfetti(false);
    resumeMathRoundOnVisibleRef.current = false;
    startHolidayMathRound(true);

    return () => {
      tts.stop();
      clearMathInterval();
      mathAudioRef.current?.stopAll();
    };
  }, [view, isMathLesson, currentQuestion?.id, qIndex, clearMathInterval, startHolidayMathRound, tts.stop]);

  // إخفاء التبويب (visibilitychange): أوقف كل صوت (MP3 + TTS) وعدّادات السؤال فورًا
  // — لا صوت يستمر في الخلفية ولا Tick/Cue فوقه. عند العودة تُستأنف جولة الرياضيات
  // الجارية من البداية (قراءة نظيفة + مؤقّت 25s كامل + صوت واحد فقط).
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        // تُستأنف الجولة فقط إن كانت نشطة (قراءة أو عدّ تنازلي) — لا استئناف بعد الكشف.
        const roundActive = mathAudioPhase === 'reading' || mathAudioPhase === 'answering';
        resumeMathRoundOnVisibleRef.current =
          view === 'quiz' && isMathLesson && roundActive && Boolean(currentQuestionRef.current) && !locked;
        clearMathInterval();
        tts.stop();
        mathAudioRef.current?.stopAll();
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return;
      }

      if (resumeMathRoundOnVisibleRef.current) {
        resumeMathRoundOnVisibleRef.current = false;
        if (view === 'quiz' && isMathLesson && currentQuestionRef.current && !locked) {
          startHolidayMathRound(true);
        }
      }
      if (view === 'quiz' && timerRef.current === null) {
        timerRef.current = window.setInterval(() => {
          setElapsedSeconds((prev) => prev + 1);
        }, 1000);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [view, isMathLesson, locked, mathAudioPhase, clearMathInterval, startHolidayMathRound, tts.stop]);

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
        setMazeMistakes(0);
        setMazeMessage(null);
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

      const list = getOrderedLessonActivities(lesson.id, false);
      setSelectedLesson(lesson);
      setEditorLessonKey(lesson.id);
      setQIndex(0);
      setScore(0);
      setElapsedSeconds(0);
      initQuestionControls(list[0] ?? null);
      setView('quiz');
    },
    [getOrderedLessonActivities, guard.basePath, guard.childIdNum, initQuestionControls, navigate, tts],
  );

  const handleCorrectAnswer = useCallback(
    (explainText: string) => {
      if (locked || isHolidayReadingLocked) return;
      setLocked(true);
      setStars((prev) => prev + 1);
      setScore((prev) => Math.min(questions.length, prev + 1));
      if (isMathLesson) {
        clearMathInterval();
        setMathAudioPhase('revealed');
        setShowMathConfetti(true);
        mathAudioRef.current?.playAnswerEvaluation({
          isCorrect: true,
          resultVoiceUrl: QUIZ_SFX.mathResultReveal,
        });
      }
      setFeedback({
        ok: true,
        text: explainText
          ? `أَحْسَنْتَ يَا بَطَلُ! ${vocalizeKidsDisplayText(explainText)}`
          : 'أَحْسَنْتَ يَا بَطَلُ! إِجَابَةٌ صَحِيحَةٌ.',
      });
    },
    [clearMathInterval, isHolidayReadingLocked, isMathLesson, locked, questions.length],
  );

  const handleWrongAnswer = useCallback(() => {
    if (locked || isHolidayReadingLocked) return;
    if (isMathLesson) {
      clearMathInterval();
      setMathAudioPhase('revealed');
      mathAudioRef.current?.playAnswerEvaluation({
        isCorrect: false,
        resultVoiceUrl: QUIZ_SFX.mathResultReveal,
      });
    }
    setFeedback({ ok: false, text: 'أَعِدِ الْمُحَاوَلَةَ يَا بَطَلُ!' });
  }, [clearMathInterval, isHolidayReadingLocked, isMathLesson, locked]);

  const handleNextQuestion = () => {
    tts.stop();
    clearMathInterval();
    mathAudioRef.current?.stopAll();
    setShowMathConfetti(false);
    const nextIdx = qIndex + 1;
    if (nextIdx >= questions.length) {
      if (isMathLesson && score * 2 >= questions.length) {
        mathAudioRef.current?.playClip(QUIZ_PRAISE.superheroes);
      }
      setView('result');
      return;
    }
    setQIndex(nextIdx);
    initQuestionControls(questions[nextIdx] ?? null);
  };

  const handleSpeakCurrentQuestion = () => {
    if (!currentQuestion) return;
    // مسكvoz السؤال البشري عبر الخانة الصوتية الواحدة (Max Active Voices = 1) — التشغيل
    // يُوقف أي صوت جارٍ (تكتكة أو غيره) ويقرأ سؤال النشاط كاملاً بصوت بشري.
    tts.stop();
    mathAudioRef.current?.playClip(questionMp3Url(currentQuestion));
  };

  const moveMaze = (dir: 'up' | 'down' | 'left' | 'right') => {
    if (mazeWon) return;
    const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
    const dy = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
    const nx = mazePos.x + dx;
    const ny = mazePos.y + dy;
    const row = HOLIDAY_MAZE[ny];
    if (!row || row[nx] === '#') {
      const nextMistakes = mazeMistakes + 1;
      if (nextMistakes >= 3) {
        setMazePos({ x: 1, y: 1 });
        setMazeMistakes(0);
        setMazeMessage('حاول مرة أخرى. عُدنا إلى البداية بعد 3 محاولات.');
      } else {
        setMazeMistakes(nextMistakes);
        setMazeMessage('حاول مرة أخرى.');
      }
      return;
    }
    setMazeMessage(null);
    setMazePos({ x: nx, y: ny });
    setMazeSteps((s) => s + 1);
    if (nx === 9 && ny === 7) {
      setMazeWon(true);
      setStars((s) => s + 2);
    }
  };

  // Admin mutation handlers
  const handleFileSelected = async (file: File | null, type: 'image' | 'pdf') => {
    if (!file || !guard.childIdNum || !activeTargetActivityId) return;
    setBusyAction(true);
    setEditorBanner(null);
    try {
      const res = await uploadHolidayBookAsset(
        guard.childIdNum,
        activeTargetActivityId,
        file,
        type,
      );
      setOverlay(res.state);
      setEditorBanner({
        ok: true,
        text:
          type === 'image'
            ? `تمت إضافة الصورة إلى النشاط ${activeTargetActivityId} بنجاح.`
            : `تمت إضافة ملف PDF إلى النشاط ${activeTargetActivityId} بنجاح.`,
      });
    } catch (err) {
      setEditorBanner({
        ok: false,
        text: extractApiErrorMessage(err, 'تعذّر رفع الملف. تحقق من الصيغة والحجم.'),
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog || !guard.childIdNum) return;
    setBusyAction(true);
    setEditorBanner(null);
    try {
      if (confirmDialog.kind === 'hide') {
        const next = await hideHolidayBookActivity(guard.childIdNum, confirmDialog.activityId);
        setOverlay(next);
        setEditorBanner({
          ok: true,
          text: `تم إخفاء النشاط ${confirmDialog.activityId} عن ولي الأمر (المصدر الأصلي محفوظ).`,
        });
      } else if (confirmDialog.kind === 'restore') {
        const next = await restoreHolidayBookActivity(
          guard.childIdNum,
          confirmDialog.activityId,
          confirmDialog.resetAssets,
        );
        setOverlay(next);
        setEditorBanner({
          ok: true,
          text:
            confirmDialog.activityId === 'all'
              ? 'تمت استعادة كامل كراس العطلة إلى الأصل بنجاح.'
              : `تمت استعادة النشاط ${confirmDialog.activityId} بنجاح.`,
        });
      } else if (confirmDialog.kind === 'delete_asset') {
        const next = await deleteHolidayBookAsset(guard.childIdNum, confirmDialog.assetId);
        setOverlay(next);
        setEditorBanner({
          ok: true,
          text: `تم حذف المرفق «${confirmDialog.name}» بنجاح.`,
        });
      }
      setConfirmDialog(null);
    } catch (err) {
      setEditorBanner({
        ok: false,
        text: extractApiErrorMessage(err, 'تعذّر تنفيذ الإجراء المطلوب.'),
      });
    } finally {
      setBusyAction(false);
    }
  };

  const openReorderPanel = () => {
    const ids = editorLessonActivities.map((a) => a.id);
    setReorderDraft(ids);
    setReorderPanelOpen((prev) => !prev);
  };

  const moveDraftItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= reorderDraft.length) return;
    setReorderDraft((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleSaveReorder = async () => {
    if (!guard.childIdNum || reorderDraft.length === 0) return;
    setBusyAction(true);
    setEditorBanner(null);
    try {
      const next = await reorderHolidayBookActivities(
        guard.childIdNum,
        reorderDraft,
        activeTargetLessonKey,
      );
      setOverlay(next);
      setReorderPanelOpen(false);
      setEditorBanner({
        ok: true,
        text: 'تم حفظ الترتيب الجديد للأنشطة بنجاح.',
      });
    } catch (err) {
      setEditorBanner({
        ok: false,
        text: extractApiErrorMessage(err, 'تعذّر حفظ الترتيب الجديد.'),
      });
    } finally {
      setBusyAction(false);
    }
  };

  const lessonCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const lesson of HOLIDAY_LESSONS) {
      map[lesson.id] = getOrderedLessonActivities(lesson.id, false).length;
    }
    return map;
  }, [getOrderedLessonActivities]);

  const lessonHasModifications = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const a of HOLIDAY_ACTIVITIES) {
      if (modifiedSet.has(a.id) || hiddenSet.has(a.id)) {
        map[a.lessonKey] = true;
      }
    }
    for (const k of Object.keys(overlay.lesson_orders)) {
      if (overlay.lesson_orders[k]?.length > 0) {
        map[k] = true;
      }
    }
    return map;
  }, [hiddenSet, modifiedSet, overlay.lesson_orders]);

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
  const currentAssets = currentQuestion
    ? overlay.assets_by_activity[currentQuestion.id] ?? []
    : [];

  return (
    <div dir="rtl" className="space-y-5 pb-6" data-testid="holiday-book-page">
      {/* Hidden file inputs for admin upload only */}
      {showAdminTools && (
        <>
          <input
            ref={imageInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            data-testid="input-upload-image"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleFileSelected(file, 'image');
            }}
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            data-testid="input-upload-pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleFileSelected(file, 'pdf');
            }}
          />
        </>
      )}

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
            {isAdminMode && previewAsParent && (
              <button
                type="button"
                data-testid="btn-exit-parent-preview"
                onClick={() => setPreviewAsParent(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>العودة لوضع التعديل</span>
              </button>
            )}
            <span className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-extrabold inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <span dir="ltr">{formatLatinNumber(stars)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* ADMIN-ONLY TOOLBAR (Never rendered for parent/teacher or in previewAsParent) */}
      {showAdminTools && (
        <div
          data-testid="admin-editor-toolbar"
          className="bg-white dark:bg-slate-800 rounded-3xl p-4 border-2 border-indigo-200 dark:border-indigo-700/70 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-[11px] font-black">
                وضع معاينة وتعديل الإدارة
              </span>
              <span
                data-testid="modified-count-badge"
                className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-[11px] font-black"
              >
                أنشطة معدّلة: {formatLatinNumber(overlay.modified_count)}
              </span>
              {activeTargetActivityId && (
                <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300" dir="ltr">
                  [{activeTargetActivityId}]
                </span>
              )}
            </div>

            <Link
              to="/admin/holiday-book/audit"
              data-testid="link-holiday-audit"
              className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:underline inline-flex items-center gap-1"
            >
              <History className="w-3.5 h-3.5" />
              <span>سجل التدقيق</span>
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="btn-preview-parent"
              disabled={busyAction}
              onClick={() => {
                setPreviewAsParent(true);
                setEditorPanelOpen(false);
                setReorderPanelOpen(false);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>معاينة كولي أمر</span>
            </button>

            <button
              type="button"
              data-testid="btn-toggle-edit-panel"
              disabled={busyAction}
              onClick={() => setEditorPanelOpen((v) => !v)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                editorPanelOpen
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              data-testid="btn-add-image"
              disabled={busyAction || !activeTargetActivityId}
              onClick={() => imageInputRef.current?.click()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>إضافة صورة</span>
            </button>

            <button
              type="button"
              data-testid="btn-add-pdf"
              disabled={busyAction || !activeTargetActivityId}
              onClick={() => pdfInputRef.current?.click()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200 border border-sky-200 dark:border-sky-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>إضافة PDF</span>
            </button>

            <button
              type="button"
              data-testid="btn-hide-activity"
              disabled={busyAction || !activeTargetActivityId}
              onClick={() =>
                setConfirmDialog({
                  kind: 'hide',
                  activityId: activeTargetActivityId,
                  title: `إخفاء النشاط (${activeTargetActivityId})`,
                })
              }
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>حذف النشاط</span>
            </button>

            <button
              type="button"
              data-testid="btn-toggle-reorder"
              disabled={busyAction}
              onClick={openReorderPanel}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-200 border border-purple-200 dark:border-purple-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>إعادة الترتيب</span>
            </button>

            <button
              type="button"
              data-testid="btn-restore-original"
              disabled={busyAction}
              onClick={() =>
                setConfirmDialog({
                  kind: 'restore',
                  activityId:
                    activeTargetActivityId && hiddenSet.has(activeTargetActivityId)
                      ? activeTargetActivityId
                      : 'all',
                  resetAssets: true,
                  title:
                    activeTargetActivityId && hiddenSet.has(activeTargetActivityId)
                      ? `استعادة النشاط (${activeTargetActivityId}) إلى الأصل`
                      : 'استعادة كامل كراس العطلة إلى الأصل',
                })
              }
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الأصل</span>
            </button>
          </div>

          {editorBanner && (
            <div
              role="status"
              data-testid="admin-editor-banner"
              className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 ${
                editorBanner.ok
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              <span>{editorBanner.text}</span>
              <button
                type="button"
                onClick={() => setEditorBanner(null)}
                aria-label="إغلاق الرسالة"
                className="p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Confirmation Bar */}
          {confirmDialog && (
            <div
              role="dialog"
              data-testid="admin-confirm-dialog"
              className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 space-y-2.5"
            >
              <p className="text-xs font-black text-amber-950 dark:text-amber-100">
                {confirmDialog.kind === 'hide' &&
                  `تأكيد ${confirmDialog.title}: سيتم إخفاء النشاط عن واجهة ولي الأمر فقط مع الإبقاء على الأصل محفوظاً.`}
                {confirmDialog.kind === 'restore' &&
                  `تأكيد ${confirmDialog.title}: سيتم إرجاع المحتوى إلى حالته الأصلية.`}
                {confirmDialog.kind === 'delete_asset' &&
                  `تأكيد حذف المرفق «${confirmDialog.name}»؟`}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="admin-confirm-yes"
                  disabled={busyAction}
                  onClick={() => void handleConfirmAction()}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  تأكيد
                </button>
                <button
                  type="button"
                  data-testid="admin-confirm-cancel"
                  disabled={busyAction}
                  onClick={() => setConfirmDialog(null)}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white dark:bg-slate-700 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {/* Inline Activity Management Panel (shows all activities including hidden ones) */}
          {editorPanelOpen && (
            <div
              data-testid="admin-activity-manager"
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-black text-slate-900 dark:text-white">
                  إدارة أنشطة الدرس ({formatLatinNumber(editorLessonActivities.length)} نشاط)
                </h3>
                <select
                  value={activeTargetLessonKey}
                  onChange={(e) => setEditorLessonKey(e.target.value)}
                  aria-label="اختر الدرس"
                  className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {HOLIDAY_LESSONS.filter((l) => l.id !== 'puzzles' && l.id !== 'art').map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {editorLessonActivities.map((act, idx) => {
                  const isHidden = hiddenSet.has(act.id);
                  const isMod = modifiedSet.has(act.id);
                  const isSelected = activeTargetActivityId === act.id;
                  const actAssets = overlay.assets_by_activity[act.id] ?? [];
                  return (
                    <div
                      key={act.id}
                      data-testid={`editor-activity-row-${act.id}`}
                      onClick={() => setSelectedEditActivityId(act.id)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-mono font-black text-slate-500" dir="ltr">
                            {formatLatinNumber(idx + 1)}. {act.id}
                          </span>
                          {isMod && (
                            <span
                              data-testid="activity-modified-badge"
                              className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black"
                            >
                              معدّل
                            </span>
                          )}
                          {isHidden && (
                            <span
                              data-testid={`activity-hidden-badge-${act.id}`}
                              className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black"
                            >
                              مخفي عن ولي الأمر
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isHidden ? (
                            <button
                              type="button"
                              data-testid={`btn-restore-activity-${act.id}`}
                              disabled={busyAction}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDialog({
                                  kind: 'restore',
                                  activityId: act.id,
                                  resetAssets: false,
                                  title: `استعادة النشاط (${act.id})`,
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              استعادة
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-testid={`btn-hide-activity-${act.id}`}
                              disabled={busyAction}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDialog({
                                  kind: 'hide',
                                  activityId: act.id,
                                  title: `إخفاء النشاط (${act.id})`,
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-[11px] font-bold cursor-pointer"
                            >
                              إخفاء
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-2">
                        {act.question}
                      </p>
                      {actAssets.length > 0 && (
                        <ActivityAttachments
                          assets={actAssets}
                          canDelete={true}
                          onRequestDelete={(a) =>
                            setConfirmDialog({
                              kind: 'delete_asset',
                              assetId: a.id,
                              name: a.original_name,
                            })
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reorder Panel */}
          {reorderPanelOpen && (
            <div
              data-testid="admin-reorder-panel"
              className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black text-purple-900 dark:text-purple-100">
                  إعادة ترتيب أنشطة الدرس
                </h3>
                <button
                  type="button"
                  data-testid="btn-save-reorder"
                  disabled={busyAction}
                  onClick={() => void handleSaveReorder()}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  حفظ الترتيب
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {reorderDraft.map((id, idx) => {
                  const found = HOLIDAY_ACTIVITIES.find((a) => a.id === id);
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700"
                    >
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        <span className="font-mono text-slate-500 ml-1.5" dir="ltr">
                          {formatLatinNumber(idx + 1)}.
                        </span>
                        {found?.question ?? id}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label="تحريك للأعلى"
                          onClick={() => moveDraftItem(idx, -1)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === reorderDraft.length - 1}
                          aria-label="تحريك للأسفل"
                          onClick={() => moveDraftItem(idx, 1)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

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
              const isLessonModified = showAdminTools && Boolean(lessonHasModifications[lesson.id]);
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
                      <div className="flex items-center gap-1.5">
                        {isLessonModified && (
                          <span
                            data-testid="activity-modified-badge"
                            className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900"
                          >
                            معدّل
                          </span>
                        )}
                        {count > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                            {formatLatinNumber(count)} تمرين
                          </span>
                        )}
                      </div>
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
        <div
          data-testid={`holiday-activity-${currentQuestion.id}`}
          className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-700 shadow-sm space-y-5"
        >
          {/* Progress + Timer */}
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span>{selectedLesson?.title}</span>
              {showAdminTools && modifiedSet.has(currentQuestion.id) && (
                <span
                  data-testid="activity-modified-badge"
                  className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black"
                >
                  معدّل
                </span>
              )}
            </div>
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
            {isMathLesson && showMathConfetti && (
              <div
                data-testid="holiday-math-confetti"
                aria-hidden="true"
                className="pointer-events-none flex items-center justify-around text-2xl animate-bounce"
              >
                {HOLIDAY_CONFETTI_PIECES.map((piece, idx) => (
                  <span key={idx}>{piece}</span>
                ))}
              </div>
            )}
            <h2
              data-testid="holiday-question-text"
              className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-loose text-center"
            >
              {vocalizeKidsDisplayText(currentQuestion.question)}
            </h2>
            {isMathLesson ? (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {!locked && (
                  <button
                    type="button"
                    disabled={mathAudioPhase === 'reading'}
                    aria-busy={mathAudioPhase === 'reading'}
                    data-testid="listen-question-btn"
                    onClick={handleMathListenButton}
                    className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all shadow-xs ${
                      mathAudioPhase === 'reading'
                        ? 'bg-violet-600 text-white disabled:opacity-100 disabled:bg-violet-600 disabled:text-white cursor-not-allowed ring-2 ring-violet-300'
                        : 'bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200 cursor-pointer'
                    }`}
                  >
                    <Volume2 className={`w-4 h-4 shrink-0 ${mathAudioPhase === 'reading' ? 'animate-bounce' : ''}`} />
                    {mathAudioPhase === 'reading' ? (
                      <span data-testid="listen-active-badge">جَارٍ الِاسْتِمَاعُ...</span>
                    ) : (
                      <span>اِسْتَمِعْ</span>
                    )}
                  </button>
                )}
                {mathAudioPhase === 'reading' ? (
                  <span
                    data-testid="audio-phase-listening"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200 text-xs font-black animate-pulse"
                  >
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span>اِسْتَمِعْ إِلَى السُّؤَالِ</span>
                  </span>
                ) : mathAudioPhase === 'answering' ? (
                  <span
                    data-testid="audio-phase-answering"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 text-xs font-black"
                  >
                    <span>اِبْدَأِ التَّفْكِيرَ!</span>
                  </span>
                ) : null}
                <span
                  data-testid="holiday-math-timer-25s"
                  data-phase={mathAudioPhase}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black transition-colors ${
                    mathAudioPhase === 'reading'
                      ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                      : mathTimerLeft <= 5 && !locked
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 animate-pulse'
                        : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  }`}
                >
                  <span>الْمُؤَقِّتُ:</span>
                  <span data-testid="holiday-math-timer-value" dir="ltr">
                    {formatLatinNumber(mathTimerLeft)}s
                  </span>
                </span>
              </div>
            ) : (
              <TtsControl
                supported={tts.supported}
                speaking={tts.speaking}
                onListen={handleSpeakCurrentQuestion}
                onStop={tts.stop}
              />
            )}
          </div>

          {/* Admin-uploaded Images & PDFs visible to both admin and parent */}
          <ActivityAttachments
            assets={currentAssets}
            canDelete={showAdminTools}
            onRequestDelete={(a) =>
              setConfirmDialog({
                kind: 'delete_asset',
                assetId: a.id,
                name: a.original_name,
              })
            }
          />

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
                      disabled={locked || isHolidayReadingLocked}
                      data-testid={`answer-option-${idx + 1}`}
                      onClick={() =>
                        isCorrect
                          ? handleCorrectAnswer(currentQuestion.explain)
                          : handleWrongAnswer()
                      }
                      className={`min-h-[48px] p-3.5 rounded-2xl border-2 text-center font-black transition-all cursor-pointer disabled:cursor-not-allowed flex flex-col items-center justify-center gap-1 ${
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
                      <span className="text-base leading-relaxed">{vocalizeKidsDisplayText(choice)}</span>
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
                    disabled={locked || isHolidayReadingLocked}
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
                    disabled={locked || isHolidayReadingLocked || addCount >= currentQuestion.target + 3}
                    onClick={() =>
                      setAddCount((c) => Math.min(currentQuestion.target + 3, c + 1))
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    + أَضِفْ
                  </button>
                  <button
                    type="button"
                    disabled={locked || isHolidayReadingLocked || addCount <= currentQuestion.initial}
                    onClick={() =>
                      setAddCount((c) => Math.max(currentQuestion.initial, c - 1))
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    − أَنْقِصْ
                  </button>
                  <button
                    type="button"
                    disabled={locked || isHolidayReadingLocked}
                    onClick={() =>
                      addCount === currentQuestion.target
                        ? handleCorrectAnswer(
                            `الْعَدَدُ الْمَطْلُوبُ هُوَ ${formatLatinNumber(currentQuestion.target)}.`,
                          )
                        : handleWrongAnswer()
                    }
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black cursor-pointer disabled:opacity-50"
                  >
                    تَحَقَّقْ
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
                      disabled={locked || isHolidayReadingLocked}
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
                      <span className="flex-1 text-right leading-relaxed">{vocalizeKidsDisplayText(choice)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={locked || isHolidayReadingLocked}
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

      {/* QUIZ EMPTY STATE (when all activities of a lesson are hidden) */}
      {view === 'quiz' && !currentQuestion && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            لا توجد أنشطة ظاهرة حالياً في هذا الدرس.
          </p>
          <button
            type="button"
            onClick={() => setView('toc')}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            العودة إلى الفهرس
          </button>
        </div>
      )}

      {/* RESULT VIEW (No TTS button here) */}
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

      {/* MAZE VIEW (سليم عطشان والماء — RTL D-pad fixed with dir="ltr" on grid) */}
      {view === 'maze' && (
        <div
          data-testid="holiday-maze-view"
          className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 space-y-4 text-center"
        >
          <div className="space-y-1">
            <h2
              data-testid="maze-story-title"
              className="text-sm sm:text-base font-black text-slate-900 dark:text-white"
            >
              ساعد سليم على الوصول إلى الماء ليشرب. 💧
            </h2>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              البداية: سليم عطشان 👦 — الهدف: بئر الماء 💧
            </p>
          </div>
          <TtsControl
            supported={tts.supported}
            speaking={tts.speaking}
            onListen={() => tts.speakPrompt('ساعد سليم على الوصول إلى الماء ليشرب.')}
            onStop={tts.stop}
          />
          <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>
              الخطوات: <span dir="ltr" data-testid="maze-steps">{formatLatinNumber(mazeSteps)}</span>
            </span>
            <span>
              المحاولات الخاطئة:{' '}
              <span dir="ltr" data-testid="maze-mistakes">
                {formatLatinRatio(mazeMistakes, 3)}
              </span>
            </span>
          </div>

          <div
            dir="ltr"
            data-testid="maze-grid"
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
                    data-cell={isPlayer ? 'player' : isGoal ? 'goal' : cell === '#' ? 'wall' : 'path'}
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

          {mazeMessage && !mazeWon && (
            <div
              role="status"
              data-testid="maze-wrong-msg"
              className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-black"
            >
              {mazeMessage}
            </div>
          )}

          {mazeWon && (
            <div
              role="status"
              data-testid="maze-win-banner"
              className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-100 space-y-2"
            >
              <div
                data-testid="maze-water-drop-anim"
                className="text-4xl inline-block animate-bounce"
                aria-hidden="true"
              >
                💧
              </div>
              <p className="text-sm font-black">أحسنت! وصلت إلى الماء.</p>
              <p className="text-xs font-bold text-sky-700 dark:text-sky-300">
                الخطوات: <span dir="ltr">{formatLatinNumber(mazeSteps)}</span>
              </p>
            </div>
          )}

          <div dir="ltr" className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
            <span />
            <button
              type="button"
              data-testid="maze-btn-up"
              onClick={() => moveMaze('up')}
              aria-label="إلى الأعلى"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬆️
            </button>
            <span />
            <button
              type="button"
              data-testid="maze-btn-left"
              onClick={() => moveMaze('left')}
              aria-label="إلى اليسار"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬅️
            </button>
            <button
              type="button"
              data-testid="maze-btn-down"
              onClick={() => moveMaze('down')}
              aria-label="إلى الأسفل"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-indigo-100 text-lg cursor-pointer"
            >
              ⬇️
            </button>
            <button
              type="button"
              data-testid="maze-btn-right"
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
