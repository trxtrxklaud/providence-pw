/**
 * مصدر واحد للحالة البصرية: دور المستخدم + الوضع الليلي + لون شريط النظام.
 * المتغيّرات اللونية نفسها معرّفة في styles/enaya-identity.css وتُقرأ من [data-role].
 */
const THEME_STORAGE_KEY = 'theme';

function metaThemeColor(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
}

export function applyRoleTheme(role?: string | null): void {
  const root = document.documentElement;
  if (role) {
    root.dataset.role = role;
  } else {
    delete root.dataset.role;
  }
  // شريط النظام يبقى حبريًا في كل الأدوار (نفس شريط النموذج العلوي)
  const meta = metaThemeColor();
  if (meta) meta.setAttribute('content', '#0e0e16');
}

export function isDarkMode(): boolean {
  if (document.documentElement.classList.contains('dark')) return true;
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function setDarkMode(next: boolean): boolean {
  document.documentElement.classList.toggle('dark', next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
  } catch {
    /* التخزين معطّل (وضع تصفح خاص) — الوضع يعمل لهذه الجلسة فقط */
  }
  return next;
}

export function initTheme(role?: string | null): void {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const prefersDark =
    stored === null && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
  setDarkMode(stored === 'dark' || prefersDark);
  applyRoleTheme(role);
}
