import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Flag,
  Lock,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useVerifiedKidsChild } from '../../../modules/kids/art/useVerifiedKidsChild';
import {
  ANTHEM_FULL_SECTIONS,
  ANTHEM_MAIN_SECTIONS,
  TUNISIA_ANTHEM_CAPTION,
  TUNISIA_ANTHEM_NAME,
  TUNISIA_ANTHEM_TITLE,
} from '../data/anthem';
import { formatLatinTime } from '../utils/latinDigits';

const ANTHEM_AUDIO_SRC = '/audio/anthem/anthem.mp3';

export default function AnthemPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const childScope = useVerifiedKidsChild(childId);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showFull, setShowFull] = useState(false);

  // Stop audio immediately on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  const stopAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError('تعذّر تشغيل صوت النشيد. تحقق من الصوت وحاول مرة أخرى.');
    }
  };

  const handleRestart = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    audio.currentTime = 0;
    setCurrentTime(0);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextSec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(nextSec)) return;
    audio.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  if (childScope.loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-slate-500" dir="rtl">
        جارٍ تحميل النشيد الوطني...
      </div>
    );
  }

  if (!childScope.authorized || !childScope.childIdNum) {
    return (
      <div
        dir="rtl"
        data-testid="anthem-forbidden-403"
        className="max-w-lg mx-auto my-8 bg-white dark:bg-slate-800 rounded-3xl border border-rose-200 dark:border-rose-900/50 p-6 text-center space-y-4 shadow-sm"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">
          الوصول غير متاح
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {childScope.error || 'غير مصرح بالوصول إلى صفحة هذا التلميذ.'}
        </p>
        <Link
          to={childScope.backToListPath}
          className="min-h-[48px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </Link>
      </div>
    );
  }

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;

  return (
    <div dir="rtl" className="space-y-5 pb-8" data-testid="national-anthem-page">
      {/* Real Human Choir Audio Element (NO autoplay) */}
      <audio
        ref={audioRef}
        src={ANTHEM_AUDIO_SRC}
        preload="metadata"
        data-testid="anthem-audio-element"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Header */}
      <div className="bg-gradient-to-l from-[#e70013] to-[#b5000f] text-white rounded-3xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              navigate(`${childScope.basePath}/${childScope.childIdNum}/materials`);
            }}
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer shrink-0"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black flex items-center gap-1.5 truncate">
              <Flag className="w-5 h-5 shrink-0" />
              <span>{TUNISIA_ANTHEM_TITLE}</span>
            </h1>
            <p className="text-xs text-white/95 font-bold truncate">
              {TUNISIA_ANTHEM_NAME}
              {childScope.child?.name ? ` — ${childScope.child.name}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Flag + Real Audio Player */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs text-center space-y-4">
        <div className="flex justify-center">
          <svg
            viewBox="0 0 300 200"
            role="img"
            aria-label="علم تونس: قرص أبيض فيه هلال أحمر يحتضن نجمة حمراء خماسية"
            className="w-44 sm:w-52 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700"
          >
            <defs>
              <mask id="flagMaskAnthemPage">
                <rect width="300" height="200" fill="#000" />
                <circle cx="143" cy="100" r="43" fill="#fff" />
                <circle cx="161" cy="100" r="36" fill="#000" />
              </mask>
            </defs>
            <rect width="300" height="200" fill="#e70013" />
            <circle cx="150" cy="100" r="62" fill="#ffffff" />
            <rect width="300" height="200" fill="#e70013" mask="url(#flagMaskAnthemPage)" />
            <polygon
              fill="#e70013"
              points="165,78 170.3,92.7 185.9,93.2 174,102.8 177.9,117.8 165,109 152.1,117.8 156,102.8 144.1,93.2 159.7,92.7"
            />
          </svg>
        </div>

        <p className="text-sm font-black text-slate-800 dark:text-slate-100">
          {TUNISIA_ANTHEM_CAPTION}
        </p>

        {/* Custom Human Choir Audio Player */}
        <div
          data-testid="anthem-audio-player"
          className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 p-4 space-y-3"
        >
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              data-testid="anthem-audio-toggle"
              onClick={() => void togglePlay()}
              className="min-h-[52px] px-6 py-2.5 rounded-2xl bg-[#e70013] hover:bg-[#c20010] text-white text-sm font-black inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-5 h-5 fill-current" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>استمع إلى النشيد الوطني</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="anthem-audio-restart"
              onClick={() => void handleRestart()}
              aria-label="إعادة من البداية"
              className="min-h-[52px] min-w-[52px] rounded-2xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-slate-600 text-rose-700 dark:text-rose-300 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Bar with Latin 0-9 Time */}
          <div className="space-y-1.5" dir="ltr">
            <input
              type="range"
              min={0}
              max={safeDuration || 1}
              step={0.5}
              value={Math.min(currentTime, safeDuration || 1)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="شريط تقدم صوت النشيد الوطني"
              className="w-full accent-[#e70013] cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              <span data-testid="anthem-audio-time">
                {formatLatinTime(currentTime)} / {formatLatinTime(safeDuration)}
              </span>
              <span>{Math.round(progressPct)}%</span>
            </div>
          </div>

          {audioError && (
            <p className="text-xs font-bold text-rose-700 dark:text-rose-300">{audioError}</p>
          )}
        </div>
      </div>

      {/* Main School Salute Sections (Verbatim) */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
        {ANTHEM_MAIN_SECTIONS.map((sec, sIdx) => (
          <div key={`${sec.title}-${sIdx}`} className="space-y-2">
            <h2 className="text-xs font-black text-[#e70013] dark:text-rose-400 px-2">
              {sec.title}
            </h2>
            <div className="space-y-1.5">
              {sec.lines.map((line, lIdx) => (
                <p
                  key={`${sIdx}-${lIdx}`}
                  data-testid="anthem-line"
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-700/50 border border-slate-200/80 dark:border-slate-600 text-center text-base font-black text-slate-900 dark:text-white"
                >
                  {line}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Full Anthem Expandable (Verbatim) */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <button
          type="button"
          data-testid="anthem-full-toggle"
          onClick={() => setShowFull((v) => !v)}
          className="w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-sm font-black text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer"
        >
          <span>النشيد كاملًا</span>
          {showFull ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showFull && (
          <div className="p-4 sm:p-5 pt-0 space-y-4 border-t border-slate-100 dark:border-slate-700">
            {ANTHEM_FULL_SECTIONS.map((sec, sIdx) => (
              <div key={`full-${sec.title}-${sIdx}`} className="space-y-1.5 pt-3">
                <h3 className="text-xs font-black text-[#e70013] dark:text-rose-400 px-2">
                  {sec.title}
                </h3>
                {sec.lines.map((line, lIdx) => (
                  <p
                    key={`full-${sIdx}-${lIdx}`}
                    data-testid="anthem-full-line"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-700/40 text-center text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {line}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
