import { api, type CachedRequestConfig } from './api';
import type { ActivationStatus } from '@/types/auth';

export type PaymentMethod = 'cash' | 'transfer' | 'other';

export interface LatestPaymentSummary {
  id: number;
  amount: number;
  currency: string;
  paid_at: string;
  method: PaymentMethod;
  receipt_ref: string | null;
  note: string | null;
}

export interface ParentPaymentListItem {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  activation_status: ActivationStatus | string;
  activation_source: string | null;
  activated_at: string | null;
  legacy_snapshot_ref: string | null;
  payment_verified_at: string | null;
  created_at: string | null;
  valid_payments_count: number;
  total_paid: number;
  latest_payment: LatestPaymentSummary | null;
}

export interface ParentPaymentRecord {
  id: number;
  parent_user_id: number;
  amount: string | number;
  currency: string;
  paid_at: string;
  method: PaymentMethod;
  receipt_ref: string | null;
  note: string | null;
  idempotency_key: string | null;
  recorded_by: number | null;
  recorded_by_type: string | null;
  voided_at: string | null;
  voided_by: number | null;
  void_reason: string | null;
  created_at: string;
}

export interface ParentsPaymentsResponse {
  data: ParentPaymentListItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  summary: Record<string, number>;
}

export interface CreateParentPaymentPayload {
  parent_user_id: number;
  amount: number;
  currency?: string;
  paid_at?: string;
  method: PaymentMethod;
  receipt_ref?: string;
  note?: string;
  idempotency_key: string;
}

export const parentPaymentsService = {
  async listParents(params: { search?: string; status?: string; page?: number; per_page?: number }) {
    const res = await api.get<ParentsPaymentsResponse>('/admin/parent-payments/parents', {
      params,
      forceRefresh: true,
    } as CachedRequestConfig);
    return res.data;
  },

  async createPayment(payload: CreateParentPaymentPayload) {
    const res = await api.post('/admin/parent-payments', payload);
    return res.data;
  },

  async voidPayment(paymentId: number, voidReason: string) {
    const res = await api.post(`/admin/parent-payments/${paymentId}/void`, {
      void_reason: voidReason,
    });
    return res.data;
  },

  async getHistory(parentUserId: number) {
    const res = await api.get<{
      parent: {
        id: number;
        name: string;
        phone: string | null;
        activation_status: string;
        activation_source: string | null;
        payment_verified_at: string | null;
      };
      payments: ParentPaymentRecord[];
    }>(`/admin/parent-payments/parents/${parentUserId}/history`, { forceRefresh: true } as CachedRequestConfig);
    return res.data;
  },

  async getMyActivationStatus() {
    const res = await api.get<{
      activation_required: boolean;
      allowed: boolean;
      activation_status: string;
      activation_source: string | null;
      activated_at?: string | null;
    }>('/mobile/parent/activation-status', { forceRefresh: true } as CachedRequestConfig);
    return res.data;
  },
};

export default parentPaymentsService;
