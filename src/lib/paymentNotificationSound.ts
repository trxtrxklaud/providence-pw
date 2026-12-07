/**
 * صوت تنبيه طويل وواضح (3–5 ثوانٍ، متكرّر مرتين بأسلوب Messenger) عند تسجيل دفع قسط جديد
 * عبر Web Audio API المدمجة في المتصفح (0 مكتبات خارجية).
 * - يحترم سياسة المتصفحات: لا يشغّل الصوت إلا بعد تفاعل سابق للمستخدم مع الصفحة.
 * - يحفظ تفضيل التشغيل/الإيقاف ومعرّفات إشعارات الدفع التي سبق التنبيه لها في localStorage.
 */

const PAYMENT_SOUND_PREF_KEY = 'providence_parent_payment_sound_v1';
const PAYMENT_SEEN_IDS_KEY = 'providence_parent_payment_sound_seen_v1';
const MAX_SEEN_IDS = 100;

let sharedPaymentAudioCtx: AudioContext | null = null;
let paymentUserHasInteracted = false;
let paymentUnlockBound = false;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function ensurePaymentAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  if (!sharedPaymentAudioCtx) {
    try {
      sharedPaymentAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedPaymentAudioCtx;
}

export function initPaymentSoundUnlock(): void {
  if (paymentUnlockBound || typeof window === 'undefined') return;
  paymentUnlockBound = true;

  const unlock = () => {
    paymentUserHasInteracted = true;
    const ctx = ensurePaymentAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
}

export function isPaymentSoundEnabled(): boolean {
  try {
    return localStorage.getItem(PAYMENT_SOUND_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setPaymentSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PAYMENT_SOUND_PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // ignore storage failures
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * نغمة واضحة وطويلة (~4.0 ثوانٍ) تتكرر مرتين لتأكيد دفع القسط عبر Web Audio API.
 * الدورة الأولى: 0.00s -> 1.65s
 * فاصل قصير: 0.40s
 * الدورة الثانية: 2.05s -> 3.95s
 */
export async function playPaymentNotificationChime(options?: { force?: boolean }): Promise<boolean> {
  const force = Boolean(options?.force);
  if (!force && !isPaymentSoundEnabled()) {
    return false;
  }
  if (!force && !paymentUserHasInteracted) {
    return false;
  }

  const ctx = ensurePaymentAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') {
      return false;
    }

    const base = ctx.currentTime;
    const cycleOffsets = [0.0, 2.05];

    for (const offset of cycleOffsets) {
      const t = base + offset;
      // نغمة صاعدة مريحة وواضحة (C5 -> E5 -> G5 -> C6) مع بريق توافقي ناعم
      scheduleTone(ctx, 523.25, t + 0.00, 0.38, 0.22, 'sine');     // C5
      scheduleTone(ctx, 659.25, t + 0.22, 0.40, 0.24, 'sine');     // E5
      scheduleTone(ctx, 783.99, t + 0.44, 0.48, 0.26, 'sine');     // G5
      scheduleTone(ctx, 1046.5, t + 0.68, 1.00, 0.28, 'sine');     // C6 (رنين واضح)
      scheduleTone(ctx, 1318.5, t + 0.72, 0.90, 0.11, 'triangle'); // E6 (توافق دافئ)
    }

    window.dispatchEvent(
      new CustomEvent('providence:payment-sound-played', {
        detail: {
          at: Date.now(),
          durationMs: 3950,
          repeats: 2,
        },
      })
    );
    return true;
  } catch {
    return false;
  }
}

function getSeenPaymentNotificationIds(): string[] {
  try {
    const raw = localStorage.getItem(PAYMENT_SEEN_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveSeenPaymentNotificationIds(ids: string[]): void {
  try {
    localStorage.setItem(PAYMENT_SEEN_IDS_KEY, JSON.stringify(ids.slice(-MAX_SEEN_IDS)));
  } catch {
    // ignore
  }
}

export interface PaymentNotificationLike {
  id: string;
  type?: string;
  read_at?: string | null;
  data?: {
    type?: string;
  };
}

/**
 * يفحص قائمة الإشعارات ويشغّل النغمة الطويلة مرة واحدة عند اكتشاف إشعار دفع قسط جديد غير مقروء.
 */
export async function chimeOnNewPaymentNotifications(
  notifications: PaymentNotificationLike[]
): Promise<boolean> {
  if (!Array.isArray(notifications) || notifications.length === 0) {
    return false;
  }

  const unreadPaymentIds = notifications
    .filter(
      (n) =>
        n &&
        n.id &&
        !n.read_at &&
        (n.type === 'payment_recorded' || n.data?.type === 'payment_recorded')
    )
    .map((n) => String(n.id));

  if (unreadPaymentIds.length === 0) {
    return false;
  }

  const seen = new Set(getSeenPaymentNotificationIds());
  const unseen = unreadPaymentIds.filter((id) => !seen.has(id));
  if (unseen.length === 0) {
    return false;
  }

  if (!isPaymentSoundEnabled()) {
    unseen.forEach((id) => seen.add(id));
    saveSeenPaymentNotificationIds(Array.from(seen));
    return false;
  }

  const played = await playPaymentNotificationChime();
  if (played) {
    unseen.forEach((id) => seen.add(id));
    saveSeenPaymentNotificationIds(Array.from(seen));
  }
  return played;
}
