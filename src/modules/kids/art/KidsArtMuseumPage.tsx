import { useCallback, useEffect, useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Frame,
  Paintbrush,
  Plus,
} from 'lucide-react';
import { KIDS_ENABLED } from '../config';
import { KidsArtCard } from './KidsArtCard';
import { KidsArtViewer } from './KidsArtViewer';
import { checkStorageUsage, listByChild, type StorageUsageInfo } from './kidsArtStorage';
import type { MuseumDrawingSummary } from './types';
import { useVerifiedKidsChild } from './useVerifiedKidsChild';

interface MuseumLocationState {
  evictedNotice?: string;
}

export default function KidsArtMuseumPage() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading, authorized, error, child, parentId, childIdNum, basePath, backToListPath } = useVerifiedKidsChild(childId);

  const [drawings, setDrawings] = useState<MuseumDrawingSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageUsageInfo | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const selectedDrawingId = searchParams.get('drawing');
  const locationState = (location.state as MuseumLocationState | null) ?? null;

  const loadDrawings = useCallback(async () => {
    if (!authorized || !childIdNum || !parentId) return;
    setListLoading(true);
    setListError(null);
    try {
      const [items, est] = await Promise.all([
        listByChild(childIdNum, parentId),
        checkStorageUsage(),
      ]);
      setDrawings(items);
      setStorageInfo(est);
    } catch {
      setListError('تعذر تحميل رسومات المتحف');
    } finally {
      setListLoading(false);
    }
  }, [authorized, childIdNum, parentId]);

  useEffect(() => {
    void loadDrawings();
  }, [loadDrawings, refreshKey]);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]" dir="rtl">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!authorized || !parentId || !childIdNum) {
    return (
      <div
        className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs space-y-4"
        dir="rtl"
      >
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
          {error ?? 'لا يمكنك الوصول إلى متحف هذا الطفل'}
        </h2>
        <button
          type="button"
          onClick={() => navigate(backToListPath)}
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى قسم الأطفال
        </button>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 pb-24"
      dir="rtl"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            متحف رسوماتي {child?.name ? `— ${child.name}` : ''}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            لديك {drawings.length} رسمة · محفوظة على هذا الجهاز فقط
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`${basePath}/${childIdNum}/draw`)}
            data-testid="museum-new-drawing-btn"
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            رسمة جديدة
          </button>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/${childIdNum}/materials`)}
            className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      </div>

      {storageInfo?.isNearLimit ? (
        <div
          role="alert"
          data-testid="museum-storage-warning"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-4 py-3 text-xs font-bold text-amber-900 dark:text-amber-200"
        >
          تنبيه: مساحة التخزين المستخدمة على هذا الجهاز وصلت إلى {storageInfo.percent}%. يُنصح بتصدير رسوماتك المهمة وحفظ نسخة منها.
        </div>
      ) : null}

      {locationState?.evictedNotice ? (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300"
        >
          {locationState.evictedNotice}
        </div>
      ) : null}

      {listError ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300"
        >
          {listError}
        </div>
      ) : null}

      {selectedDrawingId ? (
        <KidsArtViewer
          drawingId={selectedDrawingId}
          childId={childIdNum}
          parentId={parentId}
          onBack={() => setSearchParams({})}
          onChanged={() => setRefreshKey((k) => k + 1)}
        />
      ) : listLoading ? (
        <div className="flex items-center justify-center py-14">
          <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
        </div>
      ) : drawings.length === 0 ? (
        <div
          data-testid="museum-empty-state"
          className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-4"
        >
          <Frame className="w-14 h-14 text-amber-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              لم ترسم شيئاً بعد
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ابدأ بأول لوحة فنية وسيحفظها المتحف على هذا الجهاز فقط.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/${childIdNum}/draw`)}
            data-testid="museum-draw-now-btn"
            className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center gap-2"
          >
            <Paintbrush className="w-4 h-4" />
            ارسم الآن
          </button>
        </div>
      ) : (
        <div
          data-testid="museum-grid"
          className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4"
        >
          {drawings.map((item) => (
            <KidsArtCard
              key={item.id}
              drawing={item}
              onOpen={(id) => setSearchParams({ drawing: id })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
