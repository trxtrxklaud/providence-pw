import type { MuseumDrawingRecord, MuseumDrawingSummary } from './types';

export const KIDS_ART_DB_NAME = 'providence_kids_art_v1';
export const KIDS_ART_STORE_NAME = 'drawings';
const KIDS_ART_DB_VERSION = 2;
export const MAX_DRAWINGS_PER_CHILD = 100;
export const MAX_PNG_DIMENSION = 1600;
export const STORAGE_WARNING_THRESHOLD = 0.8;

export interface StorageUsageInfo {
  usage: number;
  quota: number;
  ratio: number;
  percent: number;
  isNearLimit: boolean;
}

export async function checkStorageUsage(): Promise<StorageUsageInfo | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.estimate !== 'function'
  ) {
    return null;
  }
  try {
    const est = await navigator.storage.estimate();
    const usage = typeof est.usage === 'number' ? est.usage : 0;
    const quota = typeof est.quota === 'number' ? est.quota : 0;
    if (quota <= 0) return null;
    const ratio = usage / quota;
    const percent = Math.min(100, Math.round(ratio * 100));
    return {
      usage,
      quota,
      ratio,
      percent,
      isNearLimit: ratio >= STORAGE_WARNING_THRESHOLD,
    };
  } catch {
    return null;
  }
}

export class StorageQuotaError extends Error {
  constructor() {
    super('مساحة التخزين على هذا الجهاز ممتلئة. يُنصح بتصدير بعض الرسومات أو حذف رسومات قديمة.');
    this.name = 'StorageQuotaError';
  }
}

function isQuotaError(err: unknown): boolean {
  if (err instanceof DOMException) {
    return err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

function openArtDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('المتصفح لا يدعم التخزين المحلي IndexedDB'));
      return;
    }

    const request = indexedDB.open(KIDS_ART_DB_NAME, KIDS_ART_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      let store: IDBObjectStore;
      if (!db.objectStoreNames.contains(KIDS_ART_STORE_NAME)) {
        store = db.createObjectStore(KIDS_ART_STORE_NAME, { keyPath: 'id' });
      } else {
        store = request.transaction!.objectStore(KIDS_ART_STORE_NAME);
      }

      if (!store.indexNames.contains('childId')) {
        store.createIndex('childId', 'childId', { unique: false });
      }
      if (!store.indexNames.contains('createdAt')) {
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('تعذر فتح قاعدة بيانات المتحف'));
  });
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `art_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface SaveDrawingInput {
  childId: number;
  parentId: number;
  title: string;
  pngBlob: Blob;
  thumbBlob: Blob;
  width: number;
  height: number;
}

export interface SaveDrawingResult {
  record: MuseumDrawingRecord;
  evictedTitles: string[];
}

export async function listByChild(
  childId: number,
  parentId: number,
): Promise<MuseumDrawingSummary[]> {
  const db = await openArtDb();
  try {
    return await new Promise<MuseumDrawingSummary[]>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readonly');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      const index = store.index('childId');
      const req = index.getAll(childId);

      req.onsuccess = () => {
        const rows = (req.result as MuseumDrawingRecord[])
          .filter(
            (item) =>
              item.childId === childId &&
              item.parentId === parentId &&
              item.thumbBlob instanceof Blob,
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map<MuseumDrawingSummary>((item) => ({
            id: item.id,
            childId: item.childId,
            parentId: item.parentId,
            title: item.title,
            kind: item.kind,
            thumbBlob: item.thumbBlob,
            width: item.width,
            height: item.height,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          }));
        resolve(rows);
      };
      req.onerror = () => reject(req.error ?? new Error('تعذر قراءة رسومات الطفل'));
    });
  } finally {
    db.close();
  }
}

export async function getDrawing(
  id: string,
  childId: number,
  parentId: number,
): Promise<MuseumDrawingRecord | null> {
  const db = await openArtDb();
  try {
    return await new Promise<MuseumDrawingRecord | null>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readonly');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => {
        const rec = (req.result as MuseumDrawingRecord | undefined) ?? null;
        if (!rec || rec.childId !== childId || rec.parentId !== parentId) {
          resolve(null);
          return;
        }
        resolve(rec);
      };
      req.onerror = () => reject(req.error ?? new Error('تعذر قراءة الرسمة'));
    });
  } finally {
    db.close();
  }
}

export async function countByChild(childId: number, parentId: number): Promise<number> {
  const rows = await listByChild(childId, parentId);
  return rows.length;
}

export async function renameDrawing(
  id: string,
  childId: number,
  parentId: number,
  newTitle: string,
): Promise<MuseumDrawingRecord | null> {
  const trimmed = newTitle.trim();
  if (!trimmed) {
    throw new Error('عنوان الرسمة مطلوب');
  }

  const db = await openArtDb();
  try {
    return await new Promise<MuseumDrawingRecord | null>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readwrite');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const rec = getReq.result as MuseumDrawingRecord | undefined;
        if (!rec || rec.childId !== childId || rec.parentId !== parentId) {
          resolve(null);
          return;
        }
        const updated: MuseumDrawingRecord = {
          ...rec,
          title: trimmed,
          updatedAt: new Date().toISOString(),
        };
        store.put(updated);
        tx.oncomplete = () => resolve(updated);
      };

      getReq.onerror = () => reject(getReq.error ?? new Error('تعذر تعديل اسم الرسمة'));
      tx.onerror = () => {
        if (isQuotaError(tx.error)) {
          reject(new StorageQuotaError());
          return;
        }
        reject(tx.error ?? new Error('تعذر تعديل اسم الرسمة'));
      };
    });
  } finally {
    db.close();
  }
}

export async function deleteDrawing(
  id: string,
  childId: number,
  parentId: number,
): Promise<boolean> {
  const db = await openArtDb();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readwrite');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const rec = getReq.result as MuseumDrawingRecord | undefined;
        if (!rec || rec.childId !== childId || rec.parentId !== parentId) {
          resolve(false);
          return;
        }
        // حذف السجل يزيل الأصل (pngBlob) والمصغرة (thumbBlob) معاً داخل نفس المعاملة
        store.delete(id);
        tx.oncomplete = () => resolve(true);
      };

      getReq.onerror = () => reject(getReq.error ?? new Error('تعذر حذف الرسمة'));
      tx.onerror = () => reject(tx.error ?? new Error('تعذر حذف الرسمة'));
    });
  } finally {
    db.close();
  }
}

export async function enforceLimit(
  childId: number,
  limit: number = MAX_DRAWINGS_PER_CHILD,
  parentId?: number,
): Promise<string[]> {
  const db = await openArtDb();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readwrite');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      const index = store.index('childId');
      const req = index.getAll(childId);

      req.onsuccess = () => {
        const rows = (req.result as MuseumDrawingRecord[])
          .filter((item) =>
            typeof parentId === 'number'
              ? item.childId === childId && item.parentId === parentId
              : item.childId === childId,
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        if (rows.length <= limit) {
          resolve([]);
          return;
        }

        const oldest = rows.slice(limit);
        const evictedTitles: string[] = [];
        for (const item of oldest) {
          store.delete(item.id);
          evictedTitles.push(item.title);
        }
        tx.oncomplete = () => resolve(evictedTitles);
      };

      req.onerror = () => reject(req.error ?? new Error('تعذر فحص حد الرسومات'));
      tx.onerror = () => reject(tx.error ?? new Error('تعذر حذف الرسومات الأقدم'));
    });
  } finally {
    db.close();
  }
}

export async function saveDrawing(input: SaveDrawingInput): Promise<SaveDrawingResult> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('يرجى إدخال عنوان للرسمة');
  }

  const now = new Date().toISOString();
  const record: MuseumDrawingRecord = {
    id: createId(),
    childId: input.childId,
    parentId: input.parentId,
    title: trimmedTitle,
    kind: 'quickdraw',
    pngBlob: input.pngBlob,
    thumbBlob: input.thumbBlob,
    width: input.width,
    height: input.height,
    createdAt: now,
    updatedAt: now,
  };

  const db = await openArtDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KIDS_ART_STORE_NAME, 'readwrite');
      const store = tx.objectStore(KIDS_ART_STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        if (isQuotaError(tx.error)) {
          reject(new StorageQuotaError());
          return;
        }
        reject(tx.error ?? new Error('تعذر حفظ الرسمة في المتحف'));
      };
    });
  } finally {
    db.close();
  }

  const evictedTitles = await enforceLimit(
    record.childId,
    MAX_DRAWINGS_PER_CHILD,
    record.parentId,
  );
  return { record, evictedTitles };
}

function encodeCanvasBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/png',
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        if (mimeType === 'image/webp') {
          canvas.toBlob((fallback) => {
            if (!fallback) {
              reject(new Error('تعذر إنشاء ملف الصورة'));
              return;
            }
            resolve(fallback);
          }, 'image/png');
          return;
        }
        reject(new Error('تعذر إنشاء ملف الصورة'));
      },
      mimeType,
      quality,
    );
  });
}

export async function canvasToWhitePngAndThumb(
  sourceCanvas: HTMLCanvasElement,
  thumbWidth: number = 320,
): Promise<{ pngBlob: Blob; thumbBlob: Blob; width: number; height: number }> {
  const srcW = Math.max(1, sourceCanvas.width);
  const srcH = Math.max(1, sourceCanvas.height);

  // تحديد البعد الأقصى بـ 1600px مع الحفاظ على نسبة الأبعاد
  const maxDim = Math.max(srcW, srcH);
  const scale = maxDim > MAX_PNG_DIMENSION ? MAX_PNG_DIMENSION / maxDim : 1;
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = width;
  fullCanvas.height = height;
  const fullCtx = fullCanvas.getContext('2d');
  if (!fullCtx) {
    throw new Error('تعذر تجهيز الصورة');
  }
  fullCtx.fillStyle = '#FFFFFF';
  fullCtx.fillRect(0, 0, width, height);
  fullCtx.drawImage(sourceCanvas, 0, 0, width, height);

  const thumbW = Math.min(thumbWidth, width);
  const thumbH = Math.max(1, Math.round((height / width) * thumbW));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const thumbCtx = thumbCanvas.getContext('2d');
  if (!thumbCtx) {
    throw new Error('تعذر تجهيز المصغرة');
  }
  thumbCtx.fillStyle = '#FFFFFF';
  thumbCtx.fillRect(0, 0, thumbW, thumbH);
  thumbCtx.drawImage(fullCanvas, 0, 0, thumbW, thumbH);

  // ضغط الصورة الأصلية بـ WebP (أو PNG احتياطياً) واستخدام WebP للمصغرة
  const [pngBlob, thumbBlob] = await Promise.all([
    encodeCanvasBlob(fullCanvas, 'image/webp', 0.82),
    encodeCanvasBlob(thumbCanvas, 'image/webp', 0.72),
  ]);

  return { pngBlob, thumbBlob, width, height };
}

function ensureWhitePngBlob(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') {
    return Promise.resolve(blob);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(MAX_PNG_DIMENSION, Math.max(1, img.naturalWidth));
        canvas.height = Math.min(MAX_PNG_DIMENSION, Math.max(1, img.naturalHeight));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('تعذر تحويل الصورة إلى PNG'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((outBlob) => {
          URL.revokeObjectURL(url);
          if (!outBlob) {
            reject(new Error('تعذر إنشاء ملف PNG'));
            return;
          }
          resolve(outBlob);
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('تعذر قراءة الصورة للتصدير'));
    };
    img.src = url;
  });
}

export function buildMuseumFileName(title: string, date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const safeTitle = title
    .trim()
    .replace(/[^\u0600-\u06FF0-9a-zA-Z_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = safeTitle ? `${safeTitle}-${yyyy}${mm}${dd}` : `drawing-${yyyy}${mm}${dd}`;
  return `kids-museum-${suffix}.png`;
}

export async function exportMuseumPng(
  blob: Blob,
  title: string,
  preferShare: boolean = false,
): Promise<'shared' | 'downloaded'> {
  const filename = buildMuseumFileName(title);
  const pngBlob = await ensureWhitePngBlob(blob);

  if (
    preferShare &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  ) {
    try {
      const file = new File([pngBlob], filename, { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        await navigator.share({ title, files: [file] });
        return 'shared';
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  const url = URL.createObjectURL(pngBlob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'downloaded';
}
