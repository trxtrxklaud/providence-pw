import apiClient from './api';

export interface ReportCardSubject {
  name: string;
  score: number;
  max_score: number;
}

export interface ReportCardParsedData {
  subjects: ReportCardSubject[];
  average: number | null;
  grade_label: string;
  remarks: string | null;
  match_confidence?: string;
}

export interface StudentReportCardItem {
  id: number;
  batch_id: number | null;
  student_id: number;
  student_name: string;
  class_id: number;
  section_label: string;
  term: string;
  source_type: 'image' | 'file' | 'link';
  parsed_data: ReportCardParsedData;
  published_at: string | null;
  created_at: string | null;
}

export interface ReportCardSectionOption {
  id: number;
  name: string;
  level_name: string;
  level_code?: string;
  level_order?: number;
  mock_exam_options?: string[];
  label: string;
}

export interface ResultImportBatchItem {
  id: number;
  class_id: number;
  section_label: string;
  term: string;
  source_type: 'image' | 'file' | 'link';
  original_filename: string | null;
  source_url: string | null;
  status: 'pending' | 'processing' | 'parsed' | 'published' | 'failed';
  ai_provider: string | null;
  error_message: string | null;
  total_rows: number;
  matched_count: number;
  unmatched_count: number;
  published_at: string | null;
  created_at: string | null;
}

export interface UnmatchedParsedRow {
  row_index: number;
  student_ref: string;
  student_code: string | null;
  subjects: ReportCardSubject[];
  average: number | null;
  grade_label: string;
  remarks: string | null;
}

export interface ResultImportBatchDetail extends ResultImportBatchItem {
  cards: StudentReportCardItem[];
  unmatched_rows: UnmatchedParsedRow[];
  section_students: Array<{ id: number; name: string; registration_no: string | null }>;
}

export const reportCardsApi = {
  // الإدارة
  async getAdminSections(): Promise<ReportCardSectionOption[]> {
    const res = await apiClient.get('/mobile/admin/report-cards/sections');
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  async listAdminBatches(params?: { class_id?: number; term?: string }): Promise<ResultImportBatchItem[]> {
    const res = await apiClient.get('/mobile/admin/report-cards/batches', {
      params,
      forceRefresh: true,
    } as any);
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  async importBatch(payload: {
    class_id: number;
    term: string;
    mock_exam?: string;
    source_type: 'image' | 'file' | 'link';
    file?: File | null;
    source_url?: string;
  }): Promise<{ success: boolean; message: string; data: ResultImportBatchItem }> {
    const fd = new FormData();
    fd.append('class_id', String(payload.class_id));
    fd.append('term', payload.term);
    if (payload.mock_exam && payload.mock_exam.trim() !== '') {
      fd.append('mock_exam', payload.mock_exam.trim());
    }
    fd.append('source_type', payload.source_type);
    if (payload.file) {
      fd.append('file', payload.file);
    }
    if (payload.source_url) {
      fd.append('source_url', payload.source_url);
    }
    const res = await apiClient.post('/mobile/admin/report-cards/import', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return res.data;
  },

  async getAdminBatch(batchId: number): Promise<ResultImportBatchDetail> {
    const res = await apiClient.get(`/mobile/admin/report-cards/batches/${batchId}`, {
      forceRefresh: true,
    } as any);
    return res.data?.data;
  },

  async publishBatch(
    batchId: number,
    payload: {
      class_id?: number;
      term?: string;
      assignments?: Array<{ row_index: number; student_id: number }>;
    }
  ): Promise<{
    success: boolean;
    message: string;
    published_count: number;
    notified_parents_count: number;
    batch: ResultImportBatchItem;
  }> {
    const res = await apiClient.post(`/mobile/admin/report-cards/batches/${batchId}/publish`, payload);
    return res.data;
  },

  async listAdminCards(params?: {
    class_id?: number;
    term?: string;
    published_only?: boolean;
  }): Promise<StudentReportCardItem[]> {
    const res = await apiClient.get('/mobile/admin/report-cards', {
      params,
      forceRefresh: true,
    } as any);
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  // الولي
  async listParentCards(params?: {
    student_id?: number;
    term?: string;
  }): Promise<{ data: StudentReportCardItem[]; terms: string[] }> {
    const res = await apiClient.get('/mobile/parent/report-cards', {
      params,
      forceRefresh: true,
    } as any);
    return {
      data: Array.isArray(res.data?.data) ? res.data.data : [],
      terms: Array.isArray(res.data?.terms) ? res.data.terms : [],
    };
  },
};
