import { useEffect, useRef, useState } from 'react';
import {
  applyPwaUpdate,
  checkForPwaUpdateManually,
  isPwaUpdateAvailable,
} from '../components/PwaUpdatePrompt';

export type PullToRefreshStatus = 'idle' | 'pulling' | 'ready' | 'refreshing';

export interface PullToRefreshState {
  status: PullToRefreshStatus;
  pullDistance: number;
  label: string;
}

const PULL_THRESHOLD_PX = 70;
const MAX_PULL_PX = 110;
const RELOAD_GUARD_KEY = 'pwa_update_reloaded';

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], canvas',
    )
  ) {
    return true;
  }
  return false;
}

export function usePullToRefresh(): PullToRefreshState {
  const [status, setStatus] = useState<PullToRefreshStatus>('idle');
  const [pullDistance, setPullDistance] = useState(0);

  const startYRef = useRef<number | null>(null);
  const currentDistanceRef = useRef<number>(0);
  const refreshingRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const prevHtmlOverscroll = document.documentElement.style.overscrollBehaviorY;
    const prevBodyOverscroll = document.body.style.overscrollBehaviorY;
    document.documentElement.style.overscrollBehaviorY = 'contain';
    document.body.style.overscrollBehaviorY = 'contain';

    const resetPull = () => {
      startYRef.current = null;
      currentDistanceRef.current = 0;
      if (!refreshingRef.current) {
        setPullDistance(0);
        setStatus('idle');
      }
    };

    const runRefresh = async () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      setStatus('refreshing');
      setPullDistance(PULL_THRESHOLD_PX);

      try {
        const result = await checkForPwaUpdateManually();
        if (result === 'update-available' || isPwaUpdateAvailable()) {
          await applyPwaUpdate();
          return;
        }

        let alreadyReloaded = false;
        try {
          alreadyReloaded = window.sessionStorage.getItem(RELOAD_GUARD_KEY) === '1';
          if (!alreadyReloaded) {
            window.sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
          }
        } catch {
          // ignore storage errors
        }

        if (!alreadyReloaded) {
          window.location.reload();
          return;
        }
      } finally {
        refreshingRef.current = false;
        startYRef.current = null;
        currentDistanceRef.current = 0;
        setPullDistance(0);
        setStatus('idle');
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (refreshingRef.current) return;
      if (event.touches.length !== 1) return;
      if (window.scrollY > 0) return;
      if (isInteractiveTarget(event.target)) return;
      startYRef.current = event.touches[0].clientY;
      currentDistanceRef.current = 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (refreshingRef.current) return;
      if (startYRef.current === null || event.touches.length !== 1) return;
      if (window.scrollY > 0) {
        resetPull();
        return;
      }

      const deltaY = event.touches[0].clientY - startYRef.current;
      if (deltaY <= 0) {
        currentDistanceRef.current = 0;
        setPullDistance(0);
        setStatus('idle');
        return;
      }

      const clamped = Math.min(deltaY, MAX_PULL_PX);
      currentDistanceRef.current = clamped;
      setPullDistance(clamped);
      setStatus(clamped >= PULL_THRESHOLD_PX ? 'ready' : 'pulling');
    };

    const onTouchEnd = () => {
      if (refreshingRef.current) return;
      const dist = currentDistanceRef.current;
      startYRef.current = null;
      currentDistanceRef.current = 0;

      if (dist >= PULL_THRESHOLD_PX) {
        void runRefresh();
      } else {
        setPullDistance(0);
        setStatus('idle');
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', resetPull, { passive: true });

    return () => {
      document.documentElement.style.overscrollBehaviorY = prevHtmlOverscroll;
      document.body.style.overscrollBehaviorY = prevBodyOverscroll;
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', resetPull);
    };
  }, []);

  const label =
    status === 'refreshing'
      ? 'جارٍ التحديث...'
      : status === 'ready'
        ? 'أفلت للتحديث'
        : status === 'pulling'
          ? 'اسحب للتحديث'
          : '';

  return { status, pullDistance, label };
}

export default usePullToRefresh;
