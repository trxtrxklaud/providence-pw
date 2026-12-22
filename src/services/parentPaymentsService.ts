import { api, type CachedRequestConfig } from './api';
import type { ActivationStatus } from '@/types/auth';

export type ErpFinancialState = 'no_payment' | 'arrears' | 'cleared';

export interface ErpPaymentSummary {
  id: number;
  student_id?: number;
  amount: number;
  payment_date: string;
  method: string | null;
  reference: string | null;
  notes?: string | null;
}

export interface ParentVerificationListItem {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  activation_status: ActivationStatus | string | null;
  activation_source: string | null;
  activated_at: string | null;
  legacy_snapshot_ref: string | null;
  payment_verified_at: string | null;
  payment_verified_payment_id: number | null;
  payment_verified_note: string | null;
  created_at: string | null;
  erp_payments_count: number;
  erp_paid_total: number;
  erp_outstanding_total: number;
  erp_unpaid_fees_count: number;
  erp_financial_state: ErpFinancialState;
  erp_recent_payments: ErpPaymentSummary[];
}

export interface VerificationAuditItem {
  id: number;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string | null;
}

export interface ParentsVerificationResponse {
  data: ParentVerificationListItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  summary: Record<string, number>;
  financial_summary: {
    no_payment: number;
    arrears: number;
    cleared: number;
  };
}

export interface VerifyParentActivationPayload {
  parent_user_id: number;
  reason: string;
  note?: string;
  payment_id?: number | null;
  idempotency_key: string;
}

export const parentPaymentsService = {
  async listParents(params: {
    search?: string;
    status?: string;
    financial_filter?: string;
    page?: number;
    per_page?: number;
  }) {
    const res = await api.get<ParentsVerificationResponse>('/admin/parent-payments/parents', {
      params,
      forceRefresh: true,
    } as CachedRequestConfig);
    return res.data;
  },

  async verifyActivation(payload: VerifyParentActivationPayload) {
    const res = await api.post('/admin/parent-payments/verify', payload);
    return res.data;
  },

  async revokeVerification(parentUserId: number, reason: string) {
    const res = await api.post(`/admin/parent-payments/parents/${parentUserId}/revoke`, {
      reason,
    });
    return res.data;
  },

  async getHistory(parentUserId: number) {
    const res = await api.get<{
      parent: ParentVerificationListItem;
      erp_payments: ErpPaymentSummary[];
      audit_logs: VerificationAuditItem[];
    }>(`/admin/parent-payments/parents/${parentUserId}/history`, {
      forceRefresh: true,
    } as CachedRequestConfig);
    return res.data;
  },

  async getMyActivationStatus() {
    const res = await api.get<{
      activation_required: boolean;
      allowed: boolean;
      activation_status: string | null;
      activation_source: string | null;
      activated_at?: string | null;
    }>('/mobile/parent/activation-status', { forceRefresh: true } as CachedRequestConfig);
    return res.data;
  },
};

export default parentPaymentsService;
