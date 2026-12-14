import { useEffect, useState } from 'react';
import { parentAPI } from '../../services/parentApi';
import type { ChildCard } from '../../services/parentApi';
import { KIDS_ENABLED } from './config';

export interface UseChildLevelResult {
  loading: boolean;
  error: string | null;
  child: ChildCard | null;
}

/**
 * يحلّ معرّف الطفل من مسار URL إلى بيانات الطفل (بما فيها المستوى) عبر قائمة الأبناء.
 * محمي بـ KIDS_ENABLED: لا يُطلق أي طلب عند تعطيل القسم.
 */
export function useChildLevel(childId: string | undefined): UseChildLevelResult {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [child, setChild] = useState<ChildCard | null>(null);

  useEffect(() => {
    if (!KIDS_ENABLED || !childId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    parentAPI.getChildren()
      .then((list: ChildCard[]) => {
        if (cancelled) return;
        const found = list.find((c) => c.id === Number(childId)) ?? null;
        setChild(found);
        setError(null);
      })
      .catch(() => {
        if (!cancelled) {
          setError('تعذر تحميل بيانات الطفل، يرجى المحاولة لاحقاً');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [childId]);

  return { loading, error, child };
}
