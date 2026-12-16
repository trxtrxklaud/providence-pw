import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronUp, Flag, Lock, Square, Volume2 } from 'lucide-react';
import { useVerifiedKidsChild } from '../../../modules/kids/art/useVerifiedKidsChild';
import {
  ANTHEM_FULL_SECTIONS,
  ANTHEM_MAIN_SECTIONS,
  TUNISIA_ANTHEM_CAPTION,
  TUNISIA_ANTHEM_NAME,
  TUNISIA_ANTHEM_TITLE,
} from '../data/anthem';
import { useArabicSpeech } from '../hooks/useArabicSpeech';

export default function AnthemPage() {
  const { childId } = useParams<{ childId: string }>();
  const navigate = useNavigate();
  const childScope = useVerifiedKidsChild(childId);
  const tts = useArabicSpeech();

  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    return () => {
      tts.stop();
    };
  }, [tts.stop]);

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

  const allMainLines = ANTHEM_MAIN_SECTIONS.flatMap((s) => s.lines);

  return (
    <div dir="rtl" className="space-y-5 pb-8" data-testid="national-anthem-page">
      {/* Header */}
      <div className="bg-gradient-to-l from-[#e70013] to-[#b5000f] text-white rounded-3xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              tts.stop();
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

      {/* Flag + Caption + TTS controls (NO auto-play) */}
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

        {tts.supported ? (
          <div className="flex justify-center gap-2">
            <button
              type="button"
              data-testid="anthem-tts-btn"
              onClick={() => (tts.speaking ? tts.stop() : tts.speakLines(allMainLines))}
              className={`min-h-[48px] px-5 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer ${
                tts.speaking
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-[#e70013] hover:bg-[#c20010] text-white'
              }`}
            >
              {tts.speaking ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>إيقاف</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>استمع إلى النشيد</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            الصوت غير متاح على هذا الجهاز
          </p>
        )}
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
                <button
                  key={`${sIdx}-${lIdx}`}
                  type="button"
                  data-testid="anthem-line"
                  onClick={() => {
                    if (tts.supported) tts.speakLines([line]);
                  }}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-50 hover:bg-rose-50 dark:bg-slate-700/50 dark:hover:bg-rose-950/30 border border-slate-200/80 dark:border-slate-600 text-center text-base font-black text-slate-900 dark:text-white transition-colors cursor-pointer"
                >
                  {line}
                </button>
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
                  <button
                    key={`full-${sIdx}-${lIdx}`}
                    type="button"
                    data-testid="anthem-full-line"
                    onClick={() => {
                      if (tts.supported) tts.speakLines([line]);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 hover:bg-rose-50 dark:bg-slate-700/40 text-center text-sm font-bold text-slate-900 dark:text-white cursor-pointer"
                  >
                    {line}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
