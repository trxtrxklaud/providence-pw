import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Calendar, Clock, ExternalLink, FileText } from 'lucide-react';
import {
  formatPdfSize,
  schoolFilesApi,
  type SchoolFileItem,
  type SchoolFilesMeta,
  type SchoolFileType,
} from '@/services/schoolFilesApi';

export default function AdminSchoolFilesPage() {
  const [activeTab, setActiveTab] = useState<SchoolFileType>('story');
  const [files, setFiles] = useState<SchoolFileItem[]>([]);
  const [meta, setMeta] = useState<SchoolFilesMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadFiles = useCallback(async (type: SchoolFileType, page = 1) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await schoolFilesApi.listAdmin(type, page);
      setFiles(res.data || []);
      setMeta(res.meta || { current_page: page, last_page: 1, per_page: 10, total: 0 });
    } catch {
      setErrorMsg('تعذر تحميل ملفات المدرسة حالياً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFiles(activeTab, 1);
  }, [activeTab, loadFiles]);

  const handleOpenPdf = async (item: SchoolFileItem) => {
    setOpeningId(item.id);
    setErrorMsg(null);
    try {
      await schoolFilesApi.openPdf('admin', item);
    } catch {
      setErrorMsg('تعذر فتح الملف حالياً.');
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-700 shadow-xs">
        <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-500" />
          <span>متابعة القصص والتمارين (PDF)</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          عرض شامل لجميع الملفات المنشورة في كل الأقسام ({meta.total} ملف في التبويب الحالي)
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setActiveTab('story')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'story'
              ? 'bg-[#0e0e16] text-amber-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>قصص</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('support')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'support'
              ? 'bg-[#0e0e16] text-amber-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>تمارين منزلية ودعم</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 text-center border border-slate-200/80 dark:border-slate-700">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
            لا توجد ملفات منشورة في هذا التبويب بعد
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {files.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700 shadow-xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-sm font-black text-slate-900 dark:text-white break-words">
                  {item.title}
                </h3>
                {item.is_soon && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                    <Clock className="w-3 h-3" />
                    قريباً
                  </span>
                )}
                {item.is_archived && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                    مؤرشف عند الأولياء
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                  {item.section_label}
                </span>
                {item.teacher_name && <span>المعلم: {item.teacher_name}</span>}
                <span>{formatPdfSize(item.file_size)}</span>
                <span>{item.created_at?.slice(0, 10)}</span>
                {item.due_date && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                    <Calendar className="w-3 h-3" />
                    التسليم: {item.due_date}
                  </span>
                )}
              </div>

              {item.note && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 rounded-2xl p-2.5">
                  {item.note}
                </p>
              )}

              <button
                type="button"
                disabled={openingId === item.id}
                onClick={() => void handleOpenPdf(item)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0e0e16] hover:bg-slate-800 dark:bg-amber-400 text-amber-400 dark:text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{openingId === item.id ? 'جارٍ الفتح...' : 'فتح PDF'}</span>
              </button>
            </div>
          ))}

          {meta.last_page > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => void loadFiles(activeTab, meta.current_page - 1)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                صفحة {meta.current_page} من {meta.last_page}
              </span>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => void loadFiles(activeTab, meta.current_page + 1)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
