export async function forceUpdate(): Promise<void> {
  if (typeof window === 'undefined') return;

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    window.location.reload();
    return;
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

  // جدولة المستمع والمهلة فوراً حتى لا يعلّق التحديث إذا استغرق reg.update() وقتاً طويلاً
  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
  window.setTimeout(reloadOnce, 2500);

  let reg: ServiceWorkerRegistration | undefined;
  try {
    reg = await navigator.serviceWorker.getRegistration();
  } catch {
    reloadOnce();
    return;
  }

  if (!reg) {
    reloadOnce();
    return;
  }

  try {
    await Promise.race([
      reg.update(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch {
    // تجاهل أخطاء الشبكة المؤقتة والمتابعة لتفعيل النسخة المنتظرة أو إعادة التحميل
  }

  if (reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }
}
