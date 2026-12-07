import api from './api';
import { cachePdfBlob, getCachedPdfBlob, openBlobInNewTab } from '../lib/pdfCache';

export type SchoolFileType = 'story' | 'support';

export interface SchoolFileItem {
  id: number;
  school_id: number;
  class_id: number;
  section_label: string;
  teacher_id: number;
  teacher_name?: string | null;
  type: SchoolFileType;
  title: string;
  note?: string | null;
  due_date?: string | null;
  is_soon: boolean;
  is_archived?: boolean;
  file_size: number;
  cache_version: string;
  created_at: string;
}

export interface SchoolFilesMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface SchoolFilesPageResponse {
  data: SchoolFileItem[];
  meta: SchoolFilesMeta;
}

export function formatPdfSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const schoolFilesApi = {
  async listTeacher(type: SchoolFileType, page = 1): Promise<SchoolFilesPageResponse> {
    const res = await api.get<SchoolFilesPageResponse>('/mobile/teacher/school-files', {
      params: { type, page },
    });
    return res.data;
  },

  async uploadTeacher(payload: {
    type: SchoolFileType;
    title: string;
    class_id: number;
    note?: string;
    due_date?: string;
    file: File;
  }): Promise<SchoolFileItem> {
    const form = new FormData();
    form.append('type', payload.type);
    form.append('title', payload.title.trim());
    form.append('class_id', String(payload.class_id));
    if (payload.note && payload.note.trim() !== '') {
      form.append('note', payload.note.trim());
    }
    if (payload.type === 'support' && payload.due_date) {
      form.append('due_date', payload.due_date);
    }
    form.append('file', payload.file);

    const res = await api.post<{ success: boolean; data: SchoolFileItem }>(
      '/mobile/teacher/school-files',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000,
      }
    );
    return res.data.data;
  },

  async updateTeacherTitle(fileId: number, title: string): Promise<SchoolFileItem> {
    const res = await api.patch<{ success: boolean; data: SchoolFileItem }>(
      `/mobile/teacher/school-files/${fileId}`,
      { title: title.trim() }
    );
    return res.data.data;
  },

  async deleteTeacher(fileId: number): Promise<void> {
    await api.delete(`/mobile/teacher/school-files/${fileId}`);
  },

  async listParent(type: SchoolFileType, page = 1): Promise<SchoolFilesPageResponse> {
    const res = await api.get<SchoolFilesPageResponse>('/mobile/parent/school-files', {
      params: { type, page },
    });
    return res.data;
  },

  async listAdmin(type: SchoolFileType, page = 1, classId?: number | null): Promise<SchoolFilesPageResponse> {
    const params: Record<string, any> = { type, page };
    if (classId) params.class_id = classId;
    const res = await api.get<SchoolFilesPageResponse>('/mobile/admin/school-files', { params });
    return res.data;
  },

  /**
   * فتح ملف PDF عند الضغط فقط (دون تحميل مسبق)، مع تخزين مؤقت عند الولي بعد أول فتح.
   */
  async openPdf(
    role: 'teacher' | 'parent' | 'admin',
    item: SchoolFileItem
  ): Promise<{ fromCache: boolean }> {
    if (role === 'parent') {
      const cached = await getCachedPdfBlob(item.id, item.cache_version);
      if (cached) {
        openBlobInNewTab(cached);
        return { fromCache: true };
      }
    }

    const res = await api.get<{ success: boolean; url: string }>(
      `/mobile/${role}/school-files/${item.id}/open`
    );
    const signedUrl = res.data.url;

    try {
      const fetchRes = await fetch(signedUrl, { credentials: 'omit' });
      if (!fetchRes.ok) {
        throw new Error(`HTTP ${fetchRes.status}`);
      }
      const blob = await fetchRes.blob();
      if (role === 'parent') {
        await cachePdfBlob(item.id, item.cache_version, blob);
      }
      openBlobInNewTab(blob);
      return { fromCache: false };
    } catch {
      // في حال قيد CORS أو متصفح خاص نفتح الرابط الموقّع مباشرة
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
      return { fromCache: false };
    }
  },
};
