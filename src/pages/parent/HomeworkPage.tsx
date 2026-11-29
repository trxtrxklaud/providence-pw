import { useEffect, useState, useCallback } from 'react';
import { parentAPI, type HomeworkItem, type CaptureItem } from '../../services/parentApi';
import { useVisibilityPolling } from '@/lib/networkState';
import { ErrorState } from '../../components/ui/ErrorState';
import { formatBytes } from '@/utils/imageCompression';
import {
  BookOpen,
  Calendar,
  Download,
  CheckCircle2,
  Camera,
  XCircle,
  Eye,
} from 'lucide-react';

export default function HomeworkPage() {
  const [activeView, setActiveView] = useState<'text' | 'captures'>('captures');
  const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
  const [capturesList, setCapturesList] = useState<CaptureItem[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | 'all'>('all');
  const [selectedCaptureType, setSelectedCaptureType] = useState<'all' | 'whiteboard' | 'homework'>('all');
  const [previewCapture, setPreviewCapture] = useState<CaptureItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHomeworkData = useCallback((silent = false) => {
    if (!silent) setLoading(true);

    Promise.allSettled([
      parentAPI.getAllHomework(),
      parentAPI.getAllCaptures(),
      parentAPI.getChildren(),
    ])
      .then(([hwRes, capRes, chRes]) => {
        if (hwRes.status === 'fulfilled') {
          setHomeworkList(hwRes.value.homework || []);
          setError(null);
        } else {
          console.error('Failed to load homework:', hwRes.reason);
        }

        if (capRes.status === 'fulfilled') {
          setCapturesList(capRes.value.captures || []);
        } else {
          console.error('Failed to load captures:', capRes.reason);
        }

        if (chRes.status === 'fulfilled') {
          const list = Array.isArray(chRes.value) ? chRes.value : (chRes.value as any).data || [];
          setChildren(list);
        }
      })
      .catch((err) => {
        console.error('Failed in fetchHomeworkData:', err);
        if (!silent) {
          setError('حدث خطأ أثناء تحميل البيانات.');
        }
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchHomeworkData(false);
  }, [fetchHomeworkData]);

  useVisibilityPolling(() => {
    fetchHomeworkData(true);
  }, 20_000);

  const filteredHomework = selectedChildId === 'all'
    ? homeworkList
    : homeworkList.filter((item) => item.student_id === selectedChildId);

  const filteredCaptures = capturesList.filter((item) => {
    const matchChild = selectedChildId === 'all' || item.student_id === selectedChildId;
    const matchType = selectedCaptureType === 'all' || item.type === selectedCaptureType;
    return matchChild && matchType;
  });

  if (loading && homeworkList.length === 0 && !error) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  if (error && homeworkList.length === 0) {
    return (
      <div className="space-y-5" dir="rtl">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">العمل المنزلي 📚</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            متابعة الواجبات، التمارين المنزلية، ومواعيد التسليم
          </p>
        </div>
        <ErrorState
          title="تعذر تحميل الواجبات"
          message={error}
          onRetry={() => {
            setError(null);
            fetchHomeworkData(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">العمل المنزلي 📚</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          متابعة الواجبات، التمارين المنزلية، ومواعيد التسليم
        </p>
      </div>

      {/* Filter Tabs by Child */}
      {children.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedChildId('all')}
            className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedChildId === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
            }`}
          >
            جميع الأبناء
          </button>
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedChildId(c.id)}
              className={`py-2 px-3.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedChildId === c.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-100 dark:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* View Switcher: صور السبورة والواجبات vs الواجبات المكتوبة */}
      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl">
        <button
          onClick={() => setActiveView('captures')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeView === 'captures'
              ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>صور السبورة والواجبات</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-200">
            {filteredCaptures.length}
          </span>
        </button>

        <button
          onClick={() => setActiveView('text')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeView === 'text'
              ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>الواجبات والتنبيهات المكتوبة</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200">
            {filteredHomework.length}
          </span>
        </button>
      </div>

      {/* 1. VIEW: صور السبورة والواجبات */}
      {activeView === 'captures' && (
        <div className="space-y-4">
          {/* تصنيف نوع الصورة: الكل / سبورة / واجب */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-bold">التصنيف:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCaptureType('all')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCaptureType === 'all'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                الكل ({capturesList.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedCaptureType('whiteboard')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCaptureType === 'whiteboard'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                🖍️ سبورة
              </button>
              <button
                type="button"
                onClick={() => setSelectedCaptureType('homework')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCaptureType === 'homework'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                📚 واجب
              </button>
            </div>
          </div>

          {filteredCaptures.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {filteredCaptures.map((cap) => (
                <div
                  key={cap.id}
                  onClick={() => setPreviewCapture(cap)}
                  className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700/80 shadow-xs hover:shadow-md transition-all overflow-hidden cursor-pointer group flex flex-col justify-between"
                >
                  <div className="relative aspect-16/10 bg-slate-900 overflow-hidden">
                    <img
                      src={cap.image_url}
                      alt={cap.title || cap.type_text}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />
                    <div className="absolute top-2 right-2">
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-black text-white shadow-xs ${
                          cap.type === 'whiteboard' ? 'bg-purple-600' : 'bg-blue-600'
                        }`}
                      >
                        {cap.type_text}
                      </span>
                    </div>

                    <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="p-2.5 rounded-full bg-white/90 text-slate-900 shadow-lg">
                        <Eye className="w-5 h-5" />
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1 mb-1">
                        {cap.title || (cap.type === 'whiteboard' ? 'صورة سبورة القسم' : 'واجب منزلي مصوّر')}
                      </h4>
                      {cap.section && (
                        <p className="text-xs text-purple-700 dark:text-purple-300 font-bold">
                          قسم: {cap.section} {cap.student_name ? `• للتلميذ: ${cap.student_name}` : ''}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{cap.teacher ? `المعلّم: ${cap.teacher}` : cap.created_at}</span>
                      <span>{formatBytes(cap.file_size)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
              <div className="w-16 h-16 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-3">
                <Camera className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
                لا توجد صور سبورة أو واجبات مرفوعة حالياً
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                عندما يقوم معلّم القسم بتصوير السبورة أو الواجب المدرسي، ستظهر لك الصورة هنا مباشرة.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. VIEW: الواجبات والتنبيهات المكتوبة */}
      {activeView === 'text' && (
        <div className="space-y-3.5">
          {filteredHomework.length > 0 ? (
            filteredHomework.map((item) => (
              <div
                key={item.id}
                className={`bg-white dark:bg-slate-800 rounded-3xl p-5 border shadow-xs transition-all ${
                  item.is_due_soon
                    ? 'border-amber-300 dark:border-amber-800/80 bg-amber-50/30 dark:bg-amber-950/20'
                    : 'border-slate-100 dark:border-slate-700/80'
                }`}
              >
                {/* Top Row: Subject & Due Date Badge */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-xs font-black text-indigo-700 dark:text-indigo-300 block">
                        {item.subject}
                      </span>
                      {item.student_name && (
                        <span className="text-[11px] text-slate-400">
                          للتلميذ: {item.student_name}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Countdown Badge */}
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                    item.is_due_soon
                      ? 'bg-amber-500 text-slate-950 animate-pulse'
                      : item.status === 'completed'
                      ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                      : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  }`}>
                    {item.days_text}
                  </span>
                </div>

                {/* Title & Description */}
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1.5">
                  {item.title}
                </h4>
                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {item.description}
                  </p>
                )}

                {/* Footer: Date + Teacher + Attachment */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>تاريخ التسليم: {item.due_date}</span>
                    </span>
                    {item.teacher && (
                      <span className="text-[11px]">
                        المعلّم: {item.teacher}
                      </span>
                    )}
                  </div>

                  {item.attachment_url && (
                    <a
                      href={item.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 dark:bg-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تحميل المرفق</span>
                    </a>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
                رائع! لا توجد واجبات معلقة
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                تم إنجاز كافة الأعمال المنزلية المطلوبة حتى الآن، يمكنك متابعة الدروس أو مراجعة التمارين السابقة.
              </p>
            </div>
          )}
        </div>
      )}

      {/* نافذة معاينة الصورة بالكامل (Lightbox) للولي */}
      {previewCapture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/85 backdrop-blur-xs"
          onClick={() => setPreviewCapture(null)}
          dir="rtl"
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl border border-slate-700 relative animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-xl text-xs font-black text-white ${
                    previewCapture.type === 'whiteboard' ? 'bg-purple-600' : 'bg-blue-600'
                  }`}
                >
                  {previewCapture.type_text}
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    {previewCapture.title || (previewCapture.type === 'whiteboard' ? 'صورة سبورة القسم' : 'واجب منزلي مصوّر')}
                  </h3>
                  {previewCapture.section && (
                    <p className="text-[11px] text-purple-700 dark:text-purple-300 font-bold">
                      قسم: {previewCapture.section} {previewCapture.student_name ? `• ${previewCapture.student_name}` : ''}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCapture(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center max-h-[70vh]">
              <img
                src={previewCapture.image_url}
                alt={previewCapture.title || previewCapture.type_text}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 mt-3 border-t border-slate-100 dark:border-slate-700">
              <span>{previewCapture.teacher ? `المعلّم: ${previewCapture.teacher}` : `تاريخ النشر: ${previewCapture.created_at}`}</span>
              <a
                href={previewCapture.image_url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold hover:bg-purple-100 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل الصورة ({formatBytes(previewCapture.file_size)})</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
