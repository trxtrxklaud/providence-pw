import { api } from './api';

export interface ActivationCodeItem {
  id: number;
  school_id: number;
  group_id: number | null;
  mode: 'manual' | 'rotating';
  status: 'active' | 'used' | 'expired' | 'revoked';
  attempts: number;
  expires_at: string;
  used_at: string | null;
  created_by: number | null;
  created_at: string;
  creator?: {
    id: number;
    first_name: string;
    last_name: string;
    username: string;
  } | null;
}

export interface ActivationAuditLogItem {
  id: number;
  school_id: number;
  code_id: number | null;
  action: 'generated' | 'used' | 'failed' | 'revoked';
  actor_id: number | null;
  ip: string | null;
  user_agent: string | null;
  details: any;
  created_at: string;
  actor?: {
    id: number;
    first_name: string;
    last_name: string;
    username: string;
  } | null;
}

export interface GenerateCodeResponse {
  success: boolean;
  message: string;
  code: string; // Plaintext code returned ONLY once
  id: number;
  school_id: number;
  group_id: number | null;
  mode: 'manual' | 'rotating';
  expires_at: string;
  status: string;
}

export interface VerifyCodeResponse {
  success: boolean;
  message: string;
  code_id?: number;
  mode?: string;
  group_id?: number | null;
  school_id?: number;
  remaining_attempts?: number;
  retry_after?: number;
  locked?: boolean;
}

export const activationService = {
  /**
   * Admin only: Generate a parent activation code.
   * Plaintext code is returned strictly once.
   */
  async generateCode(params: {
    mode?: 'manual' | 'rotating';
    group_id?: number | null;
    expires_in_minutes?: number;
    custom_code?: string;
  }): Promise<GenerateCodeResponse> {
    const res = await api.post('/admin/activation-codes/generate', params);
    return res.data;
  },

  /**
   * Verify parent activation code.
   */
  async verifyCode(params: {
    code: string;
    group_id?: number | null;
  }): Promise<VerifyCodeResponse> {
    const res = await api.post('/parent/activation/verify', params);
    return res.data;
  },

  /**
   * Admin only: Revoke active code immediately.
   */
  async revokeCode(id: number): Promise<{ success: boolean; message: string; id: number; status: string }> {
    const res = await api.post('/admin/activation-codes/revoke', { id });
    return res.data;
  },

  /**
   * Admin only: List activation codes.
   */
  async getCodes(page = 1): Promise<{ data: ActivationCodeItem[]; current_page: number; last_page: number; total: number }> {
    const res = await api.get(`/admin/activation-codes?page=${page}`);
    return res.data;
  },

  /**
   * Admin only: List activation audit logs.
   */
  async getLogs(page = 1): Promise<{ data: ActivationAuditLogItem[]; current_page: number; last_page: number; total: number }> {
    const res = await api.get(`/admin/activation-codes/logs?page=${page}`);
    return res.data;
  },
};

export default activationService;
