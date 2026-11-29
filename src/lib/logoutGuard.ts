import { useAuthStore } from '@/store/useAuthStore';
import {
  getUnsyncedOperationsForCurrentUser,
  type OfflineSyncItem,
} from './offlineSyncQueue';

type LogoutWarningRequest = {
  items: OfflineSyncItem[];
  onConfirmRedirect?: () => void;
};

type Listener = (req: LogoutWarningRequest | null) => void;

const listeners = new Set<Listener>();
let activeRequest: LogoutWarningRequest | null = null;

function notify(req: LogoutWarningRequest | null) {
  activeRequest = req;
  listeners.forEach((cb) => {
    try {
      cb(req);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeLogoutWarning(cb: Listener): () => void {
  listeners.add(cb);
  cb(activeRequest);
  return () => {
    listeners.delete(cb);
  };
}

export function dismissLogoutWarning(): void {
  notify(null);
}

/**
 * يفحص وجود عمليات حضور أو واجبات غير متزامنة قبل تنفيذ الخروج:
 * - إن لم توجد سجلات معلقة: يسجّل الخروج فوراً كالمعتاد.
 * - إن وُجدت سجلات غير متزامنة: يفتح تحذيراً واضحاً للمستخدم ولا يحذف السجلات.
 */
export async function requestSafeLogout(onAfterLogout?: () => void): Promise<void> {
  const unsynced = await getUnsyncedOperationsForCurrentUser();
  if (unsynced.length === 0) {
    await useAuthStore.getState().logout();
    onAfterLogout?.();
    return;
  }

  notify({
    items: unsynced,
    onConfirmRedirect: onAfterLogout,
  });
}

export async function confirmSafeLogout(): Promise<void> {
  const redirect = activeRequest?.onConfirmRedirect;
  notify(null);
  await useAuthStore.getState().logout();
  redirect?.();
}
