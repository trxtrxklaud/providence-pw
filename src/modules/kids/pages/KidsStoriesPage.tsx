import { useCallback, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AlertCircle, BookOpen, HelpCircle, RefreshCw, WifiOff } from 'lucide-react';
import { KIDS_ENABLED } from '../config';
import { useChildLevel } from '../useChildLevel';
import { extractKidsApiError, getChildContent, listChildContents, toKidsStory } from '../kidsApi';
import { KidsQuiz } from '../components/KidsQuiz';
import type { KidsStory, KidsSubmissionRecord } from '../types';

interface LoadedStoryCard {
  contentId: number;
  title: string;
  theme: string;
  story: KidsStory | null;
  parseError: string | null;
  submission: KidsSubmissionRecord | null;
}

export default function KidsStoriesPage() {
  const { childId } = useParams();
  const { loading: childLoading, error: childError, child } = useChildLevel(childId);

  const [cards, setCards] = useState<LoadedStoryCard[]>([]);
  const [loadingStories, setLoadingStories] = useState(false);
  const [storiesError, setStoriesError] = useState<string | null>(null);
  const [fromOfflineSnapshot, setFromOfflineSnapshot] = useState(false);

  const loadStories = useCallback(async (studentId: number) => {
    setLoadingStories(true);
    setStoriesError(null);
    try {
      const listRes = await listChildContents(studentId);
      let offlineFlag = listRes.fromOfflineSnapshot;

      const storySummaries = listRes.items.filter((item) => item.type === 'story');
      const details = await Promise.all(
        storySummaries.map(async (summary): Promise<LoadedStoryCard> => {
          try {
            const detail = await getChildContent(summary.id, studentId);
            if (detail.fromOfflineSnapshot) {
              offlineFlag = true;
            }
            const converted = toKidsStory(detail);
            if (!converted.ok) {
              return {
                contentId: summary.id,
                title: summary.title,
                theme: summary.theme ?? '',
                story: null,
                parseError: converted.error,
                submission: detail.submission,
              };
            }
            return {
              contentId: summary.id,
              title: converted.data.title,
              theme: converted.data.theme,
              story: converted.data,
              parseError: null,
              submission: detail.submission,
            };
          } catch (err: unknown) {
            return {
              contentId: summary.id,
              title: summary.title,
              theme: summary.theme ?? '',
              story: null,
              parseError: extractKidsApiError(err, 'تعذر تحميل بيانات القصة').message,
              submission: null,
            };
          }
        })
      );

      setFromOfflineSnapshot(offlineFlag);
      setCards(details);
    } catch (err: unknown) {
      const apiErr = extractKidsApiError(err, 'تعذر تحميل القصص المتاحة للطفل');
      if (apiErr.status === 403) {
        setCards([]);
        setStoriesError(null);
      } else {
        setStoriesError(apiErr.message);
      }
    } finally {
      setLoadingStories(false);
    }
  }, []);

  useEffect(() => {
    if (!KIDS_ENABLED || !child) return;
    void loadStories(child.id);
  }, [child, loadStories]);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (childLoading || loadingStories) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  const combinedError = childError || storiesError;
  if (combinedError) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">{combinedError}</h3>
        <button
          type="button"
          onClick={() => (child ? void loadStories(child.id) : window.location.reload())}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-500 dark:text-slate-400">تعذر العثور على بيانات الطفل</p>
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">قصص {child.name}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            القصص المنشورة والمُرسلة لقسم {child.section || child.level}
          </p>
        </div>

        {fromOfflineSnapshot && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold shrink-0">
            <WifiOff className="w-3.5 h-3.5" />
            <span>بيانات محفوظة</span>
          </span>
        )}
      </div>

      {cards.length === 0 ? (
        <div className="text-center py-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400">لا يوجد محتوى بعد</p>
        </div>
      ) : (
        <div className="space-y-4">
          {cards.map((card) => (
            <section
              key={card.contentId}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{card.title}</h3>
                  {card.theme && <span className="text-[11px] text-slate-500 dark:text-slate-400">{card.theme}</span>}
                </div>
              </div>

              {card.parseError || !card.story ? (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{card.parseError || 'تعذر عرض بيانات هذه القصة'}</span>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700 p-4">
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-7 whitespace-pre-line">
                      {card.story.text}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-indigo-500" />
                    <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">أسئلة فهم القصة</h4>
                  </div>

                  <KidsQuiz
                    questions={card.story.questions}
                    contentId={card.contentId}
                    studentId={child.id}
                    initialSubmission={card.submission}
                  />
                </>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
