import apiClient from './api';

export type MockExamAttendanceStatus =
  | 'pending'
  | 'present'
  | 'absent_excused'
  | 'absent_unexcused';

export interface MockExamSectionItem {
  id: number;
  name: string;
  code: string;
}

export interface MockExamSubjectItem {
  id: number;
  cycle_id: number;
  subject_code: string;
  subject_name: string;
  source_subject_names: string[];
  section_teacher_assignments: Record<string, number[]>;
  allow_general_section_teacher: boolean;
  max_score: number;
  coefficient: number;
  exam_date: string | null;
  start_time: string | null;
  duration_minutes: number | null;
  room: string | null;
  sort_order: number;
  is_active: boolean;
  entered_scores_count?: number;
  has_entered_scores?: boolean;
  is_scoring_locked?: boolean;
}

export interface MockExamCycleItem {
  id: number;
  academic_year_id: number;
  level_id: number;
  level_name: string;
  level_code: string;
  cycle_number: number;
  name: string;
  exam_start_date: string | null;
  exam_end_date: string | null;
  is_calendar_visible: boolean;
  calendar_published_at: string | null;
  status: 'draft' | 'published' | 'archived';
  results_published_at: string | null;
  reference_period_key: string | null;
  reference_period_label: string | null;
  show_section_average_to_parents: boolean;
  min_complete_for_section_avg: number;
  pass_threshold_20: number;
  has_entered_scores?: boolean;
  entered_scores_count?: number;
  is_scoring_locked?: boolean;
  notes: string | null;
  sections: MockExamSectionItem[];
  subjects: MockExamSubjectItem[];
}

export interface MockExamStudentScoreRow {
  enrollment_id: number;
  student_id: number;
  student_code: string | null;
  student_name: string;
  attendance_status: MockExamAttendanceStatus;
  attendance_label: string;
  raw_score: number | null;
  max_score: number;
  coefficient: number;
  normalized_score_20: number | null;
  lock_version: number;
  remarks: string | null;
  entered_at: string | null;
}

export interface MockExamScoreSheetResponse {
  cycle: {
    id: number;
    name: string;
    status: string;
    is_published: boolean;
    academic_year_id: number;
    level_id: number;
  };
  section: MockExamSectionItem;
  subject: {
    id: number;
    subject_code: string;
    subject_name: string;
    max_score: number;
    coefficient: number;
  };
  summary: {
    total_students: number;
    present_count: number;
    absent_excused_count: number;
    absent_unexcused_count: number;
    pending_count: number;
  };
  allowed_statuses: Record<MockExamAttendanceStatus, string>;
  students: MockExamStudentScoreRow[];
}

export interface CsvImportErrorItem {
  row_number: number;
  enrollment_id?: number | string | null;
  student_name?: string | null;
  field: string;
  message: string;
}

export interface CsvImportPreviewRow {
  row_number: number;
  enrollment_id: number;
  student_id: number;
  student_code?: string | null;
  student_name: string;
  old_status?: string;
  old_raw_score?: number | null;
  new_status?: string;
  new_raw_score?: number | null;
  normalized_score_20?: number | null;
  remarks?: string | null;
  has_change?: boolean;
  scale_max?: number;
  average_score?: number | null;
}

export interface CsvImportResult {
  success: boolean;
  message: string;
  committed: boolean;
  valid: boolean;
  conflict?: boolean;
  total_rows: number;
  valid_rows_count: number;
  changed_rows_count?: number;
  error_rows_count: number;
  errors: CsvImportErrorItem[];
  expected_lock_versions?: Record<string, number>;
  preview_rows: CsvImportPreviewRow[];
  sheet?: MockExamScoreSheetResponse;
}

export interface TeacherAssignmentGroup {
  cycle_id: number;
  cycle_name: string;
  cycle_status: 'draft' | 'published' | 'archived';
  level_id: number;
  level_name: string;
  section_id: number;
  section_name: string;
  subjects: Array<{
    subject_id: number;
    subject_code: string;
    subject_name: string;
    max_score: number;
    coefficient: number;
  }>;
}

export const mockExamService = {
  // ── Admin ──────────────────────────────────────────────────────────
  async getLevelConfigs(academicYearId?: number) {
    const res = await apiClient.get('/mobile/admin/mock-exams/level-configs', {
      params: academicYearId ? { academic_year_id: academicYearId } : undefined,
    });
    return res.data;
  },

  async updateLevelConfig(payload: {
    level_id: number;
    planned_cycles_count: number;
    pass_threshold_20?: number;
    academic_year_id?: number;
  }) {
    const res = await apiClient.put('/mobile/admin/mock-exams/level-configs', payload);
    return res.data;
  },

  async getSuggestedSubjects(levelId: number, academicYearId?: number) {
    const res = await apiClient.get(`/mobile/admin/mock-exams/levels/${levelId}/suggested-subjects`, {
      params: academicYearId ? { academic_year_id: academicYearId } : undefined,
    });
    return res.data;
  },

  async getCycles(params?: { academic_year_id?: number; level_id?: number }): Promise<{
    academic_year: { id: number; name: string } | null;
    cycles: MockExamCycleItem[];
  }> {
    const res = await apiClient.get('/mobile/admin/mock-exams/cycles', { params });
    return res.data;
  },

  async getCycle(cycleId: number): Promise<{ cycle: MockExamCycleItem }> {
    const res = await apiClient.get(`/mobile/admin/mock-exams/cycles/${cycleId}`);
    return res.data;
  },

  async createCycle(payload: Record<string, any>) {
    const res = await apiClient.post('/mobile/admin/mock-exams/cycles', payload);
    return res.data;
  },

  async updateCycle(cycleId: number, payload: Record<string, any>) {
    const res = await apiClient.put(`/mobile/admin/mock-exams/cycles/${cycleId}`, payload);
    return res.data;
  },

  async upsertSubject(cycleId: number, payload: Record<string, any>) {
    const res = await apiClient.post(`/mobile/admin/mock-exams/cycles/${cycleId}/subjects`, payload);
    return res.data;
  },

  async getAdminScoreSheet(
    cycleId: number,
    sectionId: number,
    subjectId: number
  ): Promise<MockExamScoreSheetResponse> {
    const res = await apiClient.get(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/scores`
    );
    return res.data;
  },

  async saveAdminStudentScore(
    cycleId: number,
    sectionId: number,
    subjectId: number,
    payload: {
      enrollment_id: number;
      student_id?: number;
      attendance_status: MockExamAttendanceStatus;
      raw_score: number | null;
      expected_lock_version?: number;
      idempotency_key?: string;
      reason?: string;
      remarks?: string | null;
    }
  ) {
    const res = await apiClient.post(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/scores`,
      payload
    );
    return res.data;
  },

  async downloadAdminSubjectCsvTemplate(cycleId: number, sectionId: number, subjectId: number): Promise<string> {
    const res = await apiClient.get(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/csv-template`,
      { responseType: 'text' }
    );
    return res.data;
  },

  async importAdminSubjectCsv(
    cycleId: number,
    sectionId: number,
    subjectId: number,
    payload: {
      csv_content: string;
      file_name?: string;
      mode: 'preview' | 'commit';
      reason?: string;
      expected_lock_versions?: Record<string, number>;
    }
  ): Promise<CsvImportResult> {
    const res = await apiClient.post(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/import-csv`,
      payload
    );
    return res.data;
  },

  async getSectionReferenceAverages(cycleId: number, sectionId: number) {
    const res = await apiClient.get(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/reference-averages`
    );
    return res.data;
  },

  async saveSectionReferenceAverage(
    cycleId: number,
    sectionId: number,
    payload: {
      enrollment_id: number;
      student_id?: number;
      scale_max?: number;
      average_score: number | null | '';
    }
  ) {
    const res = await apiClient.post(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/reference-averages`,
      payload
    );
    return res.data;
  },

  async downloadReferenceCsvTemplate(cycleId: number, sectionId: number): Promise<string> {
    const res = await apiClient.get(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/reference-averages/csv-template`,
      { responseType: 'text' }
    );
    return res.data;
  },

  async importReferenceCsv(
    cycleId: number,
    sectionId: number,
    payload: { csv_content: string; mode: 'preview' | 'commit' }
  ): Promise<CsvImportResult> {
    const res = await apiClient.post(
      `/mobile/admin/mock-exams/cycles/${cycleId}/sections/${sectionId}/reference-averages/import-csv`,
      payload
    );
    return res.data;
  },

  async getPublishPreview(cycleId: number) {
    const res = await apiClient.get(`/mobile/admin/mock-exams/cycles/${cycleId}/publish-preview`);
    return res.data;
  },

  async publishCycle(cycleId: number) {
    const res = await apiClient.post(`/mobile/admin/mock-exams/cycles/${cycleId}/publish`);
    return res.data;
  },

  async getCycleAudits(cycleId: number, params?: { subject_id?: number; only_post_publish?: boolean }) {
    const res = await apiClient.get(`/mobile/admin/mock-exams/cycles/${cycleId}/audits`, { params });
    return res.data;
  },

  async getAdminStatistics(params?: {
    academic_year_id?: number;
    level_id?: number;
    cycle_id?: number;
    section_id?: number;
    subject_id?: number;
  }) {
    const res = await apiClient.get('/mobile/admin/mock-exams/statistics', { params });
    return res.data;
  },

  // ── Teacher ────────────────────────────────────────────────────────
  async getTeacherAssignedSubjects(): Promise<{ assignments: TeacherAssignmentGroup[] }> {
    const res = await apiClient.get('/mobile/teacher/mock-exams/assigned-subjects');
    return res.data;
  },

  async getTeacherScoreSheet(
    cycleId: number,
    sectionId: number,
    subjectId: number
  ): Promise<MockExamScoreSheetResponse> {
    const res = await apiClient.get(
      `/mobile/teacher/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/scores`
    );
    return res.data;
  },

  async saveTeacherStudentScore(
    cycleId: number,
    sectionId: number,
    subjectId: number,
    payload: {
      enrollment_id: number;
      student_id?: number;
      attendance_status: MockExamAttendanceStatus;
      raw_score: number | null;
      expected_lock_version?: number;
      idempotency_key?: string;
      remarks?: string | null;
    }
  ) {
    const res = await apiClient.post(
      `/mobile/teacher/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/scores`,
      payload
    );
    return res.data;
  },

  async downloadTeacherSubjectCsvTemplate(cycleId: number, sectionId: number, subjectId: number): Promise<string> {
    const res = await apiClient.get(
      `/mobile/teacher/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/csv-template`,
      { responseType: 'text' }
    );
    return res.data;
  },

  async importTeacherSubjectCsv(
    cycleId: number,
    sectionId: number,
    subjectId: number,
    payload: {
      csv_content: string;
      file_name?: string;
      mode: 'preview' | 'commit';
      expected_lock_versions?: Record<string, number>;
    }
  ): Promise<CsvImportResult> {
    const res = await apiClient.post(
      `/mobile/teacher/mock-exams/cycles/${cycleId}/sections/${sectionId}/subjects/${subjectId}/import-csv`,
      payload
    );
    return res.data;
  },

  async getTeacherSectionStatistics(
    cycleId: number,
    sectionId: number,
    params?: { subject_id?: number }
  ) {
    const res = await apiClient.get(
      `/mobile/teacher/mock-exams/cycles/${cycleId}/sections/${sectionId}/statistics`,
      { params }
    );
    return res.data;
  },

  // ── Parent ─────────────────────────────────────────────────────────
  async getParentChildMockExams(studentId: number) {
    const res = await apiClient.get(`/mobile/parent/children/${studentId}/mock-exams`);
    return res.data;
  },

  async getParentAllMockExams() {
    const res = await apiClient.get('/mobile/parent/mock-exams');
    return res.data;
  },
};
