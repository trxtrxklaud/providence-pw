import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  HardDrive,
} from 'lucide-react';
import { parentService } from '@/services/parentService';
import {
  formatPdfSize,
  schoolFilesApi,
  type SchoolFileItem,
  type SchoolFilesMeta,
  type SchoolFileType,
} from '@/services/schoolFilesApi';
import { isPdfCached } from '@/lib/pdfCache';
import { chimeOnNewSchoolFileNotifications } from '@/lib/pdfNotificationSound';

interface SchoolFileNotification {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
  data?: {
    type?: string;
    file_type?: SchoolFileType;
    school_file_id?: number;
  };
}

export default function ParentSchoolFilesPage() {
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
  const [cachedIds, setCachedIds] = useState<Record<number, boolean>>({});
  const [unreadAlerts, setUnreadAlerts] = useState<SchoolFileNotification[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // تحميل إشعارات الملفات غير المقروءة من نظام الإشعارات القائم (وتختفي فوراً عند القراءة)
  useEffect(() => {
    let cancelled = false;
    parentService
      .getNotifications()
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return;
        const unread = list.filter(
          (n: any) => !n.read_at && (n.type === 'school_file' || n.data?.type === 'school_file')
        );
        setUnreadAlerts(unread);
        void chimeOnNewSchoolFileNotifications(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const loadFiles = useCallback(async (type: SchoolFileType, page = 1) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await schoolFilesApi.listParent(type, page);
      const list = res.data || [];
      setFiles(list);
      setMeta(res.meta || { current_page: page, last_page: 1, per_page: 10, total: 0 });

      // فحص حالة التخزين المؤقت المحلي فقط دون أي تحميل مسبق
      const cacheFlags: Record<number, boolean> = {};
      await Promise.all(
        list.map(async (f) => {
          cacheFlags[f.id] = await isPdfCached(f.id, f.cache_version);
        })
      );
      setCachedIds(cacheFlags);
    } catch {
      setErrorMsg('تعذر تحميل الملفات حالياً. يرجى المحاولة لاحقاً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFiles(activeTab, 1);
  }, [activeTab, loadFiles]);

  const handleDismissAlert = async (alert: SchoolFileNotification) => {
    // إخفاء فوري من الواجهة وتعليمه كمقروء في الخادم
    setUnreadAlerts((prev) => prev.filter((n) => n.id !== alert.id));
    if (alert.data?.file_type && alert.data.file_type !== activeTab) {
      setActiveTab(alert.data.file_type);
    }
    try {
      await parentService.markNotificationRead(alert.id);
    } catch {
      // ignore
    }
  };

  const handleOpenPdf = async (item: SchoolFileItem) => {
    setOpeningId(item.id);
    setErrorMsg(null);
    try {
      await schoolFilesApi.openPdf('parent', item);
      setCachedIds((prev) => ({ ...prev, [item.id]: true }));

      // إذا كان لهذا الملف إشعار غير مقروء يُعلَّم كمقروء ويختفي تلقائياً
      const matchingAlert = unreadAlerts.find((a) => a.data?.school_file_id === item.id);
      if (matchingAlert) {
        setUnreadAlerts((prev) => prev.filter((a) => a.id !== matchingAlert.id));
        void parentService.markNotificationRead(matchingAlert.id).catch(() => {});
      }
    } catch {
      setErrorMsg('تعذر فتح ملف PDF حالياً.');
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-700 shadow-xs">
        <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#c42e75]" />
          <span>قصص وتمارين منزلية (PDF)</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          تُعرض هنا ملفات أقسام أبنائك فقط، وتُفتح عند الضغط دون استهلاك مسبق للإنترنت
        </p>
      </div>

      {/* إشعارات الملفات الجديدة — تختفي فور القراءة */}
      {unreadAlerts.length > 0 && (
        <div className="space-y-2">
          {unreadAlerts.map((alert) => (
            <div
              key={alert.id}
              className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2 min-w-0">
                <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-amber-950 dark:text-amber-100">
                    {alert.title}
                  </p>
                  {alert.body && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-200 mt-0.5">
                      {alert.body}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDismissAlert(alert)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>تمت القراءة</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* التبويبان: قصص | تمارين منزلية ودعم */}
      <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setActiveTab('story')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'story'
              ? 'bg-[#c42e75] text-white shadow-xs'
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
              ? 'bg-[#c42e75] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>تمارين منزلية ودعم</span>
        </button>
      </div>

      {/* القائمة */}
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
            {activeTab === 'story'
              ? 'لا توجد قصص منشورة لأقسام أبنائك حالياً'
              : 'لا توجد تمارين أو ملفات دعم منشورة لأقسام أبنائك حالياً'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {files.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700 shadow-xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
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
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span className="px-2 py-0.5 rounded-lg bg-pink-50 dark:bg-pink-950/50 text-[#c42e75] dark:text-pink-300">
                      {item.section_label}
                    </span>
                    {item.teacher_name && <span>أ. {item.teacher_name}</span>}
                    <span>{formatPdfSize(item.file_size)}</span>
                    <span>{item.created_at?.slice(0, 10)}</span>
                    {item.due_date && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                        <Calendar className="w-3 h-3" />
                        تاريخ التسليم: {item.due_date}
                      </span>
                    )}
                    {cachedIds[item.id] && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                        <HardDrive className="w-3 h-3" />
                        محفوظ مؤقتاً
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {item.note && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 rounded-2xl p-2.5 leading-relaxed">
                  {item.note}
                </p>
              )}

              <button
                type="button"
                disabled={openingId === item.id}
                onClick={() => void handleOpenPdf(item)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#181824] hover:bg-slate-800 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{openingId === item.id ? 'جارٍ تحميل الملف...' : 'فتح ملف PDF'}</span>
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
