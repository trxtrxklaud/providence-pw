/**
 * أداة ضغط الصور في المتصفح قبل الرفع
 * Browser-side Image Compression Utility
 * 
 * - تحويل الصورة إلى JPEG.
 * - تصغير الأبعاد القصوى للحفاظ على وضوح نصوص السبورة والواجبات (2048px).
 * - ضمان ألا يتجاوز الحجم النهائي 3 ميجابايت (3 * 1024 * 1024 بايت).
 */

export interface CompressionResult {
  file: File;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_DIMENSION = 2048; // Max width or height for whiteboard readability

export async function compressImageForCapture(
  file: File,
  maxDimension = MAX_DIMENSION,
  maxBytes = MAX_FILE_SIZE_BYTES
): Promise<CompressionResult> {
  // 1. تحميل الصورة في عنصر Image
  const img = await loadImage(file);

  // 2. حساب الأبعاد بعد التحجيم
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  // 3. الرسم على Canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر معالجة الصورة في المتصفح (Canvas context missing)');
  }

  // رسم بخلفية بيضاء لتجنب الشفافية في JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // 4. ضغط تدريجي حتى الوصول لحجم <= 3MB
  const qualities = [0.88, 0.78, 0.65, 0.50, 0.35];
  let finalBlob: Blob | null = null;

  for (const q of qualities) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', q);
    finalBlob = blob;
    if (blob.size <= maxBytes) {
      break;
    }
  }

  if (!finalBlob) {
    throw new Error('فشل ضغط الصورة');
  }

  // إذا كانت الصورة لا تزال أكبر من 3MB حتى بعد أدنى جودة، نقوم بتصغير الأبعاد أكثر
  if (finalBlob.size > maxBytes) {
    const smallerCanvas = document.createElement('canvas');
    smallerCanvas.width = Math.round(width * 0.7);
    smallerCanvas.height = Math.round(height * 0.7);
    const sCtx = smallerCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#FFFFFF';
      sCtx.fillRect(0, 0, smallerCanvas.width, smallerCanvas.height);
      sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      finalBlob = await canvasToBlob(smallerCanvas, 'image/jpeg', 0.6);
      width = smallerCanvas.width;
      height = smallerCanvas.height;
    }
  }

  if (finalBlob.size > maxBytes) {
    throw new Error('حجم الصورة يتجاوز 3 ميجابايت حتى بعد أقصى درجات الضغط');
  }

  const cleanName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'capture';
  const compressedFile = new File([finalBlob], `${cleanName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });

  const previewUrl = URL.createObjectURL(finalBlob);

  return {
    file: compressedFile,
    previewUrl,
    originalSize: file.size,
    compressedSize: finalBlob.size,
    width,
    height,
  };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('تعذر قراءة ملف الصورة'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('فشل تحويل الرسم إلى صورة'));
        }
      },
      type,
      quality
    );
  });
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 بايت';
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`;
}
