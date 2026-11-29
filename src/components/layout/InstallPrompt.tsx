import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { Download, HelpCircle, Info, Share, X } from 'lucide-react';

const copy = {
  ar: {
    title: 'ثبّت تطبيق المدرسة على هاتفك',
    description: 'وصول أسرع من الشاشة الرئيسية. يمكنك الدخول دون تثبيت.',
    install: 'تثبيت التطبيق',
    help: 'طريقة التثبيت',
    continue: 'متابعة من المتصفح',
    close: 'إغلاق بطاقة التثبيت',
    ready: 'نافذة التثبيت متاحة عند الضغط على الزر.',
    unavailable: 'التثبيت المباشر غير متاح الآن؛ يمكنك عرض الطريقة أو متابعة الدخول.',
    ios: 'مشاركة ← إضافة إلى الشاشة الرئيسية ← إضافة',
    iosExtra: 'من قائمة المشاركة، اختر «إضافة إلى الشاشة الرئيسية». إذا ظهر خيار «فتح كتطبيق ويب»، فعّله ثم اضغط «إضافة».',
    iosOther: 'جرّب قائمة المشاركة في هذا المتصفح. إذا لم يظهر «إضافة إلى الشاشة الرئيسية»، انسخ الرابط وافتحه في Safari، ثم اتبع الخطوات أدناه.',
    embedded: 'أنت داخل متصفح مدمج. افتح قائمة التطبيق واختر «فتح في المتصفح»، أو انسخ الرابط وافتحه في Chrome على Android أو Safari على iPhone.',
    android: 'من قائمة المتصفح، ابحث عن «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» إن كان متاحاً. إذا لم يظهر، افتح الرابط في Chrome أو Edge المحدّث. عدم ظهور الخيار لا يعني أن التطبيق مثبّت.',
    desktop: 'من قائمة Chrome أو Edge، ابحث عن خيار تثبيت هذا الموقع إن كان متاحاً. على الهاتف، افتح الرابط في متصفح الهاتف. يمكنك دائماً متابعة الدخول هنا.',
    prompting: 'أكمل اختيارك في نافذة المتصفح.',
    accepted: 'تم قبول الطلب. أكمل التثبيت من المتصفح؛ لم يُؤكَّد اكتماله بعد.',
    error: 'لم تفتح نافذة التثبيت. استخدم إرشادات المتصفح أو تابع الدخول.',
    url: 'رابط الصفحة (للنسخ عند الحاجة)',
    controllerMissing: 'ميزة التثبيت غير متاحة مؤقتاً. يمكنك متابعة تسجيل الدخول من المتصفح.',
    closeNotice: 'إغلاق التنبيه',
  },
  fr: {
    title: 'Installez l’application de l’école sur votre téléphone',
    description: 'Un accès rapide depuis l’écran d’accueil. La connexion reste possible sans installation.',
    install: 'Installer l’application',
    help: 'Comment installer',
    continue: 'Continuer dans le navigateur',
    close: 'Fermer la carte d’installation',
    ready: 'La fenêtre d’installation s’ouvrira uniquement après votre clic.',
    unavailable: 'L’installation directe n’est pas disponible pour le moment. Consultez l’aide ou connectez-vous.',
    ios: 'Partager → Sur l’écran d’accueil → Ajouter',
    iosExtra: 'Dans le menu Partager, choisissez « Sur l’écran d’accueil ». Si « Ouvrir comme app web » apparaît, activez cette option, puis touchez « Ajouter ».',
    iosOther: 'Essayez le menu Partager de ce navigateur. Si « Sur l’écran d’accueil » est absent, copiez le lien dans Safari, puis suivez les étapes ci-dessous.',
    embedded: 'Ce lien est ouvert dans un navigateur intégré. Dans le menu de l’application, choisissez « Ouvrir dans le navigateur », ou copiez le lien dans Chrome sur Android ou Safari sur iPhone.',
    android: 'Dans le menu du navigateur, cherchez « Installer l’application » ou « Ajouter à l’écran d’accueil », si disponible. Sinon, ouvrez le lien dans Chrome ou Edge à jour. L’absence de cette option ne signifie pas que l’application est installée.',
    desktop: 'Dans le menu de Chrome ou Edge, cherchez l’option d’installation du site, si disponible. Sur un téléphone, ouvrez le lien dans son navigateur. Vous pouvez toujours vous connecter ici.',
    prompting: 'Faites votre choix dans la fenêtre du navigateur.',
    accepted: 'Demande acceptée. Terminez l’installation dans le navigateur ; son achèvement n’est pas encore confirmé.',
    error: 'La fenêtre n’a pas pu s’ouvrir. Consultez l’aide du navigateur ou connectez-vous.',
    url: 'Lien de cette page (à copier si nécessaire)',
    controllerMissing: 'L’installation est temporairement indisponible. Vous pouvez continuer à vous connecter dans le navigateur.',
    closeNotice: 'Fermer l’avis',
  },
};

function detectBrowser() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const embedded = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|TikTok|Bytedance|\bwv\b/i.test(ua) ||
    (ios && /AppleWebKit/i.test(ua) && !/Safari|CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua));
  const safari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) && !embedded;
  return { ios, android, embedded, safari };
}

const fallback: PwaInstallSnapshot = {
  ready: false,
  standalone: window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
  installed: false,
  dismissed: false,
  status: 'idle',
};
const noopSubscribe = () => () => {};
const fallbackSnapshot = () => fallback;

export const InstallPrompt = () => {
  const controller = window.providenceInstall;
  const state = useSyncExternalStore(
    controller?.subscribe ?? noopSubscribe,
    controller?.getSnapshot ?? fallbackSnapshot,
  );
  const [closed, setClosed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [browser] = useState(detectBrowser);
  // No global language switch exists in this baseline. Keep this choice local to the card.
  const [language, setLanguage] = useState<'ar' | 'fr'>(() =>
    document.documentElement.lang.startsWith('fr') ? 'fr' : 'ar');
  const headingId = useId();
  const helpId = useId();
  const t = copy[language];

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setLanguage(document.documentElement.lang.startsWith('fr') ? 'fr' : 'ar');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return () => observer.disconnect();
  }, []);

  if (closed || state.dismissed || state.installed || state.standalone) return null;

  // /pwa-install.js loads synchronously before the app bundle, so absence here means it failed.
  // Show only a small non-blocking notice: no install action and no guidance implying it works.
  if (!controller) {
    return (
      <div
        data-install-unavailable
        role="status"
        className="relative z-10 w-full max-w-md mx-auto my-3 flex items-start gap-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-2 text-slate-700 dark:text-slate-200"
        dir={language === 'ar' ? 'rtl' : 'ltr'}
        lang={language}
      >
        <Info className="mt-1 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-xs leading-6">{t.controllerMissing}</p>
        <button type="button" onClick={() => setClosed(true)} aria-label={t.closeNotice}
          className="flex h-11 w-11 -my-2 -me-2 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-pink-500">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const canInstall = state.ready && !browser.ios && !browser.embedded;
  const busy = state.status === 'prompting' || state.status === 'accepted';
  const statusText = state.status === 'error' ? t.error : busy ? t[state.status as 'prompting' | 'accepted'] :
    canInstall ? t.ready : browser.embedded ? t.embedded : browser.ios ?
      (browser.safari ? t.ios : t.iosOther) : t.unavailable;
  const dismiss = () => {
    controller?.dismiss();
    setClosed(true);
  };

  return (
    <section
      data-pwa-install-card
      aria-labelledby={headingId}
      className="relative z-10 w-full max-w-md mx-auto my-3 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-4 shadow-sm text-slate-900 dark:text-white"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language}
    >
      <div className="flex items-start gap-3">
        {logoFailed ? (
          <svg data-install-logo-fallback aria-hidden="true" width="44" height="44" viewBox="0 0 64 64"
            className="w-11 h-11 shrink-0 rounded-xl object-contain bg-white">
            <rect width="64" height="64" rx="12" fill="#f1f5f9" />
            <path d="M32 18c-6-4-14-4-21-2v29c7-2 15-2 21 2 6-4 14-4 21-2V16c-7-2-15-2-21 2Zm0 0v29" fill="none" stroke="#64748b" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        ) : (
          <img src="/icons/icon-192x192-v2.png" alt="" width="44" height="44"
            onError={() => setLogoFailed(true)}
            className="w-11 h-11 shrink-0 rounded-xl object-contain bg-white" />
        )}
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="text-sm font-bold leading-6">{t.title}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t.description}</p>
        </div>
        <button type="button" onClick={dismiss} aria-label={t.close}
          className="flex h-11 w-11 -m-2 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-pink-500">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p data-install-status role="status" className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-300">{statusText}</p>
      {browser.ios && !browser.safari && <p className="mt-1 text-xs font-semibold leading-6">{t.ios}</p>}

      <div className="mt-3 flex flex-col gap-1.5">
        {canInstall ? (
          <button type="button" data-install-action onClick={() => { void controller?.request(); }}
            style={{ backgroundColor: 'var(--role-primary, #c42e75)' }}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-white hover:brightness-95 focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2">
            <Download className="h-4 w-4" aria-hidden="true" />{t.install}
          </button>
        ) : !busy && (
          <button type="button" aria-expanded={expanded} aria-controls={helpId} onClick={() => setExpanded(!expanded)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-pink-500">
            {browser.ios ? <Share className="h-4 w-4" aria-hidden="true" /> : <HelpCircle className="h-4 w-4" aria-hidden="true" />}{t.help}
          </button>
        )}
        <button type="button" data-install-continue onClick={dismiss}
          className="min-h-11 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-pink-500">
          {t.continue}
        </button>
      </div>

      {expanded && !canInstall && !busy && (
        <div id={helpId} className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs leading-6">
          <p>{browser.embedded ? t.embedded : browser.ios ? t.iosExtra : browser.android ? t.android : t.desktop}</p>
          {browser.embedded && <>
            <p className="mt-2">{t.url}</p>
            <code dir="ltr" className="block select-text break-all font-sans">{window.location.origin + window.location.pathname}</code>
          </>}
        </div>
      )}
      <div className="mt-1 flex justify-end">
        <button type="button" onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
          lang={language === 'ar' ? 'fr' : 'ar'} aria-label={language === 'ar' ? 'Afficher l’aide en français' : 'عرض المساعدة بالعربية'}
          className="min-h-11 rounded-lg px-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline focus-visible:ring-2 focus-visible:ring-pink-500">
          {language === 'ar' ? 'Français' : 'العربية'}
        </button>
      </div>
    </section>
  );
};
