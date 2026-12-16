const latinNumberFormatter = new Intl.NumberFormat('ar-TN-u-nu-latn', {
  useGrouping: false,
});

const latinDateFormatter = new Intl.DateTimeFormat('ar-TN-u-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatLatinNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return latinNumberFormatter.format(value);
}

export function formatLatinRatio(score: number, total: number): string {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeScore = Math.max(0, Math.min(safeTotal, Math.floor(score)));
  return `${formatLatinNumber(safeScore)}/${formatLatinNumber(safeTotal)}`;
}

export function formatLatinTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const mm = mins < 10 ? `0${formatLatinNumber(mins)}` : formatLatinNumber(mins);
  const ss = secs < 10 ? `0${formatLatinNumber(secs)}` : formatLatinNumber(secs);
  return `${mm}:${ss}`;
}

export function formatLatinDate(input: Date | string | number): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return latinDateFormatter.format(date);
}

export const FIRST_YEAR_LEVEL_ID = 1;
export const PRESCHOOL_LEVEL_IDS: readonly number[] = [10, 11, 12];

export function isFirstYearLevel(levelId?: number | null, levelName?: string | null): boolean {
  if (typeof levelId === 'number' && Number.isFinite(levelId)) {
    return levelId === FIRST_YEAR_LEVEL_ID;
  }
  const normalized = (levelName ?? '').trim();
  if (!normalized) return false;
  return normalized.includes('السنة الأولى') || normalized === 'الأولى' || normalized.toUpperCase() === 'L1';
}

export function isEarlyYearsLevel(levelId?: number | null, levelName?: string | null): boolean {
  if (typeof levelId === 'number' && Number.isFinite(levelId)) {
    return levelId === FIRST_YEAR_LEVEL_ID || PRESCHOOL_LEVEL_IDS.includes(levelId);
  }
  const normalized = (levelName ?? '').trim().toLowerCase();
  if (!normalized) return false;
  return (
    isFirstYearLevel(null, levelName) ||
    normalized.includes('روضة') ||
    normalized.includes('تحضير') ||
    normalized.includes('تمهيد') ||
    normalized.includes('maternelle') ||
    normalized.includes('pre-school') ||
    normalized.includes('preschool')
  );
}
