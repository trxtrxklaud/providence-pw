import { useEffect, useMemo } from 'react';
import type { MuseumDrawingSummary } from './types';

interface KidsArtCardProps {
  drawing: MuseumDrawingSummary;
  onOpen: (id: string) => void;
}

export function KidsArtCard({ drawing, onOpen }: KidsArtCardProps) {
  // تحميل المصغرة فقط، لا الصورة الأصلية
  const thumbUrl = useMemo(() => URL.createObjectURL(drawing.thumbBlob), [drawing.thumbBlob]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(thumbUrl);
    };
  }, [thumbUrl]);

  const arabicDate = new Date(drawing.createdAt).toLocaleDateString('ar-TN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <button
      type="button"
      onClick={() => onOpen(drawing.id)}
      data-testid={`museum-card-${drawing.id}`}
      className="group text-right bg-white dark:bg-slate-800 rounded-3xl p-2.5 border-4 border-amber-200/80 dark:border-amber-700/60 shadow-sm hover:shadow-md transition-all flex flex-col focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center">
        <img
          src={thumbUrl}
          alt={drawing.title}
          loading="lazy"
          className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform"
        />
      </div>
      <div className="pt-2.5 px-1 space-y-1">
        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
          {drawing.title}
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{arabicDate}</p>
      </div>
    </button>
  );
}
