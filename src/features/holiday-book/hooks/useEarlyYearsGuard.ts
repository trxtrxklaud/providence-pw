import {
  useVerifiedKidsChild,
  type KidsAccessMode,
} from '../../../modules/kids/art/useVerifiedKidsChild';
import type { ChildCard } from '../../../services/parentApi';
import { isEarlyYearsLevel } from '../utils/latinDigits';

export interface EarlyYearsGuardState {
  loading: boolean;
  status: 'loading' | 'allowed' | 'forbidden';
  httpStatus: number;
  message: string | null;
  child: ChildCard | null;
  childIdNum: number | null;
  mode: KidsAccessMode;
  basePath: string;
  backToListPath: string;
}

/**
 * حارس الوصول لمرحلة الطفولة المبكرة (التحضيري/الروضة + السنة الأولى فقط).
 * يمنع تلاميذ السنة الثانية فما فوق برمز 403.
 */
export function useEarlyYearsGuard(
  rawChildId: string | undefined,
  explicitMode?: KidsAccessMode,
  forbiddenMessage?: string,
): EarlyYearsGuardState {
  const scope = useVerifiedKidsChild(rawChildId, explicitMode);

  if (scope.loading) {
    return {
      loading: true,
      status: 'loading',
      httpStatus: 200,
      message: null,
      child: null,
      childIdNum: scope.childIdNum,
      mode: scope.mode,
      basePath: scope.basePath,
      backToListPath: scope.backToListPath,
    };
  }

  if (!scope.authorized || !scope.childIdNum || !scope.child) {
    return {
      loading: false,
      status: 'forbidden',
      httpStatus: 403,
      message: scope.error || 'غير مصرح بالوصول إلى مساحة هذا التلميذ.',
      child: null,
      childIdNum: scope.childIdNum,
      mode: scope.mode,
      basePath: scope.basePath,
      backToListPath: scope.backToListPath,
    };
  }

  const childWithLevel = scope.child as ChildCard & { level_id?: number | null };
  const allowed = isEarlyYearsLevel(childWithLevel.level_id, scope.child.level);
  if (!allowed) {
    return {
      loading: false,
      status: 'forbidden',
      httpStatus: 403,
      message:
        forbiddenMessage ||
        'هذا المحتوى مخصّص لأقسام التحضيري والسنة الأولى فقط.',
      child: scope.child,
      childIdNum: scope.childIdNum,
      mode: scope.mode,
      basePath: scope.basePath,
      backToListPath: scope.backToListPath,
    };
  }

  return {
    loading: false,
    status: 'allowed',
    httpStatus: 200,
    message: null,
    child: scope.child,
    childIdNum: scope.childIdNum,
    mode: scope.mode,
    basePath: scope.basePath,
    backToListPath: scope.backToListPath,
  };
}
