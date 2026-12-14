import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { parentAPI } from '../../../services/parentApi';
import { normalizeStudentEnrollment } from '../../../utils/enrollment';
import { KIDS_ENABLED } from '../config';
import type { KidChild } from '../types';
import { Users, AlertCircle, RefreshCw } from 'lucide-react';

export default function KidsChildrenPage() {
  const navigate = useNavigate();
  const [children, setChildren] = useState<KidChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!KIDS_ENABLED) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    parentAPI.getChildren()
      .then((res: unknown) => {
        if (!cancelled) {
          const data = res as { data?: unknown[] } | unknown[] | null;
          const list = Array.isArray(data) ? data : (Array.isArray((data as { data: unknown[] })?.data) ? (data as { data: unknown[] }).data : []);
          setChildren(list.map((c: unknown) => {
            const childObj = c as { id: number; name?: string; photo_url?: string };
            const normalized = normalizeStudentEnrollment(c);
            return {
              id: childObj.id,
              name: childObj.name || '',
              photo_url: childObj.photo_url,
              level: normalized.level || '',
              section: normalized.section || ''
            };
          }));
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load children:', err);
          setError('تعذر تحميل قائمة الأبناء، يرجى المحاولة لاحقاً');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (error) {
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

  if (children.length === 0) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
        <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">لا يوجد أطفال مرتبطون بحسابك</h3>
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">قسم الأطفال 🎓</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">ابدأ رحلة التعلم مع أطفالك</p>
      </div>

      <div className="grid gap-4">
        {children.map((child) => {
          const levelStr = (child.level || '').trim().toLowerCase();

          let gradeNum: number | null = null;
          const match = levelStr.match(/(\d+)/);
          if (match && match[1]) {
            gradeNum = parseInt(match[1], 10);
          } else if (levelStr.includes('الأولى') || levelStr.includes('اولى') || levelStr.includes('first')) {
            gradeNum = 1;
          } else if (levelStr.includes('الثانية') || levelStr.includes('ثانية') || levelStr.includes('second')) {
            gradeNum = 2;
          } else if (levelStr.includes('الثالثة') || levelStr.includes('ثالثة') || levelStr.includes('third')) {
            gradeNum = 3;
          } else if (levelStr.includes('الرابعة') || levelStr.includes('رابعة') || levelStr.includes('fourth')) {
            gradeNum = 4;
          } else if (levelStr.includes('الخامسة') || levelStr.includes('خامسة') || levelStr.includes('fifth')) {
            gradeNum = 5;
          } else if (levelStr.includes('السادس') || levelStr.includes('سادس') || levelStr.includes('sixth')) {
            gradeNum = 6;
          }

          let actionBtn = null;
          if (gradeNum !== null) {
            if (gradeNum >= 1 && gradeNum <= 6) {
              actionBtn = (
                <button
                  type="button"
                  onClick={() => navigate(`/parent/kids/${child.id}/materials`)}
                  className="w-full mt-3 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
                >
                  ابدأ التعلم
                </button>
              );
            } else {
              actionBtn = (
                <button disabled className="w-full mt-3 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 text-xs font-bold rounded-xl cursor-not-allowed">
                  قريباً
                </button>
              );
            }
          } else {
            actionBtn = (
              <button disabled className="w-full mt-3 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 text-xs font-bold rounded-xl cursor-not-allowed">
                سنة غير محددة
              </button>
            );
          }

          return (
            <div key={child.id} className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center font-bold text-indigo-700 dark:text-indigo-300 overflow-hidden">
                  {child.photo_url ? (
                    <img src={child.photo_url} alt={child.name} className="w-full h-full object-cover" />
                  ) : (
                    child.name?.charAt(0)
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{child.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {child.level} {child.section ? `(${child.section})` : ''}
                  </p>
                </div>
              </div>
              {actionBtn}
            </div>
          );
        })}
      </div>
    </div>
  );
}
