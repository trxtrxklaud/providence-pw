import { useCallback, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AlertCircle, Gamepad2, RefreshCw, WifiOff } from 'lucide-react';
import { KIDS_ENABLED } from '../config';
import { useChildLevel } from '../useChildLevel';
import { extractKidsApiError, getChildContent, listChildContents, toKidsGame } from '../kidsApi';
import { KidsQuiz } from '../components/KidsQuiz';
import type { KidsGame, KidsSubmissionRecord } from '../types';

interface LoadedGameCard {
  contentId: number;
  title: string;
  skill: string;
  game: KidsGame | null;
  parseError: string | null;
  submission: KidsSubmissionRecord | null;
}

export default function KidsGamesPage() {
  const { childId } = useParams();
  const { loading: childLoading, error: childError, child } = useChildLevel(childId);

  const [cards, setCards] = useState<LoadedGameCard[]>([]);
  const [loadingGames, setLoadingGames] = useState(false);
  const [gamesError, setGamesError] = useState<string | null>(null);
  const [fromOfflineSnapshot, setFromOfflineSnapshot] = useState(false);

  const loadGames = useCallback(async (studentId: number) => {
    setLoadingGames(true);
    setGamesError(null);
    try {
      const listRes = await listChildContents(studentId);
      let offlineFlag = listRes.fromOfflineSnapshot;

      const gameSummaries = listRes.items.filter((item) => item.type === 'game');
      const details = await Promise.all(
        gameSummaries.map(async (summary): Promise<LoadedGameCard> => {
          try {
            const detail = await getChildContent(summary.id, studentId);
            if (detail.fromOfflineSnapshot) {
              offlineFlag = true;
            }
            const converted = toKidsGame(detail);
            if (!converted.ok) {
              return {
                contentId: summary.id,
                title: summary.title,
                skill: summary.skill ?? '',
                game: null,
                parseError: converted.error,
                submission: detail.submission,
              };
            }
            return {
              contentId: summary.id,
              title: converted.data.title,
              skill: converted.data.skill,
              game: converted.data,
              parseError: null,
              submission: detail.submission,
            };
          } catch (err: unknown) {
            return {
              contentId: summary.id,
              title: summary.title,
              skill: summary.skill ?? '',
              game: null,
              parseError: extractKidsApiError(err, 'تعذر تحميل بيانات اللعبة').message,
              submission: null,
            };
          }
        })
      );

      setFromOfflineSnapshot(offlineFlag);
      setCards(details);
    } catch (err: unknown) {
      const apiErr = extractKidsApiError(err, 'تعذر تحميل الألعاب المتاحة للطفل');
      if (apiErr.status === 403) {
        setCards([]);
        setGamesError(null);
      } else {
        setGamesError(apiErr.message);
      }
    } finally {
      setLoadingGames(false);
    }
  }, []);

  useEffect(() => {
    if (!KIDS_ENABLED || !child) return;
    void loadGames(child.id);
  }, [child, loadGames]);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (childLoading || loadingGames) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  const combinedError = childError || gamesError;
  if (combinedError) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">{combinedError}</h3>
        <button
          type="button"
          onClick={() => (child ? void loadGames(child.id) : window.location.reload())}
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
          <h2 className="text-lg font-black text-slate-900 dark:text-white">ألعاب {child.name}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            الألعاب المنشورة والمُرسلة لقسم {child.section || child.level}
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
                  <Gamepad2 className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{card.title}</h3>
                  {card.skill && <span className="text-[11px] text-slate-500 dark:text-slate-400">{card.skill}</span>}
                </div>
              </div>

              {card.parseError || !card.game ? (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{card.parseError || 'تعذر عرض بيانات هذه اللعبة'}</span>
                </div>
              ) : (
                <KidsQuiz
                  questions={card.game.questions}
                  contentId={card.contentId}
                  studentId={child.id}
                  initialSubmission={card.submission}
                />
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
