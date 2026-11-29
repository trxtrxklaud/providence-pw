import { api, type CachedRequestConfig } from './api';
import { isBrowserOnline, OfflineActionBlockedError } from '@/lib/networkState';
import type { TodayScheduleResponse, TodaySection, TodaySlot } from './adminService';

export type { TodayScheduleResponse, TodaySection, TodaySlot };

export interface TeacherSection {
  id: number;
  name: string;
  level: string;
  students_count: number;
}

export interface SectionStudent {
  enrollment_id: number;
  student_id: number;
  name: string;
  student_code: string;
}

export interface AttendanceEntry {
  enrollment_id: number;
  status: 'present' | 'absent' | 'late' | 'excused';
  note?: string;
}

export interface ResultEntry {
  enrollment_id: number;
  score: number;
  max_score?: number;
  idempotency_key?: string;
}

export interface WorkflowResultRecord {
  id: number;
  enrollment_id: number;
  student_id: number | null;
  student_name: string | null;
  student_code: string | null;
  level: string | null;
  section_id: number | null;
  section: string | null;
  subject: string;
  term: string | null;
  score: number;
  max_score: number;
  status: 'draft' | 'submitted' | 'published' | 'returned' | 'cancelled';
  lock_version: number;
  remarks: string | null;
  return_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  deleted_at: string | null;
}

export interface TeacherSectionResultsResponse {
  success: boolean;
  section_id: number;
  subject: string;
  term: string | null;
  max_score: number;
  assigned_subjects?: string[];
  data: WorkflowResultRecord[];
}

export interface SectionCaptureItem {
  id: number;
  section_id: number;
  type: 'homework' | 'whiteboard';
  type_text: string;
  title: string | null;
  image_url: string;
  file_size: number;
  teacher?: string | null;
  created_at: string;
}


export interface TeacherMessageItem {
  id: number;
  subject: string | null;
  body: string;
  attachment_url: string | null;
  attachment_name?: string | null;
  read_at: string | null;
  created_at: string;
  is_unread: boolean;
  is_outgoing: boolean;
  is_recalled?: boolean;
  recalled_at?: string | null;
  can_recall?: boolean;
  can_delete?: boolean;
  sender: {
    id: number;
    name: string;
    phone?: string;
    role?: string;
  } | null;
  recipient: {
    id: number;
    name: string;
    role?: string;
  } | null;
  student: {
    id: number;
    name: string;
    student_code?: string;
  } | null;
  section: {
    id: number;
    name: string;
  } | null;
}

export interface RecipientPreviewParent {
  user_id: number;
  name: string;
  relationship?: string;
  phone?: string;
}

export interface RecipientPreviewResponse {
  can_send: boolean;
  target_type: 'admin' | 'parent';
  admin_name?: string;
  student?: {
    id: number;
    name: string;
    section_id?: number;
    section_name?: string;
  };
  parents: RecipientPreviewParent[];
  message?: string;
}

export const teacherAPI = {
  getSections: async (): Promise<TeacherSection[]> => {
    // الخادم هو المصدر الوحيد — لا fallback محلي.
    // الفشل ينبثق للواجهة (ErrorState + إعادة محاولة)، والقائمة الفارغة تعني لا أقسام مسندة.
    const response = await api.get('/mobile/teacher/sections');
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  },

  getSectionStudents: async (
    sectionId: number,
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<SectionStudent[]> => {
    // الخادم هو المصدر الوحيد — لا fallback محلي.
    const cfg: CachedRequestConfig = {
      signal: options?.signal,
      forceRefresh: options?.forceRefresh,
    };
    const response = await api.get(`/mobile/teacher/sections/${sectionId}/students`, cfg);
    return Array.isArray(response.data) ? response.data : (response.data?.data || []);
  },

  getAttendance: async (
    sectionId: number,
    date: string,
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<{
    date: string;
    is_recorded: boolean;
    records: Record<number, { id: number; status: 'present' | 'absent' | 'late' | 'excused'; note?: string; recorded_by?: number }>;
    total_students: number;
    recorded_count: number;
  }> => {
    const cfg: CachedRequestConfig = {
      params: { date },
      signal: options?.signal,
      forceRefresh: options?.forceRefresh,
    };
    const response = await api.get(`/mobile/teacher/sections/${sectionId}/attendance`, cfg);
    return response.data;
  },

  saveAttendance: async (
    sectionId: number,
    date: string,
    entries: AttendanceEntry[],
    syncMeta?: {
      client_operation_id?: string;
      idempotency_key?: string;
      saved_offline_at?: string;
      client_sent_at?: string;
    }
  ): Promise<{ message: string; saved: number; sync_status?: string; synced_at?: string; idempotent_replay?: boolean }> => {
    const response = await api.post(`/mobile/teacher/sections/${sectionId}/attendance`, {
      date,
      entries,
      ...(syncMeta || {}),
    });
    return response.data;
  },

  getSectionResults: async (
    sectionId: number,
    subject = '',
    term = '',
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<TeacherSectionResultsResponse> => {
    const cfg: CachedRequestConfig = {
      params: { subject, term },
      signal: options?.signal,
      forceRefresh: options?.forceRefresh,
    };
    const response = await api.get(`/mobile/teacher/sections/${sectionId}/results`, cfg);
    return response.data;
  },

  saveResults: async (
    sectionId: number,
    subject: string,
    term: string,
    entries: ResultEntry[],
    publish = false
  ): Promise<{ success?: boolean; message: string; saved: number }> => {
    const response = await api.post(`/mobile/teacher/sections/${sectionId}/results`, {
      subject,
      term,
      status: 'draft',
      entries,
      publish,
    });
    return response.data;
  },

  submitResults: async (
    sectionId: number,
    subject: string,
    term: string
  ): Promise<{ success: boolean; message: string; submitted: number }> => {
    const response = await api.post(`/mobile/teacher/sections/${sectionId}/results/submit`, {
      subject,
      term,
    });
    return response.data;
  },

  recallResult: async (
    resultId: number
  ): Promise<{ success: boolean; message: string; result: WorkflowResultRecord }> => {
    const response = await api.post(`/mobile/teacher/results/${resultId}/recall`);
    return response.data;
  },

  updateResult: async (
    resultId: number,
    score: number,
    expectedLockVersion?: number
  ): Promise<{ success: boolean; message: string; result: WorkflowResultRecord }> => {
    const response = await api.put(`/mobile/teacher/results/${resultId}`, {
      score,
      expected_lock_version: expectedLockVersion,
    });
    return response.data;
  },

  postAnnouncement: async (
    sectionId: number,
    title: string,
    body: string,
    publish = true
  ): Promise<{ message: string; id?: number }> => {
    const response = await api.post(`/mobile/teacher/sections/${sectionId}/announcements`, {
      title,
      body,
      publish,
    });
    return response.data;
  },

  getSectionTimetable: async (sectionId: number): Promise<any> => {
    const response = await api.get('/timetables', {
      params: { section_id: sectionId },
    });
    return response.data;
  },

  getTodaySchedule: async (dayOfWeek?: number): Promise<TodayScheduleResponse> => {
    const response = await api.get('/timetables/today', {
      params: dayOfWeek ? { day_of_week: dayOfWeek } : {},
    });
    return response.data;
  },

  postHomework: async (payload: {
    section_id: number;
    title: string;
    description: string;
    due_date?: string;
    subject?: string;
    attachment?: File;
    client_operation_id?: string;
    idempotency_key?: string;
    saved_offline_at?: string;
    client_sent_at?: string;
  }): Promise<{ message: string; id?: number; data?: any; sync_status?: string; synced_at?: string; idempotent_replay?: boolean }> => {
    if (!payload.attachment) {
      const response = await api.post('/mobile/teacher/homework', {
        section_id: payload.section_id,
        title: payload.title,
        description: payload.description,
        due_date: payload.due_date,
        subject: payload.subject,
        client_operation_id: payload.client_operation_id,
        idempotency_key: payload.idempotency_key,
        saved_offline_at: payload.saved_offline_at,
        client_sent_at: payload.client_sent_at,
      });
      return response.data;
    }

    const formData = new FormData();
    formData.append('section_id', String(payload.section_id));
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    if (payload.due_date) formData.append('due_date', payload.due_date);
    if (payload.subject) formData.append('subject', payload.subject);
    formData.append('attachment', payload.attachment);
    if (payload.client_operation_id) formData.append('client_operation_id', payload.client_operation_id);
    if (payload.idempotency_key) formData.append('idempotency_key', payload.idempotency_key);
    if (payload.saved_offline_at) formData.append('saved_offline_at', payload.saved_offline_at);
    if (payload.client_sent_at) formData.append('client_sent_at', payload.client_sent_at);

    const response = await api.post('/mobile/teacher/homework', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  listHomework: async (
    sectionId?: number,
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<{ homework: any[] }> => {
    const cfg: CachedRequestConfig = {
      params: sectionId ? { section_id: sectionId } : {},
      signal: options?.signal,
      forceRefresh: options?.forceRefresh,
    };
    const response = await api.get('/mobile/teacher/homework', cfg);
    return response.data;
  },

  updateHomework: async (payload: {
    id: number;
    title: string;
    description: string;
    due_date?: string;
    subject?: string;
    client_operation_id?: string;
    idempotency_key?: string;
    saved_offline_at?: string;
    client_sent_at?: string;
  }): Promise<{ message: string; data?: any; sync_status?: string; synced_at?: string; idempotent_replay?: boolean }> => {
    const response = await api.put(`/mobile/teacher/homework/${payload.id}`, {
      title: payload.title,
      description: payload.description,
      due_date: payload.due_date,
      subject: payload.subject,
      client_operation_id: payload.client_operation_id,
      idempotency_key: payload.idempotency_key,
      saved_offline_at: payload.saved_offline_at,
      client_sent_at: payload.client_sent_at,
    });
    return response.data;
  },

  deleteHomework: async (id: number): Promise<{ message: string }> => {
    if (!isBrowserOnline()) {
      throw new OfflineActionBlockedError('لا يمكن حذف الواجبات نهائياً أثناء وضع عدم الاتصال.');
    }
    const response = await api.delete(`/mobile/teacher/homework/${id}`);
    return response.data;
  },

  addExercise: async (formData: FormData): Promise<{ message: string; id?: number }> => {
    if (!isBrowserOnline()) {
      throw new OfflineActionBlockedError();
    }
    const title = String(formData.get('title') || '').trim();
    const subject = String(formData.get('subject') || 'عام').trim();
    const description = String(formData.get('description') || '').trim();
    const dueDate = String(formData.get('due_date') || new Date().toISOString().slice(0, 10));
    const sectionId = Number(formData.get('section_id'));
    const attachmentFile = formData.get('attachment');
    const attachmentName = attachmentFile instanceof File ? attachmentFile.name : (attachmentFile ? String(attachmentFile) : '');

    const { default: pwaDb } = await import('@/db/pwaDb');
    const newEx = await pwaDb.addExercise({
      section_id: sectionId,
      teacher_id: 1,
      title: title || 'تمرين جديد',
      subject: subject || 'عام',
      description,
      due_date: dueDate,
      attachment: attachmentName,
    });

    const response = await api.post(`/mobile/teacher/sections/${sectionId}/exercises`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data || { message: 'تم نشر التمرين بنجاح للقسم', id: newEx.id };
  },

  changePassword: async (data: { current_password: string; new_password: string }): Promise<{ success: boolean; message: string }> => {
    const response = await api.post('/mobile/teacher/change-password', data);
    return response.data;
  },

  uploadCapture: async (
    sectionId: number,
    payload: {
      image: File;
      type: 'homework' | 'whiteboard';
      title?: string;
    }
  ): Promise<{ message: string; data: SectionCaptureItem }> => {
    const formData = new FormData();
    formData.append('image', payload.image);
    formData.append('type', payload.type);
    if (payload.title && payload.title.trim()) {
      formData.append('title', payload.title.trim());
    }

    const response = await api.post(`/mobile/teacher/sections/${sectionId}/captures`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  listCaptures: async (
    sectionId: number,
    options?: { signal?: AbortSignal; forceRefresh?: boolean }
  ): Promise<{ captures: SectionCaptureItem[] }> => {
    const cfg: CachedRequestConfig = {
      signal: options?.signal,
      forceRefresh: options?.forceRefresh,
    };
    const response = await api.get(`/mobile/teacher/sections/${sectionId}/captures`, cfg);
    return response.data;
  },

  getMessages: async (): Promise<{ messages: TeacherMessageItem[] }> => {
    const response = await api.get('/mobile/teacher/messages');
    return response.data;
  },

  getRecipientPreview: async (params: {
    target_type: 'admin' | 'parent';
    student_id?: number;
  }): Promise<RecipientPreviewResponse> => {
    const response = await api.get('/mobile/teacher/recipient-preview', { params });
    return response.data;
  },

  markMessageRead: async (messageId: number): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(`/mobile/teacher/messages/${messageId}/read`);
    return response.data;
  },

  deleteMessage: async (messageId: number): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/mobile/teacher/messages/${messageId}`);
    return response.data;
  },

  recallMessage: async (messageId: number): Promise<{ success: boolean; message: string; data?: any }> => {
    const response = await api.post(`/mobile/teacher/messages/${messageId}/recall`);
    return response.data;
  },

  replyMessage: async (
    messageId: number,
    payload: { body: string; subject?: string; attachment?: File; idempotency_key?: string }
  ): Promise<{ success: boolean; message: string; id: number }> => {
    const headers: Record<string, string> = {};
    if (payload.idempotency_key) {
      headers['Idempotency-Key'] = payload.idempotency_key;
    }
    if (payload.attachment) {
      const formData = new FormData();
      formData.append('body', payload.body);
      if (payload.subject) formData.append('subject', payload.subject);
      if (payload.idempotency_key) formData.append('idempotency_key', payload.idempotency_key);
      formData.append('attachment', payload.attachment);
      const response = await api.post(`/mobile/teacher/messages/${messageId}/reply`, formData, {
        headers: { ...headers, 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }
    const response = await api.post(`/mobile/teacher/messages/${messageId}/reply`, {
      body: payload.body,
      subject: payload.subject,
      idempotency_key: payload.idempotency_key,
    }, { headers });
    return response.data;
  },

  sendMessage: async (payload: {
    target_type?: 'admin' | 'parent';
    student_id?: number;
    parent_user_id?: number;
    body: string;
    subject?: string;
    attachment?: File;
    idempotency_key?: string;
  }): Promise<{ success: boolean; message: string; id: number; data?: any }> => {
    const headers: Record<string, string> = {};
    if (payload.idempotency_key) {
      headers['Idempotency-Key'] = payload.idempotency_key;
    }
    if (payload.attachment) {
      const formData = new FormData();
      if (payload.target_type) formData.append('target_type', payload.target_type);
      if (payload.student_id) formData.append('student_id', String(payload.student_id));
      if (payload.parent_user_id) formData.append('parent_user_id', String(payload.parent_user_id));
      formData.append('body', payload.body);
      if (payload.subject) formData.append('subject', payload.subject);
      if (payload.idempotency_key) formData.append('idempotency_key', payload.idempotency_key);
      formData.append('attachment', payload.attachment);
      const response = await api.post('/mobile/teacher/messages', formData, {
        headers: { ...headers, 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }
    const jsonPayload: any = {
      body: payload.body,
    };
    if (payload.target_type) jsonPayload.target_type = payload.target_type;
    if (payload.student_id) jsonPayload.student_id = payload.student_id;
    if (payload.parent_user_id) jsonPayload.parent_user_id = payload.parent_user_id;
    if (payload.subject) jsonPayload.subject = payload.subject;
    if (payload.idempotency_key) jsonPayload.idempotency_key = payload.idempotency_key;

    const response = await api.post('/mobile/teacher/messages', jsonPayload, { headers });
    return response.data;
  },
};
