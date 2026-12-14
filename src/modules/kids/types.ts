export interface KidChild {
  id: number;
  name: string;
  photo_url?: string;
  level: string;
  section: string;
}

export type KidsLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type KidsContentType = 'game' | 'story';

export interface KidsGameQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KidsGame {
  id: string;
  level: KidsLevel;
  title: string;
  skill: string;
  questions: KidsGameQuestion[];
}

export interface KidsStoryQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KidsStory {
  id: string;
  level: KidsLevel;
  title: string;
  theme: string;
  text: string;
  questions: KidsStoryQuestion[];
}

export interface KidsGameContentJson {
  questions: KidsGameQuestion[];
}

export interface KidsStoryContentJson {
  text: string;
  questions: KidsStoryQuestion[];
}

export type KidsContentJson = KidsGameContentJson | KidsStoryContentJson;

export interface KidsLevelRef {
  id: number;
  name: string;
}

export interface KidsSectionRef {
  id: number;
  name: string;
  level_id?: number;
  level_name?: string;
  code?: string | null;
  capacity?: number | null;
  students_count?: number;
  level?: KidsLevelRef | string | null;
}

export interface KidsAdminContentRecord {
  id: number;
  type: KidsContentType;
  level: number | KidsLevelRef;
  level_id?: number;
  title: string;
  skill: string | null;
  theme: string | null;
  content_json: unknown;
  is_active: boolean;
  created_by: number | null;
  updated_by?: number | null;
  created_at: string;
  updated_at?: string;
  sections: KidsSectionRef[];
}

export interface KidsPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface KidsAdminListResponse {
  data: KidsAdminContentRecord[];
  pagination: KidsPagination;
}

export interface KidsAdminListParams {
  level?: KidsLevel | '';
  type?: KidsContentType | '';
  skill?: string;
  is_active?: '1' | '0' | boolean | '';
  search?: string;
  page?: number;
  per_page?: number;
}

export interface KidsContentPayload {
  type: KidsContentType;
  level: KidsLevel;
  title: string;
  skill: string;
  theme?: string | null;
  content_json: KidsContentJson;
  is_active?: boolean;
}

export interface KidsTeacherListParams {
  mine?: 1 | 0;
  level?: KidsLevel | '';
  type?: KidsContentType | '';
  skill?: string;
}

export interface KidsTeacherContentRecord {
  id: number;
  type: KidsContentType;
  title: string;
  skill: string | null;
  theme: string | null;
  content_json?: unknown;
  level_id: number;
  level_name: string | null;
  is_active: boolean;
  created_by: number | null;
  can_edit: boolean;
  sections: KidsSectionRef[];
  submissions_count?: number;
  created_at?: string | null;
}

export interface KidsParentChildStatus {
  student_id: number;
  section_id: number;
  submitted: boolean;
  status: 'submitted' | 'graded' | null;
}

export interface KidsParentContentSummary {
  id: number;
  type: KidsContentType;
  title: string;
  skill: string | null;
  theme: string | null;
  level_id: number;
  level_name: string | null;
  children: KidsParentChildStatus[];
}

export interface KidsSubmissionAnswer {
  question_id: string;
  selected_index: number;
}

export interface KidsSubmissionResult {
  correct: number;
  total: number;
  score: number;
  per_question?: ReadonlyArray<Record<string, unknown>>;
}

export interface KidsSubmissionRecord {
  id: number;
  content_id?: number;
  content_title?: string;
  section_id?: number;
  student_id?: number;
  status: 'submitted' | 'graded';
  answers: KidsSubmissionAnswer[];
  results: KidsSubmissionResult | null;
  submitted_at: string | null;
  graded_at: string | null;
}

export interface KidsParentContentDetail {
  id: number;
  type: KidsContentType;
  title: string;
  skill: string | null;
  theme: string | null;
  content_json: unknown;
  level_id: number;
  level_name: string | null;
  student_id: number;
  section_id: number;
  submission: KidsSubmissionRecord | null;
  fromOfflineSnapshot?: boolean;
}

export interface KidsParentListResult {
  items: KidsParentContentSummary[];
  fromOfflineSnapshot: boolean;
}

export interface KidsSubmitAnswersPayload {
  student_id: number;
  answers: KidsSubmissionAnswer[];
}

export type KidsConversionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
