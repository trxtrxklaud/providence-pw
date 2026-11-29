export interface TeacherSection {
  id: number;
  name: string;
  level?: string;
  students_count: number;
}

export interface SectionStudent {
  enrollment_id: number;
  student_id: number;
  name: string;
  student_code?: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceEntryPayload {
  enrollment_id: number;
  status: AttendanceStatus;
  note?: string;
}

/** مطابق لـ TeacherController@storeAttendance: date + entries[]. */
export interface AttendanceSubmitPayload {
  date: string;
  entries: AttendanceEntryPayload[];
}

export interface ResultEntryPayload {
  enrollment_id: number;
  score: number;
  max_score?: number;
  idempotency_key?: string;
}

export type GradeWorkflowStatus =
  | 'draft'
  | 'submitted'
  | 'published'
  | 'returned'
  | 'cancelled';

export interface WorkflowResultItem {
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
  status: GradeWorkflowStatus;
  lock_version: number;
  remarks: string | null;
  return_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  deleted_at: string | null;
}

/** مطابق لـ TeacherController@storeResults: subject + term + publish + entries[]. */
export interface ResultSubmitPayload {
  subject: string;
  term?: string;
  publish?: boolean;
  entries: ResultEntryPayload[];
}

export interface AnnouncementPayload {
  title: string;
  body: string;
  publish?: boolean;
}

export interface MutationResponse {
  message: string;
  saved: number;
}
