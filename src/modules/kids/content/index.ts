import type { KidsGame, KidsLevel, KidsStory } from '../types';
import { LEVEL_1_GAMES, LEVEL_1_STORIES } from './level1';
import { LEVEL_2_GAMES, LEVEL_2_STORIES } from './level2';
import { LEVEL_3_GAMES, LEVEL_3_STORIES } from './level3';
import { LEVEL_4_GAMES, LEVEL_4_STORIES } from './level4';
import { LEVEL_5_GAMES, LEVEL_5_STORIES } from './level5';
import { LEVEL_6_GAMES, LEVEL_6_STORIES } from './level6';

export const GAMES_BY_LEVEL: Record<KidsLevel, KidsGame[]> = {
  1: LEVEL_1_GAMES,
  2: LEVEL_2_GAMES,
  3: LEVEL_3_GAMES,
  4: LEVEL_4_GAMES,
  5: LEVEL_5_GAMES,
  6: LEVEL_6_GAMES,
};

export const STORIES_BY_LEVEL: Record<KidsLevel, KidsStory[]> = {
  1: LEVEL_1_STORIES,
  2: LEVEL_2_STORIES,
  3: LEVEL_3_STORIES,
  4: LEVEL_4_STORIES,
  5: LEVEL_5_STORIES,
  6: LEVEL_6_STORIES,
};

/**
 * يحول سلسلة المستوى (من التسجيل) إلى سنة دراسية 1-6.
 * يطابق نفس منطق KidsChildrenPage: رقم أولاً، ثم كلمات عربية/إنجليزية.
 */
export function gradeFromLevel(level: string): KidsLevel | null {
  const s = (level || '').trim().toLowerCase();
  if (!s || s === 'غير محدد') return null;

  const match = s.match(/(\d+)/);
  if (match && match[1]) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 6) return n as KidsLevel;
    return null;
  }

  if (s.includes('الأولى') || s.includes('اولى') || s.includes('first')) return 1;
  if (s.includes('الثانية') || s.includes('ثانية') || s.includes('second')) return 2;
  if (s.includes('الثالثة') || s.includes('ثالثة') || s.includes('third')) return 3;
  if (s.includes('الرابعة') || s.includes('رابعة') || s.includes('fourth')) return 4;
  if (s.includes('الخامسة') || s.includes('خامسة') || s.includes('fifth')) return 5;
  if (s.includes('السادس') || s.includes('سادس') || s.includes('sixth')) return 6;

  return null;
}
