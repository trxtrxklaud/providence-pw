import { useEffect, useState } from 'react';
import { parentAPI } from '../../../services/parentApi';
import type { ChildCard } from '../../../services/parentApi';
import { useAuthStore } from '../../../store/useAuthStore';
import { KIDS_ENABLED } from '../config';

export interface VerifiedKidsChildState {
  loading: boolean;
  authorized: boolean;
  error: string | null;
  child: ChildCard | null;
  parentId: number | null;
  childIdNum: number | null;
}

/**
 * يتحقق أن childId يخص الولي المسجل حالياً (أونلاين أو من كاش الأبناء أوفلاين).
 */
export function useVerifiedKidsChild(rawChildId: string | undefined): VerifiedKidsChildState {
  const user = useAuthStore((state) => state.user);
  const parentId = typeof user?.id === 'number' ? user.id : null;
  const parsedId = rawChildId ? Number(rawChildId) : NaN;
  const childIdNum = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [child, setChild] = useState<ChildCard | null>(null);

  useEffect(() => {
    if (!KIDS_ENABLED) {
      setLoading(false);
      setAuthorized(false);
      setChild(null);
      return;
    }

    if (!parentId || !childIdNum) {
      setLoading(false);
      setAuthorized(false);
      setChild(null);
      setError('معرّف الطفل غير صالح');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    parentAPI
      .getChildren()
      .then((list: ChildCard[]) => {
        if (cancelled) return;
        const found = Array.isArray(list) ? list.find((c) => Number(c.id) === childIdNum) ?? null : null;
        if (found) {
          setChild(found);
          setAuthorized(true);
          setError(null);
        } else {
          setChild(null);
          setAuthorized(false);
          setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setChild(null);
        setAuthorized(false);
        setError('تعذر التحقق من صلاحية الوصول إلى مساحة الطفل');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [childIdNum, parentId]);

  return { loading, authorized, error, child, parentId, childIdNum };
}
