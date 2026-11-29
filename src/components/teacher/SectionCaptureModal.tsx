import React, { useState, useRef } from 'react';
import { Camera, Image as ImageIcon, X, CheckCircle, AlertTriangle, Loader2, Sparkles, RefreshCw } from 'lucide-react';
import { teacherAPI, type TeacherSection, type SectionCaptureItem } from '@/services/teacherApi';
import { compressImageForCapture, formatBytes, type CompressionResult } from '@/utils/imageCompression';

interface SectionCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  section: TeacherSection;
  onSuccess?: (newCapture: SectionCaptureItem) => void;
}

export default function SectionCaptureModal({
  isOpen,
  onClose,
  section,
  onSuccess,
}: SectionCaptureModalProps) {
  const [type, setType] = useState<'homework' | 'whiteboard'>('whiteboard');
  const [title, setTitle] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    // التحقق المبدئي من نوع الملف
    if (!file.type.startsWith('image/')) {
      setErrorMsg('الملف المختار ليس صورة. يرجى اختيار ملف صورة صالح.');
      return;
    }

    setCompressing(true);
    try {
      const result = await compressImageForCapture(file);
      setCompressionResult(result);
    } catch (err: any) {
      console.error('Image compression failed:', err);
      setErrorMsg(err.message || 'تعذر ضغط الصورة ومعالجتها.');
      setCompressionResult(null);
    } finally {
      setCompressing(false);
    }
  };

  const handleResetImage = () => {
    setCompressionResult(null);
    setErrorMsg(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compressionResult) {
      setErrorMsg('يرجى التقاط أو اختيار صورة أولاً.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await teacherAPI.uploadCapture(section.id, {
        image: compressionResult.file,
        type,
        title: title.trim() || undefined,
      });

      setSuccessMsg(res.message || 'تم إرسال الصورة بنجاح للقسم.');
      setTimeout(() => {
        onSuccess?.(res.data);
        handleClose();
      }, 1200);
    } catch (err: any) {
      console.error('Failed to upload capture:', err);
      const serverMsg =
        err.response?.data?.errors?.image?.[0] ||
        err.response?.data?.message ||
        'حدث خطأ أثناء رفع الصورة للقسم. تأكد من اتصالك بالإنترنت.';
      setErrorMsg(serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setType('whiteboard');
    setTitle('');
    setCompressionResult(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-100 dark:border-slate-700 relative animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* زر الإغلاق */}
        <button
          onClick={handleClose}
          type="button"
          disabled={submitting || compressing}
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* رأس النافذة */}
        <div className="mb-5">
          <div className="flex items-center gap-2.5 text-purple-600 dark:text-purple-400 mb-1">
            <span className="p-2 bg-purple-50 dark:bg-purple-950/50 rounded-2xl">
              <Camera className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              تصوير واجب أو سبورة
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            القسم: <span className="font-bold text-purple-700 dark:text-purple-300">{section.level} — {section.name}</span> (السنة الدراسية الحالية)
          </p>
        </div>

        {/* إشعار النجاح أو الخطأ */}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. نوع التصوير: واجب أم سبورة */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              نوع المحتوى المصوّر:
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setType('whiteboard')}
                className={`py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                  type === 'whiteboard'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20'
                    : 'bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>🖍️ سبورة القسم</span>
              </button>

              <button
                type="button"
                onClick={() => setType('homework')}
                className={`py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                  type === 'homework'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20'
                    : 'bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>📚 واجب منزلي</span>
              </button>
            </div>
          </div>

          {/* 2. عنوان اختياري */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              عنوان اختياري:
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تمارين الرياضيات ص 45، ملخص درس العلوم..."
              maxLength={150}
              className="w-full py-2.5 px-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* 3. التقاط أو اختيار الصورة */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              صورة الواجب أو السبورة:
            </label>

            {/* Inputs مخفية: للكاميرا وللمعرض */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            {/* جاري الضغط والمعالجة */}
            {compressing && (
              <div className="p-8 rounded-3xl border-2 border-dashed border-purple-300 dark:border-purple-700/60 bg-purple-50/50 dark:bg-purple-950/20 text-center space-y-2">
                <Loader2 className="w-8 h-8 text-purple-600 animate-spin mx-auto" />
                <p className="text-xs font-bold text-purple-900 dark:text-purple-200">
                  جارٍ ضغط الصورة ومعالجتها للمتصفح (بحد أقصى 3 ميجابايت)...
                </p>
                <p className="text-[11px] text-slate-500">الحفاظ على نقاء الكتابة وجودة نصوص السبورة</p>
              </div>
            )}

            {/* تم الضغط والمعاينة جاهزة */}
            {!compressing && compressionResult && (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 max-h-64 flex items-center justify-center">
                  <img
                    src={compressionResult.previewUrl}
                    alt="معاينة"
                    className="max-h-64 w-auto object-contain rounded-2xl"
                  />
                  <div className="absolute top-2 left-2 bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                    {formatBytes(compressionResult.compressedSize)} (أصلي {formatBytes(compressionResult.originalSize)})
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    تم الضغط بنجاح (ضمن الحد الأقصى 3 ميجابايت)
                  </span>

                  <button
                    type="button"
                    onClick={handleResetImage}
                    disabled={submitting}
                    className="text-[11px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    إعادة التصوير
                  </button>
                </div>
              </div>
            )}

            {/* لا توجد صورة بعد — أزرار الاختيار والتصوير */}
            {!compressing && !compressionResult && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-5 rounded-3xl border-2 border-dashed border-purple-300 dark:border-purple-700/60 hover:border-purple-500 bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-50 text-center transition flex flex-col items-center justify-center gap-2 cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="block text-xs font-black text-slate-800 dark:text-white">
                      التقاط بالكاميرا
                    </span>
                    <span className="text-[10px] text-slate-400">فتح كاميرا الهاتف مباشرة</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="p-5 rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-purple-400 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 text-center transition flex flex-col items-center justify-center gap-2 cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="block text-xs font-black text-slate-800 dark:text-white">
                      اختيار من المعرض
                    </span>
                    <span className="text-[10px] text-slate-400">ملف صورة من ألبوم الصور</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* أزرار الإرسال والإلغاء */}
          <div className="pt-2 flex items-center gap-2.5">
            <button
              type="submit"
              disabled={submitting || compressing || !compressionResult}
              className="flex-1 py-3 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-purple-600/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ الرفع والإرسال للقسم...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-purple-200" />
                  <span>إرسال للقسم ({section.name})</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 font-bold text-xs sm:text-sm transition cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
