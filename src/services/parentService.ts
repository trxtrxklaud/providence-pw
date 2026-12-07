import apiClient from './api';
import { normalizeStudentEnrollment } from '@/utils/enrollment';
import type {
  Announcement,
  ChildLedgerResponse,
  ChildStudent,
  Receipt,
} from '@/types/parent';

export const parentService = {
  /**
   * جلب قائمة الأبناء المسجلين للوليّ الحالي مع مطابقة التسجيل النشط.
   */
  async getChildren(): Promise<ChildStudent[]> {
    const response = await apiClient.get<ChildStudent[]>('/mobile/parent/children');
    const raw = Array.isArray(response.data) ? response.data : ((response.data as any)?.data || []);
    return raw.map((c: any) => normalizeStudentEnrollment(c));
  },

  /**
   * جلب كشف الدفعات والأقساط الشهرية لابن محدد.
   */
  async getChildLedger(childId: number): Promise<ChildLedgerResponse> {
    const response = await apiClient.get<ChildLedgerResponse>(
      `/mobile/parent/children/${childId}/ledger`
    );
    return response.data;
  },

  /**
   * جلب وصولات وسجل دفعات ابن محدد.
   */
  async getChildReceipts(childId: number): Promise<Receipt[]> {
    const response = await apiClient.get<Receipt[]>(
      `/mobile/parent/children/${childId}/receipts`
    );
    return response.data;
  },

  /**
   * جلب إعلانات المدرسة وأقسام الأبناء.
   */
  async getAnnouncements(): Promise<Announcement[]> {
    const response = await apiClient.get<Announcement[]>('/mobile/parent/announcements');
    return response.data;
  },

  /**
   * جلب مركز الإشعارات الموحد (إعلانات + غيابات + نتائج جديدة).
   */
  async getNotifications(options?: { forceRefresh?: boolean }): Promise<any[]> {
    const response = await apiClient.get<any[]>(
      '/mobile/parent/notifications',
      options?.forceRefresh ? ({ forceRefresh: true } as any) : undefined
    );
    return response.data;
  },

  async markNotificationRead(id: string): Promise<{ success: boolean; unread_count: number }> {
    const response = await apiClient.post<{ success: boolean; unread_count: number }>(`/mobile/parent/notifications/${id}/read`);
    return response.data;
  },

  async markAllNotificationsRead(): Promise<{ success: boolean; unread_count: number }> {
    const response = await apiClient.post<{ success: boolean; unread_count: number }>('/mobile/parent/notifications/read-all');
    return response.data;
  },
};
