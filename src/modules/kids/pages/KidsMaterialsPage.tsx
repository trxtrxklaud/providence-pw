import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import api from '../../../services/api';
import { parentAPI } from '../../../services/parentApi';
import type { ExerciseItem } from '../../../services/parentApi';
import { KIDS_ENABLED } from '../config';
import { useVerifiedKidsChild } from '../art/useVerifiedKidsChild';
import { FIRST_YEAR_LEVEL_ID, isEarlyYearsLevel } from '../../../features/holiday-book/utils/latinDigits';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calculator,
  ExternalLink,
  FileText,
  Frame,
  Gamepad2,
  HelpCircle,
  Paintbrush,
  RefreshCw,
} from 'lucide-react';

// يسمح فقط بروابط http/https قبل عرضها كرابط قابل للنقر
function isSafeUrl(raw?: string): boolean {
  if (!raw || raw.trim() === '') return false;
  try {
    const parsed = new URL(raw, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function KidsMaterialsPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const {
    loading: verifyLoading,
    authorized,
    error: accessError,
    child,
    mode,
    basePath,
    backToListPath,
  } = useVerifiedKidsChild(childId);

  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firstYearAllowed, setFirstYearAllowed] = useState(false);

  // التحقق الخادمي من أهلية السنة الأولى فقط (يعيد 403 لغير السنة الأولى → لا تظهر البطاقتان)
  useEffect(() => {
    if (!KIDS_ENABLED || !childId || verifyLoading || !authorized) {
      setFirstYearAllowed(false);
      return;
    }

    let cancelled = false;
    api
      .get<{ authorized?: boolean; level_id?: number; modules?: string[] }>(
        `/mobile/first-year/students/${Number(childId)}/materials`,
      )
      .then((res) => {
        if (cancelled) return;
        const ok =
          Boolean(res.data?.authorized) &&
          Number(res.data?.level_id) === FIRST_YEAR_LEVEL_ID &&
          Array.isArray(res.data?.modules);
        setFirstYearAllowed(ok);
      })
      .catch(() => {
        if (!cancelled) setFirstYearAllowed(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authorized, childId, verifyLoading]);

  useEffect(() => {
    if (!KIDS_ENABLED || !childId) return;
    // لا نستدعي parentAPI.getChildExercises إلا لدور ولي الأمر فقط
    if (mode !== 'parent' || verifyLoading || !authorized) {
      setLoadingExercises(false);
      return;
    }

    let cancelled = false;
    setLoadingExercises(true);

    (async () => {
      try {
        const res = await parentAPI.getChildExercises(Number(childId));
        const list = Array.isArray(res) ? res : res?.exercises ?? [];
        if (!cancelled) {
          setExercises(list);
          setUnavailable(false);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          if (status === 404 || status === 405) {
            setUnavailable(true);
          } else {
            setError('تعذر تحميل التمارين، يرجى المحاولة لاحقاً');
          }
        }
      } finally {
        if (!cancelled) setLoadingExercises(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authorized, childId, mode, verifyLoading]);

  if (!KIDS_ENABLED) {
    return <Navigate to={mode === 'parent' ? '/parent' : backToListPath} replace />;
  }

  if (verifyLoading || (mode === 'parent' && loadingExercises)) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div
        className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs space-y-4"
        dir="rtl"
      >
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          {accessError ?? 'لا يمكنك الوصول إلى مساحة هذا الطفل'}
        </h3>
        <button
          type="button"
          onClick={() => navigate(backToListPath)}
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          رجوع
        </button>
      </div>
    );
  }

  if (mode === 'parent' && error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">{error}</h3>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
        >
          <RefreshCw className="w-4 h-4" />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          مساحة الطفل {child?.name ? `— ${child.name}` : ''}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {mode === 'parent'
            ? 'التمارين والمواد التعليمية ومساحة الإبداع المتاحة للطفل'
            : 'متحف الرسومات والرسم السريع والحساب الذهني للتلميذ'}
        </p>
      </div>

      {mode === 'parent' ? (
        <>
          <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">التمارين</h3>
            </div>

            {unavailable ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-500 dark:text-slate-400">التمارين غير متاحة حالياً</p>
              </div>
            ) : exercises.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد تمارين مرسلة لهذا الطفل بعد</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {exercises.map((exercise) => {
                  const dateLabel = exercise.created_at
                    ? new Date(exercise.created_at).toLocaleDateString('en-GB')
                    : '';
                  return (
                    <div key={exercise.id} className="border border-slate-100 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 break-words">{exercise.title}</h4>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 rounded-full font-bold">
                            {exercise.subject}
                          </span>
                          {dateLabel ? <span>{dateLabel}</span> : null}
                        </div>
                      </div>
                      {isSafeUrl(exercise.file_url) ? (
                        <a
                          href={exercise.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-xl transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          فتح المادة
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">المواد التعليمية</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
              المواد التعليمية متاحة من صفحة المصادر. يمكنك تصفحها والوصول إليها من هناك.
            </p>
            <button
              type="button"
              onClick={() => navigate('/parent/resources')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              الانتقال إلى المصادر
            </button>
          </section>

          <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">الألعاب والقصص</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
              ألعاب معرفية وقصص قصيرة مع أسئلة فهم حسب المستوى الدراسي للطفل.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => childId && navigate(`/parent/kids/${childId}/games`)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <Gamepad2 className="w-4 h-4" />
                الألعاب
              </button>
              <button
                type="button"
                onClick={() => childId && navigate(`/parent/kids/${childId}/stories`)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                القصص
              </button>
            </div>
          </section>
        </>
      ) : null}

      {childId ? (
        <section
          data-testid="national-anthem-section"
          className="bg-gradient-to-l from-rose-50 to-white dark:from-rose-950/30 dark:to-slate-800 rounded-3xl p-5 border border-rose-200/80 dark:border-rose-800/50 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                🇹🇳 تحية العلم — النشيد الوطني
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                أَقف احترامًا لعلم بلادي تونس وأُنشد النشيد الوطني «حماة الحمى» (متاح لجميع المستويات)
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="card-national-anthem"
            onClick={() => navigate(`${basePath}/${childId}/anthem`)}
            className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#e70013] hover:bg-[#c20010] text-white text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
          >
            <span>النشيد الوطني</span>
          </button>
        </section>
      ) : null}

      {child && isEarlyYearsLevel((child as typeof child & { level_id?: number | null }).level_id, child.level) && childId ? (
        <section
          data-testid="early-years-animals-section"
          className="bg-gradient-to-l from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 rounded-3xl p-5 border border-amber-300/70 dark:border-amber-800/50 shadow-xs space-y-4"
        >
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              🐾 أنشطة التحضيري والسنة الأولى الصوتية
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              أصوات الحيوانات مع ستيتش وتحدي الذكاء والمرح بصوت بشري فصيح (مخصّص للتحضيري والسنة الأولى فقط)
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="card-animal-sounds"
              onClick={() => navigate(`${basePath}/${childId}/animals`)}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <span>🐾 أصوات الحيوانات مع ستيتش</span>
            </button>
            <button
              type="button"
              data-testid="card-smart-quiz"
              onClick={() => navigate(`${basePath}/${childId}/quiz`)}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <span>🧠 تحدي الذكاء والمرح</span>
            </button>
          </div>
        </section>
      ) : null}

      {firstYearAllowed && childId ? (
        <section
          data-testid="first-year-exclusive-section"
          className="bg-gradient-to-l from-pink-50 to-indigo-50 dark:from-pink-950/30 dark:to-indigo-950/30 rounded-3xl p-5 border border-[#c42e75]/30 dark:border-pink-800/50 shadow-xs space-y-3"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#c42e75]" />
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              خاص بتلاميذ السنة الأولى
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
            كراس العطلة التفاعلي وألعاب السنة الأولى مخصّصان لتلاميذ السنة الأولى فقط.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="card-holiday-book"
              onClick={() => navigate(`${basePath}/${childId}/holiday-book`)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#c42e75] hover:bg-[#a92463] text-white text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>كراس العطلة</span>
            </button>
            <button
              type="button"
              data-testid="card-first-year-games"
              onClick={() => navigate(`${basePath}/${childId}/first-year-games`)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-2xl shadow-xs transition-colors cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>ألعاب السنة الأولى</span>
            </button>
          </div>
        </section>
      ) : null}

      <section className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Frame className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">متحف الرسومات والحساب الذهني</h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
          ارسم لوحاتك واحفظها في متحفك الخاص، وتدرّب على الحساب الذهني حسب المنهج التونسي دون الحاجة إلى إنترنت.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => childId && navigate(`${basePath}/${childId}/museum`)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <Frame className="w-4 h-4" />
            متحف رسوماتي
          </button>
          <button
            type="button"
            onClick={() => childId && navigate(`${basePath}/${childId}/draw`)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <Paintbrush className="w-4 h-4" />
            ارسم رسمة
          </button>
          <button
            type="button"
            onClick={() => childId && navigate(`${basePath}/${childId}/math`)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <Calculator className="w-4 h-4" />
            الحساب الذهني
          </button>
        </div>
      </section>
    </div>
  );
}
