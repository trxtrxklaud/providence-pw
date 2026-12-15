import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eraser,
  Frame,
  Pen,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { KIDS_ENABLED } from '../config';
import {
  StorageQuotaError,
  canvasToWhitePngAndThumb,
  checkStorageUsage,
  countByChild,
  saveDrawing,
  type StorageUsageInfo,
} from './kidsArtStorage';
import {
  MUSEUM_ART_PALETTE,
  type BrushSize,
  type DrawingTool,
  type Stroke,
  type StrokePoint,
} from './types';
import { useVerifiedKidsChild } from './useVerifiedKidsChild';

const VIRTUAL_W = 1200;
const VIRTUAL_H = 900;
const MAX_UNDO_STEPS = 20;
const BRUSH_SIZES: ReadonlyArray<{ size: BrushSize; label: string }> = [
  { size: 3, label: 'رفيع' },
  { size: 7, label: 'متوسط' },
  { size: 13, label: 'عريض' },
];

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  scaleX: number,
  scaleY: number,
): void {
  const { points, tool, color, size } = stroke;
  if (points.length === 0) return;

  const avgScale = (scaleX + scaleY) / 2;
  const baseWidth = (tool === 'eraser' ? size * 2.5 : size * 1.6) * avgScale;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
  ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : color;

  if (points.length === 1) {
    const p = points[0];
    const radius = Math.max(1, (baseWidth * (0.65 + p.pressure * 0.7)) / 2);
    ctx.beginPath();
    ctx.arc(p.x * scaleX, p.y * scaleY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const prevMidX = i === 1 ? p0.x : (points[i - 2].x + p0.x) / 2;
    const prevMidY = i === 1 ? p0.y : (points[i - 2].y + p0.y) / 2;
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;

    ctx.lineWidth = Math.max(1, baseWidth * (0.65 + p1.pressure * 0.7));
    ctx.beginPath();
    ctx.moveTo(prevMidX * scaleX, prevMidY * scaleY);
    ctx.quadraticCurveTo(p0.x * scaleX, p0.y * scaleY, midX * scaleX, midY * scaleY);
    ctx.stroke();
  }

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  ctx.lineWidth = Math.max(1, baseWidth * (0.65 + last.pressure * 0.7));
  ctx.beginPath();
  ctx.moveTo(((prev.x + last.x) / 2) * scaleX, ((prev.y + last.y) / 2) * scaleY);
  ctx.lineTo(last.x * scaleX, last.y * scaleY);
  ctx.stroke();

  ctx.restore();
}

export default function KidsQuickDraw() {
  const { childId } = useParams();
  const navigate = useNavigate();
  const { loading, authorized, error, child, parentId, childIdNum, basePath, backToListPath } = useVerifiedKidsChild(childId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const [tool, setTool] = useState<DrawingTool>('pen');
  const [brushSize, setBrushSize] = useState<BrushSize>(7);
  const [color, setColor] = useState<string>(MUSEUM_ART_PALETTE[0].hex);
  const [history, setHistory] = useState<Stroke[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const [title, setTitle] = useState<string>('رسمة 1');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<StorageUsageInfo | null>(null);
  const [canvasMetrics, setCanvasMetrics] = useState<{ cssW: number; cssH: number; dpr: number }>({
    cssW: 600,
    cssH: 450,
    dpr: 1,
  });

  const currentStrokes = history[historyIndex] ?? [];
  const canUndo = historyIndex > 0;
  const hasVisibleDrawing = currentStrokes.some((s) => s.tool === 'pen');

  // اقتراح اسم «رسمة N» تلقائياً حسب عدد رسومات الطفل
  useEffect(() => {
    if (!authorized || !childIdNum || !parentId) return;
    let cancelled = false;
    Promise.all([countByChild(childIdNum, parentId), checkStorageUsage()])
      .then(([count, est]) => {
        if (!cancelled) {
          setTitle(`رسمة ${count + 1}`);
          setStorageInfo(est);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTitle('رسمة 1');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authorized, childIdNum, parentId]);

  const renderCanvas = useCallback((strokesToRender: Stroke[], inProgress: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pixelW = canvas.width;
    const pixelH = canvas.height;
    if (pixelW === 0 || pixelH === 0) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pixelW, pixelH);

    const scaleX = pixelW / VIRTUAL_W;
    const scaleY = pixelH / VIRTUAL_H;
    for (const stroke of strokesToRender) {
      drawStroke(ctx, stroke, scaleX, scaleY);
    }
    if (inProgress) {
      drawStroke(ctx, inProgress, scaleX, scaleY);
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      setCanvasMetrics((prev) => {
        const nextW = Math.round(rect.width);
        const nextH = Math.round(rect.height);
        if (prev.cssW === nextW && prev.cssH === nextH && prev.dpr === dpr) return prev;
        return { cssW: nextW, cssH: nextH, dpr };
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('orientationchange', updateSize);
    };
  }, [authorized]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetW = Math.max(1, Math.round(canvasMetrics.cssW * canvasMetrics.dpr));
    const targetH = Math.max(1, Math.round(canvasMetrics.cssH * canvasMetrics.dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    renderCanvas(currentStrokes, activeStrokeRef.current);
  }, [canvasMetrics, currentStrokes, renderCanvas]);

  const toVirtualPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
    const relY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0;
    const hasPressure =
      e.pointerType === 'pen' || (e.pressure > 0 && Math.abs(e.pressure - 0.5) > 0.01);
    const pressure = hasPressure ? Math.min(1, Math.max(0.15, e.pressure)) : 0.5;
    return {
      x: Math.min(VIRTUAL_W, Math.max(0, relX * VIRTUAL_W)),
      y: Math.min(VIRTUAL_H, Math.max(0, relY * VIRTUAL_H)),
      pressure,
    };
  };

  const commitStrokes = useCallback(
    (nextStrokes: Stroke[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const appended = [...sliced, nextStrokes];
        if (appended.length > MAX_UNDO_STEPS + 1) {
          const trimmed = appended.slice(appended.length - (MAX_UNDO_STEPS + 1));
          setHistoryIndex(trimmed.length - 1);
          return trimmed;
        }
        setHistoryIndex(appended.length - 1);
        return appended;
      });
    },
    [historyIndex],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (activePointerIdRef.current !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // بعض المتصفحات أو أحداث الاختبار لا تدعم التقاط هذا المعرّف
    }
    activePointerIdRef.current = e.pointerId;
    setConfirmClear(false);
    setActionError(null);

    const stroke: Stroke = {
      tool,
      color,
      size: brushSize,
      points: [toVirtualPoint(e)],
    };
    activeStrokeRef.current = stroke;
    renderCanvas(currentStrokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;
    const point = toVirtualPoint(e);
    const pts = activeStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 1.2) return;
    activeStrokeRef.current = {
      ...activeStrokeRef.current,
      points: [...pts, point],
    };
    renderCanvas(currentStrokes, activeStrokeRef.current);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // تجاهل خطأ تحرير الالتقاط
      }
    }
    const finished = activeStrokeRef.current;
    activePointerIdRef.current = null;
    activeStrokeRef.current = null;
    commitStrokes([...currentStrokes, finished]);
  };

  const handleUndo = () => {
    if (!canUndo) return;
    setHistoryIndex((idx) => Math.max(0, idx - 1));
  };

  const handleConfirmClear = () => {
    setConfirmClear(false);
    commitStrokes([]);
  };

  const handleSaveToMuseum = async () => {
    if (!childIdNum || !parentId) return;
    if (!hasVisibleDrawing) {
      setActionError('اللوح فارغ! ارسم شيئاً جميلاً قبل الحفظ في المتحف.');
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setActionError('يرجى كتابة عنوان للرسمة قبل الحفظ.');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    setActionError(null);
    try {
      const { pngBlob, thumbBlob, width, height } = await canvasToWhitePngAndThumb(canvas, 320);
      const { record, evictedTitles } = await saveDrawing({
        childId: childIdNum,
        parentId,
        title: trimmedTitle,
        pngBlob,
        thumbBlob,
        width,
        height,
      });

      const evictedNotice =
        evictedTitles.length > 0
          ? `تم بلوغ الحد الأقصى (100 رسمة)، فحُذفت أقدم رسمة: «${evictedTitles[0]}».`
          : null;

      navigate(`${basePath}/${childIdNum}/museum?drawing=${encodeURIComponent(record.id)}`, {
        state: evictedNotice ? { evictedNotice } : undefined,
      });
    } catch (err: unknown) {
      if (err instanceof StorageQuotaError) {
        setActionError(err.message);
      } else {
        setActionError('تعذر حفظ الرسمة في المتحف. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (!KIDS_ENABLED) {
    return <Navigate to="/parent" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]" dir="rtl">
        <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!authorized || !parentId || !childIdNum) {
    return (
      <div
        className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-red-100 dark:border-red-900 shadow-xs space-y-4"
        dir="rtl"
      >
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
          {error ?? 'لا يمكنك الوصول إلى مساحة هذا الطفل'}
        </h2>
        <button
          type="button"
          onClick={() => navigate(backToListPath)}
          className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى قسم الأطفال
        </button>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 pb-24"
      dir="rtl"
      style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            ارسم رسمة {child?.name ? `— ${child.name}` : ''}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            محفوظة على هذا الجهاز فقط
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`${basePath}/${childIdNum}/museum`)}
            className="min-h-[44px] px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Frame className="w-4 h-4" />
            متحف رسوماتي
          </button>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/${childIdNum}/materials`)}
            className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      </div>

      {/* عنوان الرسمة الإلزامي */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <label
          htmlFor="kids-drawing-title"
          className="text-xs font-extrabold text-slate-700 dark:text-slate-200 shrink-0"
        >
          عنوان الرسمة
        </label>
        <input
          id="kids-drawing-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={60}
          placeholder="مثال: رسمة 1"
          data-testid="kids-quickdraw-title"
          className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {storageInfo?.isNearLimit ? (
        <div
          role="alert"
          data-testid="quickdraw-storage-warning"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-4 py-3 text-xs font-bold text-amber-900 dark:text-amber-200"
        >
          تنبيه: مساحة التخزين المستخدمة على هذا الجهاز وصلت إلى {storageInfo.percent}%. يُنصح بتصدير رسوماتك المهمة من المتحف.
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300"
        >
          {actionError}
        </div>
      ) : null}

      {confirmClear ? (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
            هل تريد مسح اللوح بالكامل؟
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmClear}
              className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
            >
              نعم، امسح
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row gap-3 items-stretch">
        {/* اللوح */}
        <div className="flex-1 min-w-0 bg-white dark:bg-slate-800 rounded-3xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 shadow-xs">
          <div
            ref={containerRef}
            className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white"
          >
            <canvas
              ref={canvasRef}
              data-testid="kids-quickdraw-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className="w-full h-full block touch-none select-none cursor-crosshair"
            />
          </div>
        </div>

        {/* شريط الأدوات (سفلي على 360px وجانبي على 768px+) */}
        <aside
          aria-label="أدوات الرسم"
          className="w-full md:w-72 shrink-0 bg-white dark:bg-slate-800 rounded-3xl p-3 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3"
        >
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setTool('pen')}
              aria-pressed={tool === 'pen'}
              className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold ${
                tool === 'pen'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Pen className="w-4 h-4" />
              قلم
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              aria-pressed={tool === 'eraser'}
              className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold ${
                tool === 'eraser'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Eraser className="w-4 h-4" />
              ممحاة
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              data-testid="kids-quickdraw-undo"
              className="min-h-[44px] rounded-xl flex items-center justify-center gap-1 text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40"
            >
              <Undo2 className="w-4 h-4" />
              تراجع
            </button>
          </div>

          {/* 3 أحجام */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">حجم الخط</span>
            <div className="grid grid-cols-3 gap-2">
              {BRUSH_SIZES.map((item) => (
                <button
                  key={item.size}
                  type="button"
                  onClick={() => setBrushSize(item.size)}
                  aria-pressed={brushSize === item.size}
                  className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold border ${
                    brushSize === item.size
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span
                    className="rounded-full bg-current inline-block"
                    style={{ width: item.size + 4, height: item.size + 4 }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 12 لوناً */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">الألوان</span>
            <div className="grid grid-cols-6 gap-1.5">
              {MUSEUM_ART_PALETTE.map((swatch) => {
                const selected = tool === 'pen' && color === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => {
                      setColor(swatch.hex);
                      setTool('pen');
                    }}
                    aria-label={swatch.name}
                    aria-pressed={selected}
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border-2 transition-transform ${
                      selected
                        ? 'border-indigo-600 scale-105'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* حفظ ومسح */}
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleSaveToMuseum()}
              disabled={saving}
              data-testid="kids-quickdraw-save"
              className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'جاري الحفظ...' : 'احفظ في المتحف'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              data-testid="kids-quickdraw-clear"
              className="min-h-[44px] px-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>مسح اللوح</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
