/**
 * صوت تنبيه طويل وواضح (~4 ثوانٍ، متكرر مرتين) عبر Web Audio API عند تصدير نتيجة جديدة للتلميذ.
 * - مستقل تماماً عن أصوات ملفات PDF والدفع (0 مكتبات خارجية).
 * - يحترم سياسة المتصفحات (تفاعل مسبق) ويمنع تكرار التنبيه لنفس الإشعار.
 */

const RESULT_SOUND_PREF_KEY = 'providence_parent_result_sound_v1';
const RESULT_SEEN_IDS_KEY = 'providence_parent_result_sound_seen_v1';
const MAX_SEEN_IDS = 100;

let sharedResultAudioCtx: AudioContext | null = null;
let resultUserInteracted = false;
let resultUnlockBound = false;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function ensureResultAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  if (!sharedResultAudioCtx) {
    try {
      sharedResultAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedResultAudioCtx;
}

export function initResultSoundUnlock(): void {
  if (resultUnlockBound || typeof window === 'undefined') return;
  resultUnlockBound = true;

  const unlock = () => {
    resultUserInteracted = true;
    const ctx = ensureResultAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
}

export function isResultSoundEnabled(): boolean {
  try {
    return localStorage.getItem(RESULT_SOUND_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  peak: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/**
 * نغمة واضحة وطويلة (~4 ثوانٍ، متكررة مرتين) عند وصول نتيجة جديدة للتلميذ.
 */
export async function playResultNotificationChime(options?: { force?: boolean }): Promise<boolean> {
  const force = Boolean(options?.force);
  if (!force && !isResultSoundEnabled()) return false;
  if (!force && !resultUserInteracted) return false;

  const ctx = ensureResultAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') return false;

    const base = ctx.currentTime;
    const cycles = [0.0, 2.05];
    for (const offset of cycles) {
      const t = base + offset;
      scheduleNote(ctx, 587.33, t + 0.00, 0.36, 0.22, 'sine');     // D5
      scheduleNote(ctx, 739.99, t + 0.22, 0.38, 0.24, 'sine');     // F#5
      scheduleNote(ctx, 880.00, t + 0.44, 0.48, 0.26, 'sine');     // A5
      scheduleNote(ctx, 1174.66, t + 0.68, 1.00, 0.28, 'sine');    // D6
      scheduleNote(ctx, 1479.98, t + 0.72, 0.90, 0.10, 'triangle');// F#6
    }

    window.dispatchEvent(
      new CustomEvent('providence:result-sound-played', {
        detail: { at: Date.now(), durationMs: 3950, repeats: 2 },
      })
    );
    return true;
  } catch {
    return false;
  }
}

function getSeenIds(): string[] {
  try {
    const raw = localStorage.getItem(RESULT_SEEN_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveSeenIds(ids: string[]): void {
  try {
    localStorage.setItem(RESULT_SEEN_IDS_KEY, JSON.stringify(ids.slice(-MAX_SEEN_IDS)));
  } catch {
    // ignore
  }
}

export interface ResultNotificationLike {
  id: string;
  type?: string;
  read_at?: string | null;
  data?: { type?: string };
}

export async function chimeOnNewResultNotifications(
  notifications: ResultNotificationLike[]
): Promise<boolean> {
  if (!Array.isArray(notifications) || notifications.length === 0) return false;

  const unreadIds = notifications
    .filter(
      (n) =>
        n &&
        n.id &&
        !n.read_at &&
        (n.type === 'student_result_published' || n.data?.type === 'student_result_published')
    )
    .map((n) => String(n.id));

  if (unreadIds.length === 0) return false;

  const seen = new Set(getSeenIds());
  const unseen = unreadIds.filter((id) => !seen.has(id));
  if (unseen.length === 0) return false;

  if (!isResultSoundEnabled()) {
    unseen.forEach((id) => seen.add(id));
    saveSeenIds(Array.from(seen));
    return false;
  }

  const played = await playResultNotificationChime();
  if (played) {
    unseen.forEach((id) => seen.add(id));
    saveSeenIds(Array.from(seen));
  }
  return played;
}
