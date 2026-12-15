import type { MathDifficulty, TunisianYear } from './mathCurriculum';

export const KIDS_MATH_DB_NAME = 'providence_kids_math_v1';
export const KIDS_MATH_STORE_NAME = 'progress';
const KIDS_MATH_DB_VERSION = 1;

export interface KidsMathProgress {
  childId: number;
  parentId: number;
  year: TunisianYear;
  difficulty: MathDifficulty;
  correctStreak: number;
  wrongStreak: number;
  totalCorrect: number;
  totalAttempts: number;
  lastPlayedAt: string;
}

function openMathDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح لا يدعم IndexedDB'));
      return;
    }

    const request = indexedDB.open(KIDS_MATH_DB_NAME, KIDS_MATH_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(KIDS_MATH_STORE_NAME)) {
        db.createObjectStore(KIDS_MATH_STORE_NAME, { keyPath: 'childId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('تعذر فتح قاعدة بيانات الحساب الذهني'));
  });
}

export function createDefaultProgress(
  childId: number,
  parentId: number,
  defaultYear: TunisianYear,
): KidsMathProgress {
  return {
    childId,
    parentId,
    year: defaultYear,
    difficulty: 1,
    correctStreak: 0,
    wrongStreak: 0,
    totalCorrect: 0,
    totalAttempts: 0,
    lastPlayedAt: new Date().toISOString(),
  };
}

/**
 * قواعد التكيّف:
 * - 3 إجابات صحيحة متتالية: رفع الدرجة (+1) بحد أقصى 3.
 * - خطآن متتاليان: خفض الدرجة (-1) بحد أدنى 1.
 * - لا انتقال تلقائي إلى السنة التالية أبداً (تغيير السنة قرار الولي فقط).
 */
export function applyAnswerAdaptation(
  current: KidsMathProgress,
  isCorrect: boolean,
): KidsMathProgress {
  let difficulty: MathDifficulty = current.difficulty;
  let correctStreak = isCorrect ? current.correctStreak + 1 : 0;
  let wrongStreak = isCorrect ? 0 : current.wrongStreak + 1;

  if (correctStreak >= 3) {
    difficulty = Math.min(3, difficulty + 1) as MathDifficulty;
    correctStreak = 0;
  } else if (wrongStreak >= 2) {
    difficulty = Math.max(1, difficulty - 1) as MathDifficulty;
    wrongStreak = 0;
  }

  return {
    ...current,
    difficulty,
    correctStreak,
    wrongStreak,
    totalCorrect: current.totalCorrect + (isCorrect ? 1 : 0),
    totalAttempts: current.totalAttempts + 1,
    lastPlayedAt: new Date().toISOString(),
  };
}

export async function getMathProgress(
  childId: number,
  parentId: number,
  defaultYear: TunisianYear,
): Promise<KidsMathProgress> {
  const db = await openMathDb();
  try {
    return await new Promise<KidsMathProgress>((resolve, reject) => {
      const tx = db.transaction(KIDS_MATH_STORE_NAME, 'readonly');
      const store = tx.objectStore(KIDS_MATH_STORE_NAME);
      const req = store.get(childId);

      req.onsuccess = () => {
        const found = req.result as KidsMathProgress | undefined;
        if (!found || found.parentId !== parentId) {
          resolve(createDefaultProgress(childId, parentId, defaultYear));
          return;
        }
        resolve(found);
      };
      req.onerror = () => reject(req.error ?? new Error('تعذر قراءة تقدم الطفل'));
    });
  } finally {
    db.close();
  }
}

export async function saveMathProgress(progress: KidsMathProgress): Promise<KidsMathProgress> {
  const db = await openMathDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KIDS_MATH_STORE_NAME, 'readwrite');
      const store = tx.objectStore(KIDS_MATH_STORE_NAME);
      store.put(progress);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('تعذر حفظ تقدم الحساب الذهني'));
    });
    return progress;
  } finally {
    db.close();
  }
}
