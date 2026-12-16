import { useEffect, useState } from 'react';
import api from '../../../services/api';
import {
  useVerifiedKidsChild,
  type KidsAccessMode,
} from '../../../modules/kids/art/useVerifiedKidsChild';
import type { ChildCard } from '../../../services/parentApi';
import { FIRST_YEAR_LEVEL_ID } from '../utils/latinDigits';
import {
  EMPTY_HOLIDAY_BOOK_OVERLAY,
  normalizeOverlayState,
  type HolidayBookOverlayState,
} from '../api/holidayBookApi';

export interface FirstYearGuardState {
  loading: boolean;
  status: 'loading' | 'allowed' | 'forbidden';
  httpStatus: number;
  message: string | null;
  child: ChildCard | null;
  childIdNum: number | null;
  mode: KidsAccessMode;
  basePath: string;
  backToListPath: string;
  initialOverlay: HolidayBookOverlayState;
}

interface FirstYearMaterialsResponse {
  authorized?: boolean;
  student_id?: number;
  level_id?: number;
  level_name?: string;
  modules?: string[];
  holiday_book?: Partial<HolidayBookOverlayState>;
}

/**
 * حارس مسار مزدوج لمحتوى السنة الأولى فقط:
 * 1) يتحقق من صلاحية الدور والطفل عبر useVerifiedKidsChild.
 * 2) يتحقق خادمياً عبر GET /mobile/first-year/students/{id}/materials (يعيد 403 لأي مستوى غير السنة الأولى أو مستخدم غير مصرح).
 */
export function useFirstYearGuard(
  rawChildId: string | undefined,
  explicitMode?: KidsAccessMode,
): FirstYearGuardState {
  const childScope = useVerifiedKidsChild(rawChildId, explicitMode);
  const [serverCheck, setServerCheck] = useState<{
    loading: boolean;
    allowed: boolean;
    httpStatus: number;
    message: string | null;
    initialOverlay: HolidayBookOverlayState;
  }>({
    loading: true,
    allowed: false,
    httpStatus: 200,
    message: null,
    initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
  });

  useEffect(() => {
    if (childScope.loading) {
      setServerCheck({
        loading: true,
        allowed: false,
        httpStatus: 200,
        message: null,
        initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
      });
      return;
    }

    if (!childScope.authorized || !childScope.childIdNum) {
      setServerCheck({
        loading: false,
        allowed: false,
        httpStatus: 403,
        message: childScope.error || 'غير مصرح بالوصول إلى مساحة هذا التلميذ.',
        initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
      });
      return;
    }

    let cancelled = false;
    setServerCheck({
      loading: true,
      allowed: false,
      httpStatus: 200,
      message: null,
      initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
    });

    api
      .get<FirstYearMaterialsResponse>(
        `/mobile/first-year/students/${childScope.childIdNum}/materials`,
      )
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        const ok =
          Boolean(data?.authorized) &&
          Number(data?.level_id) === FIRST_YEAR_LEVEL_ID &&
          Array.isArray(data?.modules);
        if (ok) {
          setServerCheck({
            loading: false,
            allowed: true,
            httpStatus: 200,
            message: null,
            initialOverlay: normalizeOverlayState(data?.holiday_book),
          });
        } else {
          setServerCheck({
            loading: false,
            allowed: false,
            httpStatus: 403,
            message: 'هذا المحتوى مخصص لتلاميذ السنة الأولى فقط.',
            initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const maybeErr = err as { response?: { status?: number; data?: { message?: string } } };
        const status = maybeErr.response?.status ?? 403;
        const msg =
          maybeErr.response?.data?.message ||
          'هذا المحتوى مخصص لتلاميذ السنة الأولى فقط.';
        setServerCheck({
          loading: false,
          allowed: false,
          httpStatus: status === 403 ? 403 : status,
          message: msg,
          initialOverlay: EMPTY_HOLIDAY_BOOK_OVERLAY,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [childScope.loading, childScope.authorized, childScope.childIdNum, childScope.error]);

  const loading = childScope.loading || serverCheck.loading;
  const status = loading ? 'loading' : serverCheck.allowed ? 'allowed' : 'forbidden';

  return {
    loading,
    status,
    httpStatus: serverCheck.httpStatus,
    message: serverCheck.message,
    child: childScope.child,
    childIdNum: childScope.childIdNum,
    mode: childScope.mode,
    basePath: childScope.basePath,
    backToListPath: childScope.backToListPath,
    initialOverlay: serverCheck.initialOverlay,
  };
}
