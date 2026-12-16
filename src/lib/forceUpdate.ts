export async function forceUpdate(): Promise<void> {
  if (typeof window === 'undefined') return;

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    window.location.reload();
    return;
  }

  let reg: ServiceWorkerRegistration | undefined;
  try {
    reg = await navigator.serviceWorker.getRegistration();
  } catch {
    window.location.reload();
    return;
  }

  if (!reg) {
    window.location.reload();
    return;
  }

  try {
    await reg.update();
  } catch {
    // تجاهل أخطاء الشبكة المؤقتة والمتابعة لتفعيل النسخة المنتظرة أو إعادة التحميل
  }

  if (reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  let reloaded = false;
  const reloadOnce = () => {
    if (reloaded) return;
    reloaded = true;
    try {
      window.sessionStorage.setItem('pwa_update_reloaded', '1');
    } catch {
      // ignore storage failures
    }
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
  window.setTimeout(reloadOnce, 2500);
}
