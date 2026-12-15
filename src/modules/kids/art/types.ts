export type ArtKind = 'quickdraw';

export type DrawingTool = 'pen' | 'eraser';

export type BrushSize = 3 | 7 | 13;

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export interface Stroke {
  tool: DrawingTool;
  color: string;
  size: BrushSize;
  points: StrokePoint[];
}

export interface MuseumDrawingRecord {
  id: string;
  childId: number;
  parentId: number;
  title: string;
  kind: ArtKind;
  pngBlob: Blob;
  thumbBlob: Blob;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
}

export interface MuseumDrawingSummary {
  id: string;
  childId: number;
  parentId: number;
  title: string;
  kind: ArtKind;
  thumbBlob: Blob;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
}

export const MUSEUM_ART_PALETTE: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: '#111827', name: 'أسود' },
  { hex: '#EF4444', name: 'أحمر' },
  { hex: '#F97316', name: 'برتقالي' },
  { hex: '#FACC15', name: 'أصفر' },
  { hex: '#22C55E', name: 'أخضر' },
  { hex: '#14B8A6', name: 'فيروزي' },
  { hex: '#38BDF8', name: 'سماوي' },
  { hex: '#2563EB', name: 'أزرق' },
  { hex: '#6366F1', name: 'نيلي' },
  { hex: '#A855F7', name: 'بنفسجي' },
  { hex: '#EC4899', name: 'وردي' },
  { hex: '#92400E', name: 'بني' },
];
