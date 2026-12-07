/**
 * تخزين مؤقت عند الضغط فقط لملفات PDF في Cache API معزول (providence-school-pdfs-v1).
 * لا يقوم بأي تحميل مسبق؛ يخزّن الملف بعد أن يضغط الولي لفتحه، بحد أقصى 25 ملفاً.
 */
const PDF_CACHE_NAME = 'providence-school-pdfs-v1';
const MAX_CACHED_PDFS = 25;

function buildCacheKey(fileId: number, cacheVersion: string): string {
  return `${window.location.origin}/__cached_school_pdf__/${fileId}/${cacheVersion}.pdf`;
}

export async function isPdfCached(fileId: number, cacheVersion: string): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false;
    const cache = await caches.open(PDF_CACHE_NAME);
    const match = await cache.match(buildCacheKey(fileId, cacheVersion));
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function getCachedPdfBlob(fileId: number, cacheVersion: string): Promise<Blob | null> {
  try {
    if (typeof caches === 'undefined') return null;
    const cache = await caches.open(PDF_CACHE_NAME);
    const match = await cache.match(buildCacheKey(fileId, cacheVersion));
    if (!match) return null;
    return await match.blob();
  } catch {
    return null;
  }
}

export async function cachePdfBlob(fileId: number, cacheVersion: string, blob: Blob): Promise<void> {
  try {
    if (typeof caches === 'undefined') return;
    const cache = await caches.open(PDF_CACHE_NAME);
    const key = buildCacheKey(fileId, cacheVersion);
    await cache.put(
      key,
      new Response(blob, {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    );

    const keys = await cache.keys();
    if (keys.length > MAX_CACHED_PDFS) {
      const overflow = keys.length - MAX_CACHED_PDFS;
      for (let i = 0; i < overflow; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch {
    // ignore quota errors
  }
}

export function openBlobInNewTab(blob: Blob): void {
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    // في حال منع المتصفح النوافذ المنبثقة (بعض متصفحات الهاتف) نفتح مباشرة عبر رابط مؤقت
    const a = document.createElement('a');
    a.href = blobUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
