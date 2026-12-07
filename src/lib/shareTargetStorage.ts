/**
 * تخزين مؤقت معزول للملف المشارَك عبر Web Share Target (واتساب / جمايل).
 * لا يمسّ أي جدول أو قاعدة IndexedDB قائمة في التطبيق.
 */
const SHARE_DB_NAME = 'providence_share_target_v1';
const SHARE_STORE = 'pending_files';
const SHARE_MAX_AGE_MS = 30 * 60 * 1000; // 30 دقيقة

export interface PendingSharedPdf {
  file: File;
  name: string;
  type: string;
  size: number;
  suggestedTitle: string;
  receivedAt: number;
}

function openShareDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE)) {
        db.createObjectStore(SHARE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function consumePendingSharedPdf(): Promise<PendingSharedPdf | null> {
  try {
    const db = await openShareDb();
    const record = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE, 'readonly');
      const req = tx.objectStore(SHARE_STORE).get('latest');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });

    if (!record || !record.file) {
      return null;
    }

    if (Date.now() - Number(record.receivedAt || 0) > SHARE_MAX_AGE_MS) {
      await clearPendingSharedPdf();
      return null;
    }

    const fileObj =
      record.file instanceof File
        ? record.file
        : new File([record.file], record.name || 'shared.pdf', {
            type: record.type || 'application/pdf',
          });

    return {
      file: fileObj,
      name: record.name || fileObj.name || 'shared.pdf',
      type: record.type || fileObj.type || 'application/pdf',
      size: record.size || fileObj.size || 0,
      suggestedTitle: String(record.suggestedTitle || ''),
      receivedAt: Number(record.receivedAt || Date.now()),
    };
  } catch {
    return null;
  }
}

export async function clearPendingSharedPdf(): Promise<void> {
  try {
    const db = await openShareDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE, 'readwrite');
      tx.objectStore(SHARE_STORE).delete('latest');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore cleanup failure
  }
}
