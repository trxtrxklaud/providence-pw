import { useCallback, useEffect, useState } from 'react';
import { parentAPI, type ParentClubsResponse } from '../../services/parentApi';
import { ErrorState } from '../../components/ui/ErrorState';
import { CheckCircle2, Sparkles, CircleDashed } from 'lucide-react';

function formatMonthlyFee(fee: number): string {
  const rounded = Math.round(fee * 1000) / 1000;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  return `${formatted} د.ت / شهرياً`;
}

export default function ClubsPage() {
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [clubsData, setClubsData] = useState<ParentClubsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [childrenLoaded, setChildrenLoaded] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadChildren = useCallback(() => {
    setLoading(true);
    setFetchError(null);
    parentAPI
      .getChildren()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res.data || [];
        setChildren(list);
        if (list.length > 0) {
          setSelectedChildId((prev) => prev ?? list[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load children for clubs:', err);
        setFetchError(
          err?.response?.data?.message ||
            err?.message ||
            'تعذر تحميل بيانات التلاميذ. تأكد من اتصالك بالإنترنت.'
        );
        setLoading(false);
      })
      .finally(() => setChildrenLoaded(true));
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  const loadClubs = useCallback((childId: number) => {
    setLoading(true);
    setFetchError(null);
    parentAPI
      .getChildClubs(childId)
      .then((data) => {
        setClubsData(data);
        setFetchError(null);
      })
      .catch((err) => {
        console.error('Failed to load clubs:', err);
        setFetchError(
          err?.response?.data?.message ||
            err?.message ||
            'تعذر تحميل قائمة النوادي في الوقت الحالي.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedChildId) return;
    loadClubs(selectedChildId);
  }, [selectedChildId, loadClubs]);

  if (loading && !clubsData) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-40 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-28 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (!loading && !clubsData) {
    if (fetchError) {
      return (
        <ErrorState
          title="تعذر تحميل النوادي"
          message={fetchError}
          onRetry={() => (selectedChildId ? loadClubs(selectedChildId) : loadChildren())}
        />
      );
    }
    if (childrenLoaded && children.length === 0) {
      return (
        <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
          لا توجد ملفات تلاميذ مرتبطة بهذا الحساب حالياً.
        </div>
      );
    }
  }

  const clubs = clubsData?.clubs || [];
  const enrolledCount = clubs.filter((c) => c.is_enrolled).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>النوادي</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            النوادي المدرسية المتاحة وحالة تسجيل التلميذ
          </p>
        </div>

        {clubsData?.academic_year && (
          <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold border border-slate-200/70 dark:border-slate-700">
            {clubsData.academic_year}
          </span>
        )}
      </div>

      {/* Children Selector */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-4 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedChildId === c.id
                  ? 'bg-[#c42e75] text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Summary Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700/80 shadow-xs flex items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-slate-400 block">
            {clubsData?.student_name || 'التلميذ'}
          </span>
          <p className="text-sm font-black text-slate-900 dark:text-white">
            {enrolledCount > 0
              ? `مسجّل في ${enrolledCount} ${enrolledCount === 1 ? 'نادٍ' : 'نوادٍ'}`
              : 'غير مسجّل حالياً في أي نادٍ'}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-black">
          {clubs.length} {clubs.length === 1 ? 'نادٍ متاح' : 'نوادٍ متاحة'}
        </span>
      </div>

      {/* Clubs List */}
      {clubs.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 text-xs text-slate-500">
          لا توجد نوادٍ مدرسية مفعّلة حالياً.
        </div>
      ) : (
        <div className="space-y-3">
          {clubs.map((club) => (
            <div
              key={club.id}
              className={`p-5 rounded-3xl border shadow-xs transition-all ${
                club.is_enrolled
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {club.name}
                  </h3>
                  {club.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {club.description}
                    </p>
                  )}
                </div>

                {club.is_enrolled ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-black shrink-0 shadow-2xs">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>مسجّل</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold shrink-0">
                    <CircleDashed className="w-3.5 h-3.5" />
                    <span>غير مسجّل</span>
                  </span>
                )}
              </div>

              {club.monthly_fee !== null && (
                <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-bold">
                    المعلوم الشهري:
                  </span>
                  <span className="font-black text-slate-800 dark:text-slate-100">
                    {formatMonthlyFee(club.monthly_fee)}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
