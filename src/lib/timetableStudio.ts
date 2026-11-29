// استوديو الجداول — يعمل كلياً داخل التطبيق ودون إنترنت.
// بوت تعبئة ذكية + تخزين محلي (localStorage) — لا يمس المنصة.

export interface StudioSubject {
  id: string;
  name: string;
  hours: number;
  color: string;
}

export type StudioGrid = (string | null)[][]; // [day][slot] → subjectId

export interface StudioTable {
  id: string;
  title: string;
  endTime: DayEnd;
  /** المستوى والقسم للمطابقة التلقائية مع حسابات الأولياء والمعلمين. */
  level: string;
  section: string;
  days: string[];
  slots: string[];
  subjects: StudioSubject[];
  grid: StudioGrid;
  updatedAt: string;
}

/** مفتاح مطابقة normalized: مستوى + قسم. */
export const sectionKey = (level: string | null | undefined, section: string | null | undefined): string => {
  const norm = (s: string | null | undefined) =>
    (s ?? '').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();
  return `${norm(level)}|${norm(section)}`;
};

export const WEEK_DAYS = [
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export const DEFAULT_SLOTS = [
  '08:00 – 10:00',
  '10:00 – 12:00',
  'استراحة الغداء 12:00 – 13:00',
  '13:00 – 15:00',
  '15:00 – 17:00',
];

/** أي حصة تحمل «استراحة» أو «راحة» تُعامل كعمود مقفل يتخطاه البوت. */
export const isBreakSlot = (label: string): boolean =>
  /استراحة|راحة|pause|break/i.test(label || '');

/** نهاية الدوام الصباحي للقسم: 12:00 أو 13:00 أو يوم كامل 17:00. */
export type DayEnd = '12:00' | '13:00' | '17:00';

export const DAY_ENDS: { value: DayEnd; label: string }[] = [
  { value: '12:00', label: 'صباحي — حتى 12:00' },
  { value: '13:00', label: 'صباحي — حتى 13:00' },
  { value: '17:00', label: 'يوم كامل — حتى 17:00' },
];

/** بداية الحصة بالدقائق من label بصيغة «HH:MM – ...». */
const parseStart = (label: string): number | null => {
  const m = (label || '').match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
};

const toMin = (t: DayEnd): number => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export type SlotKind = 'teach' | 'break' | 'off';

/**
 * طبيعة العمود حسب نهاية الدوام:
 * - بعد النهاية → مقفل (خارج الدوام).
 * - الاستراحة تبقى مقفلة، إلا حصة 12:00 عند نهاية 13:00 فتصبح تدريساً.
 */
export const slotKind = (label: string, end: DayEnd): SlotKind => {
  const start = parseStart(label);
  if (start !== null && start >= toMin(end)) return 'off';
  if (isBreakSlot(label) && !(end === '13:00' && start === 720)) return 'break';
  return 'teach';
};

/** الشبكة الوطنية التقريبية للابتدائي التونسي (24 حصة/أسبوع بنظام الساعتين). */
export const DEFAULT_SUBJECTS: StudioSubject[] = [
  { id: 'ar', name: 'العربية', hours: 6, color: '#55db9c' },
  { id: 'fr', name: 'الفرنسية', hours: 6, color: '#4da2ff' },
  { id: 'math', name: 'الرياضيات', hours: 4, color: '#ffd731' },
  { id: 'sci', name: 'الإيقاظ العلمي', hours: 2, color: '#e9ccff' },
  { id: 'isl', name: 'التربية الإسلامية', hours: 1, color: '#ffffff' },
  { id: 'civ', name: 'التربية المدنية', hours: 1, color: '#ffffff' },
  { id: 'hg', name: 'التاريخ والجغرافيا', hours: 1, color: '#fb4903' },
  { id: 'en', name: 'الإنجليزية', hours: 1, color: '#5c4ade' },
  { id: 'art', name: 'التشكيلية', hours: 1, color: '#ffffff' },
  { id: 'sport', name: 'الرياضة', hours: 1, color: '#000000' },
];

export const PALETTE = [
  '#55db9c',
  '#4da2ff',
  '#ffd731',
  '#e9ccff',
  '#fb4903',
  '#5c4ade',
  '#ffffff',
  '#000000',
];

/** مولّد عشوائي ببذرة — نفس البذرة = نفس الجدول. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface FillResult {
  grid: StudioGrid;
  /** حصص لم تجد مكاناً (مجموع الساعات > الخلايا). */
  unplaced: { subjectId: string; count: number }[];
}

/**
 * بوت التعبئة الذكية:
 * - يوزع حصص كل مادة على أيام مختلفة أولاً (حصة واحدة/يوم كحد مفضل).
 * - يتجنب تكرار نفس المادة في خليتين متتاليتين بنفس اليوم.
 * - المواد ذات الساعات الكبرى (لغات) تُعطى أولوية الصباح.
 */
export function autoFill(
  subjects: StudioSubject[],
  dayCount: number,
  slotCount: number,
  seed: number = Date.now() % 100000,
  kindAt: (slotIndex: number) => SlotKind = () => 'teach',
): FillResult {
  const rand = mulberry32(seed);
  const grid: StudioGrid = Array.from({ length: dayCount }, () =>
    Array<string | null>(slotCount).fill(null),
  );

  // قائمة الحصص مرتبة: الأكبر ساعات أولاً، وبعثرة خفيفة للتنويع
  const sessions: string[] = [];
  const ordered = [...subjects]
    .filter((s) => s.hours > 0)
    .sort((a, b) => b.hours - a.hours || rand() - 0.5);
  for (const s of ordered) {
    for (let i = 0; i < Math.round(s.hours); i++) sessions.push(s.id);
  }
  // خلط محافظ على الأولوية العامة
  for (let i = sessions.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [sessions[i], sessions[j]] = [sessions[j], sessions[i]];
  }

  const dayCountOf = (day: number, id: string) =>
    grid[day].filter((c) => c === id).length;

  const unplacedMap = new Map<string, number>();

  for (const id of sessions) {
    let placed = false;
    // ترتيب الأيام بعشوائية خفيفة كل حصة لتفادي التكتل
    const dayOrder = Array.from({ length: dayCount }, (_, d) => d).sort(
      () => rand() - 0.5,
    );
    for (const d of dayOrder) {
      if (dayCountOf(d, id) >= 2) continue; // حد مفضل: حصتان/يوم كأقصى
      for (let s = 0; s < slotCount; s++) {
        if (kindAt(s) !== 'teach') continue; // استراحة أو خارج الدوام
        if (grid[d][s] !== null) continue;
        const prev = s > 0 ? grid[d][s - 1] : null;
        if (prev === id) continue; // لا حصتين متتاليتين
        if (dayCountOf(d, id) >= 1 && rand() < 0.7) continue; // فضّل يوماً جديداً
        grid[d][s] = id;
        placed = true;
        break;
      }
      if (placed) break;
    }
    if (!placed) unplacedMap.set(id, (unplacedMap.get(id) ?? 0) + 1);
  }

  return {
    grid,
    unplaced: [...unplacedMap.entries()].map(([subjectId, count]) => ({
      subjectId,
      count,
    })),
  };
}

// ── التخزين المحلي ──
const KEY = 'providence_timetables_v1';

export function listTables(): StudioTable[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveTable(t: StudioTable): void {
  const all = listTables().filter((x) => x.id !== t.id);
  all.unshift({ ...t, updatedAt: new Date().toISOString() });
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // امتلاء التخزين — نتجاهل بصمت
  }
}

export function deleteTable(id: string): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(listTables().filter((x) => x.id !== id)),
    );
  } catch {
    // تجاهل
  }
}

export const newId = () =>
  `tt-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;

// ── الجداول المستوردة (من أكواد المشاركة) ──
const SHARED_KEY = 'providence_shared_timetables_v1';

export function listShared(): StudioTable[] {
  try {
    const raw = localStorage.getItem(SHARED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** إيجاد جدول مستورد يطابق مستوى وقسماً. */
export function findShared(level: string | null | undefined, section: string | null | undefined): StudioTable | null {
  const k = sectionKey(level, section);
  if (k === '|') return null;
  return listShared().find((t) => sectionKey(t.level, t.section) === k) ?? null;
}

/** ترميز جدول مشاركة إلى كود نصي قابل للنسخ. */
export function encodeShare(t: StudioTable): string {
  const compact = {
    v: 1,
    title: t.title,
    endTime: t.endTime,
    level: t.level,
    section: t.section,
    days: t.days,
    slots: t.slots,
    subjects: t.subjects,
    grid: t.grid,
  };
  const json = JSON.stringify(compact);
  // دعم العربية: ترميز آمن عبر encodeURIComponent قبل base64
  return btoa(encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(Number(`0x${h}`))));
}

/** فك كود مشاركة إلى جدول. يرمي خطأً عند كود غير صالح. */
export function decodeShare(code: string): StudioTable {
  const clean = code.trim().replace(/\s+/g, '');
  const bin = atob(clean);
  const json = decodeURIComponent(
    bin.split('').map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
  );
  const o = JSON.parse(json);
  if (!o || o.v !== 1 || !Array.isArray(o.days) || !Array.isArray(o.slots) || !Array.isArray(o.grid)) {
    throw new Error('bad-code');
  }
  return {
    id: newId(),
    title: String(o.title ?? 'جدول مستورد'),
    endTime: o.endTime === '12:00' || o.endTime === '13:00' ? o.endTime : '17:00',
    level: String(o.level ?? ''),
    section: String(o.section ?? ''),
    days: o.days,
    slots: o.slots,
    subjects: Array.isArray(o.subjects) ? o.subjects : [],
    grid: o.grid,
    updatedAt: new Date().toISOString(),
  };
}

/** حفظ جدول مستورد (يستبدل ما يطابق قسمه). */
export function saveShared(t: StudioTable): StudioTable[] {
  const k = sectionKey(t.level, t.section);
  const all = listShared().filter((x) => sectionKey(x.level, x.section) !== k);
  all.unshift({ ...t, updatedAt: new Date().toISOString() });
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify(all));
  } catch {
    // تجاهل
  }
  return all;
}

export function deleteShared(id: string): StudioTable[] {
  const all = listShared().filter((x) => x.id !== id);
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify(all));
  } catch {
    // تجاهل
  }
  return all;
}
