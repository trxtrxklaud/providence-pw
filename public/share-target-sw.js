/* Web Share Target handler for PDF files (WhatsApp / Gmail -> Providence PWA)
 * معزول بالكامل: لا يلمس أي مسار /api ولا قواعد IndexedDB القائمة للتطبيق.
 */
const SHARE_DB_NAME = 'providence_share_target_v1';
const SHARE_STORE = 'pending_files';

function openShareDb() {
  return new Promise((resolve, reject) => {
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

async function saveSharedPdf(payload) {
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SHARE_STORE, 'readwrite');
    tx.objectStore(SHARE_STORE).put({ id: 'latest', ...payload });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const pdfFile = formData.get('pdf');
          const sharedTitle = String(formData.get('title') || formData.get('text') || '').trim();

          if (pdfFile && typeof pdfFile === 'object' && 'arrayBuffer' in pdfFile) {
            await saveSharedPdf({
              file: pdfFile,
              name: pdfFile.name || 'shared.pdf',
              type: pdfFile.type || 'application/pdf',
              size: pdfFile.size || 0,
              suggestedTitle: sharedTitle,
              receivedAt: Date.now(),
            });
          }
        } catch (err) {
          console.error('[share-target-sw] failed to store shared PDF:', err);
        }

        return Response.redirect('/teacher/school-files?shared=1', 303);
      })()
    );
  }
});
