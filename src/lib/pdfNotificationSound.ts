/**
 * صوت تنبيه قصير (شبيه بصوت Messenger) عبر Web Audio API المدمجة في المتصفح (0 مكتبات خارجية).
 * - يحترم سياسة المتصفحات: لا يشغّل الصوت إلا بعد تفاعل سابق للمستخدم مع الصفحة.
 * - يحفظ تفضيل التشغيل/الإيقاف ومعرّفات الإشعارات التي سبق التنبيه لها في localStorage.
 */

const SOUND_PREF_KEY = 'providence_parent_pdf_sound_v1';
const SEEN_IDS_KEY = 'providence_parent_pdf_sound_seen_v1';
const MAX_SEEN_IDS = 100;

let sharedAudioCtx: AudioContext | null = null;
let userHasInteracted = false;
let unlockBound = false;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function ensureAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function initPdfSoundUnlock(): void {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;

  const unlock = () => {
    userHasInteracted = true;
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
}

export function isPdfSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setPdfSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // ignore storage failures
  }
}

/**
 * نغمة قصيرة مزدوجة صاعدة (شبيهة بـ Messenger pop-ding) باستخدام Web Audio API.
 * تُرجع true إذا تم تشغيل الصوت بنجاح، وfalse إن كان معطّلاً أو غير مسموح من المتصفح.
 */
export async function playPdfNotificationChime(options?: { force?: boolean }): Promise<boolean> {
  const force = Boolean(options?.force);
  if (!force && !isPdfSoundEnabled()) {
    return false;
  }
  if (!force && !userHasInteracted) {
    return false;
  }

  const ctx = ensureAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') {
      return false;
    }

    const now = ctx.currentTime;

    // النغمة الأولى (خفيفة وسريعة — 660Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(660, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.065);
    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.12);

    // النغمة الثانية (صاعدة واضحة — 1046.5Hz / C6)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.5, now + 0.085);
    gain2.gain.setValueAtTime(0.0001, now + 0.085);
    gain2.gain.linearRampToValueAtTime(0.22, now + 0.105);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.085);
    osc2.stop(now + 0.29);

    window.dispatchEvent(new CustomEvent('providence:pdf-sound-played', { detail: { at: Date.now() } }));
    return true;
  } catch {
    return false;
  }
}

function getSeenNotificationIds(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveSeenNotificationIds(ids: string[]): void {
  try {
    localStorage.setItem(SEEN_IDS_KEY, JSON.stringify(ids.slice(-MAX_SEEN_IDS)));
  } catch {
    // ignore
  }
}

export interface NotificationLike {
  id: string;
  type?: string;
  read_at?: string | null;
  data?: {
    type?: string;
  };
}

/**
 * يفحص قائمة الإشعارات ويشغّل الصوت مرة واحدة فقط عند اكتشاف إشعار PDF جديد غير مقروء.
 */
export async function chimeOnNewSchoolFileNotifications(
  notifications: NotificationLike[]
): Promise<boolean> {
  if (!Array.isArray(notifications) || notifications.length === 0) {
    return false;
  }

  const unreadPdfIds = notifications
    .filter(
      (n) =>
        n &&
        n.id &&
        !n.read_at &&
        (n.type === 'school_file' || n.data?.type === 'school_file')
    )
    .map((n) => String(n.id));

  if (unreadPdfIds.length === 0) {
    return false;
  }

  const seen = new Set(getSeenNotificationIds());
  const unseen = unreadPdfIds.filter((id) => !seen.has(id));
  if (unseen.length === 0) {
    return false;
  }

  if (!isPdfSoundEnabled()) {
    unseen.forEach((id) => seen.add(id));
    saveSeenNotificationIds(Array.from(seen));
    return false;
  }

  const played = await playPdfNotificationChime();
  if (played) {
    unseen.forEach((id) => seen.add(id));
    saveSeenNotificationIds(Array.from(seen));
  }
  return played;
}
