import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Edit3,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  deleteDrawing,
  exportMuseumPng,
  getDrawing,
  renameDrawing,
} from './kidsArtStorage';
import type { MuseumDrawingRecord } from './types';

interface KidsArtViewerProps {
  drawingId: string;
  childId: number;
  parentId: number;
  onBack: () => void;
  onChanged: () => void;
}

export function KidsArtViewer({
  drawingId,
  childId,
  parentId,
  onBack,
  onChanged,
}: KidsArtViewerProps) {
  const [record, setRecord] = useState<MuseumDrawingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getDrawing(drawingId, childId, parentId)
      .then((found) => {
        if (cancelled) return;
        setRecord(found);
        setDraftTitle(found?.title ?? '');
      })
      .catch(() => {
        if (!cancelled) setError('تعذر فتح الرسمة');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [drawingId, childId, parentId]);

  const imageUrl = useMemo(() => {
    if (!record) return null;
    return URL.createObjectURL(record.pngBlob);
  }, [record]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const handleRename = async () => {
    if (!record) return;
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setError('العنوان لا يمكن أن يكون فارغاً');
      return;
    }
    try {
      const updated = await renameDrawing(record.id, childId, parentId, trimmed);
      if (updated) {
        setRecord(updated);
        setEditingTitle(false);
        setError(null);
        setFeedback('تم تحديث اسم الرسمة');
        onChanged();
      }
    } catch {
      setError('تعذر تعديل اسم الرسمة');
    }
  };

  const handleExport = async (preferShare: boolean) => {
    if (!record) return;
    setError(null);
    try {
      const mode = await exportMuseumPng(record.pngBlob, record.title, preferShare);
      setFeedback(mode === 'shared' ? 'تمت مشاركة الرسمة' : 'تم تنزيل الرسمة على جهازك');
    } catch {
      setError('تعذر تصدير الرسمة');
    }
  };

  const handleDelete = async () => {
    if (!record) return;
    try {
      await deleteDrawing(record.id, childId, parentId);
      onChanged();
      onBack();
    } catch {
      setError('تعذر حذف الرسمة');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-14" dir="rtl">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!record || !imageUrl) {
    return (
      <div
        className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4"
        dir="rtl"
      >
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
          {error ?? 'لم يتم العثور على هذه الرسمة'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          ارجع للمتحف
        </button>
      </div>
    );
  }

  const arabicDate = new Date(record.createdAt).toLocaleDateString('ar-TN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-4" dir="rtl" data-testid="kids-art-viewer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          data-testid="kids-viewer-back"
          className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-extrabold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          ارجع للمتحف
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">{arabicDate}</span>
      </div>

      {feedback ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
        >
          {feedback}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {/* الإطار الكبير للصورة */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-3 sm:p-5 border-4 border-amber-300/80 dark:border-amber-700 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {editingTitle ? (
            <div className="flex flex-1 items-center gap-2">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                maxLength={60}
                data-testid="kids-viewer-rename-input"
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-indigo-400 bg-slate-50 dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => void handleRename()}
                data-testid="kids-viewer-rename-confirm"
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Check className="w-4 h-4" />
                حفظ
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(record.title);
                  setEditingTitle(false);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {record.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                data-testid="kids-viewer-rename-btn"
                className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-4 h-4" />
                تعديل الاسم
              </button>
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-2 flex items-center justify-center">
          <img
            src={imageUrl}
            alt={record.title}
            className="max-h-[60vh] w-auto object-contain rounded-xl"
          />
        </div>

        {confirmDelete ? (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-red-700 dark:text-red-300">
              هل أنت متأكد من حذف هذه الرسمة نهائياً من هذا الجهاز؟
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDelete()}
                data-testid="kids-viewer-delete-confirm"
                className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                نعم، احذفها
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
              >
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void handleExport(false)}
              data-testid="kids-viewer-export"
              className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              تصدير الصورة
            </button>
            <button
              type="button"
              onClick={() => void handleExport(true)}
              data-testid="kids-viewer-share"
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              مشاركة
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              data-testid="kids-viewer-delete-btn"
              className="min-h-[44px] px-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              حذف
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
