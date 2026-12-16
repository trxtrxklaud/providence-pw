import api from '../../../services/api';

export interface HolidayBookAssetItem {
  id: number;
  student_id: number;
  activity_id: string;
  type: 'image' | 'pdf';
  path: string;
  url: string;
  original_name: string;
  mime: string;
  size: number;
  uploaded_by: number | null;
  created_at: string | null;
}

export interface HolidayBookOverrideItem {
  id: number;
  student_id: number | null;
  activity_id: string;
  action: 'hide' | 'update_asset' | 'reorder';
  payload: Record<string, unknown> | null;
  created_by: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface HolidayBookOverlayState {
  hidden_activity_ids: string[];
  order: string[];
  lesson_orders: Record<string, string[]>;
  modified_activity_ids: string[];
  modified_count: number;
  overrides: HolidayBookOverrideItem[];
  assets: HolidayBookAssetItem[];
  assets_by_activity: Record<string, HolidayBookAssetItem[]>;
}

export interface HolidayBookAuditEntry {
  id: number;
  student_id: number | null;
  activity_id: string | null;
  action: string;
  details: Record<string, unknown> | null;
  actor_id: number | null;
  actor_name: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string | null;
}

export const EMPTY_HOLIDAY_BOOK_OVERLAY: HolidayBookOverlayState = {
  hidden_activity_ids: [],
  order: [],
  lesson_orders: {},
  modified_activity_ids: [],
  modified_count: 0,
  overrides: [],
  assets: [],
  assets_by_activity: {},
};

export function normalizeOverlayState(
  raw?: Partial<HolidayBookOverlayState> | null,
): HolidayBookOverlayState {
  if (!raw) return EMPTY_HOLIDAY_BOOK_OVERLAY;
  return {
    hidden_activity_ids: Array.isArray(raw.hidden_activity_ids) ? raw.hidden_activity_ids : [],
    order: Array.isArray(raw.order) ? raw.order : [],
    lesson_orders:
      raw.lesson_orders && typeof raw.lesson_orders === 'object' && !Array.isArray(raw.lesson_orders)
        ? raw.lesson_orders
        : {},
    modified_activity_ids: Array.isArray(raw.modified_activity_ids) ? raw.modified_activity_ids : [],
    modified_count: typeof raw.modified_count === 'number' ? raw.modified_count : 0,
    overrides: Array.isArray(raw.overrides) ? raw.overrides : [],
    assets: Array.isArray(raw.assets) ? raw.assets : [],
    assets_by_activity:
      raw.assets_by_activity &&
      typeof raw.assets_by_activity === 'object' &&
      !Array.isArray(raw.assets_by_activity)
        ? raw.assets_by_activity
        : {},
  };
}

export async function getAdminHolidayBookActivities(
  studentId: number,
): Promise<HolidayBookOverlayState> {
  const res = await api.get<HolidayBookOverlayState>(
    `/mobile/admin/holiday-book/${studentId}/activities`,
  );
  return normalizeOverlayState(res.data);
}

export async function hideHolidayBookActivity(
  studentId: number,
  activityId: string,
): Promise<HolidayBookOverlayState> {
  const res = await api.post<HolidayBookOverlayState>(
    `/mobile/admin/holiday-book/${studentId}/activities/${encodeURIComponent(activityId)}/hide`,
  );
  return normalizeOverlayState(res.data);
}

export async function restoreHolidayBookActivity(
  studentId: number,
  activityId: string,
  resetAssets = false,
): Promise<HolidayBookOverlayState> {
  const res = await api.post<HolidayBookOverlayState>(
    `/mobile/admin/holiday-book/${studentId}/activities/${encodeURIComponent(activityId)}/restore`,
    { reset_assets: resetAssets },
  );
  return normalizeOverlayState(res.data);
}

export async function uploadHolidayBookAsset(
  studentId: number,
  activityId: string,
  file: File,
  type: 'image' | 'pdf',
): Promise<{ asset: HolidayBookAssetItem; state: HolidayBookOverlayState }> {
  const form = new FormData();
  form.append('file', file);
  form.append('type', type);

  const res = await api.post<HolidayBookOverlayState & { asset: HolidayBookAssetItem }>(
    `/mobile/admin/holiday-book/${studentId}/activities/${encodeURIComponent(activityId)}/assets`,
    form,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );
  return {
    asset: res.data.asset,
    state: normalizeOverlayState(res.data),
  };
}

export async function deleteHolidayBookAsset(
  studentId: number,
  assetId: number,
): Promise<HolidayBookOverlayState> {
  const res = await api.delete<HolidayBookOverlayState>(
    `/mobile/admin/holiday-book/${studentId}/assets/${assetId}`,
  );
  return normalizeOverlayState(res.data);
}

export async function reorderHolidayBookActivities(
  studentId: number,
  order: string[],
  lessonKey?: string,
): Promise<HolidayBookOverlayState> {
  const res = await api.post<HolidayBookOverlayState>(
    `/mobile/admin/holiday-book/${studentId}/reorder`,
    {
      lesson_key: lessonKey || null,
      order,
    },
  );
  return normalizeOverlayState(res.data);
}

export async function getHolidayBookAuditLogs(params?: {
  student_id?: number;
  action?: string;
  limit?: number;
}): Promise<HolidayBookAuditEntry[]> {
  const res = await api.get<{ data: HolidayBookAuditEntry[] }>(
    '/mobile/admin/holiday-book/audit',
    { params },
  );
  return Array.isArray(res.data?.data) ? res.data.data : [];
}
