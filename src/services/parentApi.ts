import { api } from './api';
import {
  getActiveEnrollment,
  normalizeStudentEnrollment,
  getSectionName,
  getLevelName,
  getAcademicYearString,
} from '../utils/enrollment';

export interface ChildIndicator {
  today_homework_count: number;
  upcoming_exam: {
    id: number;
    subject: string;
    exam_date: string;
    start_time: string;
    room: string;
    days_remaining: number;
    days_text: string;
    is_near: boolean;
  } | null;
  latest_result: {
    subject: string;
    score: number;
    max_score: number;
    term?: string;
    remarks?: string;
  } | null;
  payment_status: 'paid' | 'partial' | 'unpaid';
}

export interface ChildCard {
  id: number;
  name: string;
  photo_url?: string;
  section: string;
  level: string;
  academic_year: string;
  indicators: ChildIndicator;
}

export interface HomeSummaryResponse {
  parent: {
    id: number;
    name: string;
    first_name: string;
    phone: string;
  };
  today_summary: {
    children_count: number;
    homework_due_count: number;
    upcoming_exams_count: number;
    next_exam: {
      id: number;
      subject: string;
      exam_date: string;
      start_time: string;
      room: string;
      days_remaining: number;
      days_text: string;
      is_near: boolean;
    } | null;
    new_notifications_count: number;
    unread_messages_count: number;
    payment_status: 'paid' | 'partial' | 'unpaid';
  };
  children: ChildCard[];
  recent_announcements: Array<{
    id: number;
    title: string;
    body: string;
    published_at: string;
    is_school: boolean;
    section?: string;
  }>;
  quick_shortcuts: Array<{
    id: string;
    label: string;
    icon: string;
    route: string;
  }>;
}

export interface ExamItem {
  id: number;
  student_id?: number;
  student_name?: string;
  section?: string;
  subject: string;
  exam_date: string;
  start_time: string;
  duration_minutes: number;
  room: string;
  exam_type: string;
  days_remaining: number;
  days_text: string;
  is_near: boolean;
}

export interface HomeworkItem {
  id: number;
  student_id?: number;
  student_name?: string;
  section?: string;
  subject: string;
  title: string;
  description: string;
  due_date: string;
  attachment_url?: string;
  teacher?: string;
  days_remaining: number;
  days_text: string;
  is_due_soon: boolean;
  status: 'pending' | 'completed';
}

export interface ExerciseItem {
  id: number;
  section_id?: number;
  subject: string;
  title: string;
  description?: string;
  file_url?: string;
  created_at: string;
}

export interface CaptureItem {
  id: number;
  student_id?: number;
  student_name?: string;
  section_id: number;
  section?: string;
  type: 'homework' | 'whiteboard';
  type_text: string;
  title: string | null;
  image_url: string;
  file_size: number;
  teacher?: string | null;
  created_at: string;
}

export interface ResultItem {
  id: number;
  student_id?: number;
  student_name?: string;
  section?: string;
  subject: string;
  term: string;
  score: number;
  max_score: number;
  remarks?: string;
  published_at?: string;
}

export interface PaymentMonthItem {
  installment_number?: number;
  month_key?: string;
  month_name: string;
  status: 'paid' | 'overdue' | 'upcoming' | 'partial' | 'unpaid';
  is_due_now: boolean;
}

export interface PaymentStatusResponse {
  section_title: string;
  student_id: number;
  student_name: string;
  months: PaymentMonthItem[];
  paid_count?: number;
  overdue_count?: number;
  upcoming_count?: number;
  summary_text: string;
  has_delay: boolean;
}

export interface ParentClubItem {
  id: number;
  name: string;
  description: string | null;
  monthly_fee: number | null;
  is_active: boolean;
  is_enrolled: boolean;
  subscription_status: string | null;
  start_date: string | null;
}

export interface ParentClubsResponse {
  student_id: number;
  student_name: string;
  academic_year: string | null;
  clubs: ParentClubItem[];
}

export interface MessageItem {
  id: number;
  is_outgoing: boolean;
  sender_name: string;
  student_name?: string;
  subject?: string;
  body: string;
  attachment_url?: string;
  read_at?: string;
  created_at: string;
}

export const parentAPI = {
  getHomeSummary: async (): Promise<HomeSummaryResponse> => {
    const [summaryRes, childrenRes] = await Promise.allSettled([
      api.get('/mobile/parent/home-summary'),
      api.get('/mobile/parent/children'),
    ]);

    if (summaryRes.status === 'rejected') {
    throw summaryRes.reason;
  }

  const data: HomeSummaryResponse = (summaryRes.value.data || {}) as any;
    const rawChildren = childrenRes.status === 'fulfilled'
      ? (Array.isArray(childrenRes.value.data) ? childrenRes.value.data : childrenRes.value.data?.data || [])
      : [];

    if (data.children && Array.isArray(data.children) && rawChildren.length > 0) {
      data.children = data.children.map((childCard) => {
        const fullChild = rawChildren.find((c: any) => c.id === childCard.id);
        if (fullChild) {
          const activeEnr = getActiveEnrollment(fullChild.enrollments);
          if (activeEnr) {
            return {
              ...childCard,
              section: getSectionName(activeEnr) || childCard.section,
              level: getLevelName(activeEnr) || childCard.level,
              academic_year: getAcademicYearString(activeEnr) || childCard.academic_year,
            };
          }
        }
        return childCard;
      });
    }

    return data;
  },

  getChildren: async () => {
    // الخادم هو المصدر الوحيد — لا fallback محلي.
    // الفشل ينبثق للمُستهلك (خطأ) والقائمة الفارغة تعني لا أبناء مرتبطين.
    const res = await api.get('/mobile/parent/children');
    const raw = Array.isArray(res.data) ? res.data : (res.data?.data || []);
    return raw.map((c: any) => normalizeStudentEnrollment(c));
  },

  getChild: async (id: number) => {
    const [childRes, childrenRes] = await Promise.allSettled([
      api.get(`/mobile/parent/children/${id}`),
      api.get('/mobile/parent/children'),
    ]);

    // فشل الشبكة = خطأ (ينبثق للمستهلك — يظهر ErrorState + إعادة محاولة) — لا قيمة فارغة كاذبة.
    if (childRes.status === 'rejected') throw childRes.reason;

    const child = childRes.status === 'fulfilled' ? childRes.value.data : {};
    const rawChildren = childrenRes.status === 'fulfilled'
      ? (Array.isArray(childrenRes.value.data) ? childrenRes.value.data : childrenRes.value.data?.data || [])
      : [];

    const fullChild = rawChildren.find((c: any) => c.id === id);
    if (fullChild) {
      const activeEnr = getActiveEnrollment(fullChild.enrollments);
      if (activeEnr) {
        return {
          ...child,
          section: getSectionName(activeEnr) || child.section,
          level: getLevelName(activeEnr) || child.level,
          academic_year: getAcademicYearString(activeEnr) || child.academic_year,
          enrollments: fullChild.enrollments,
        };
      }
    }

    return child;
  },

  getTimetable: async (studentId: number) => {
    // الجدول من API فقط — لا fallback محلي (pwaDb).
    // فشل = خطأ (ينبثق للمستهلك)، فارغ = days: [] (EmptyState في الواجهة).
    const res = await api.get(`/mobile/parent/children/${studentId}/timetable`);
    const data = res.data;
    if (!data || !Array.isArray(data.days)) {
      return { student_id: studentId, days: [] };
    }
    return data;
  },

  getChildExams: async (studentId: number): Promise<{ upcoming: ExamItem[]; past: ExamItem[] }> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/exams`);
    return res.data;
  },

  getAllExams: async (): Promise<{ upcoming: ExamItem[]; past: ExamItem[] }> => {
    const res = await api.get('/mobile/parent/exams');
    return res.data;
  },

  getChildHomework: async (studentId: number): Promise<{ homework: HomeworkItem[] }> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/homework`);
    return res.data;
  },

  getAllHomework: async (): Promise<{ homework: HomeworkItem[] }> => {
    const res = await api.get('/mobile/parent/homework');
    return res.data;
  },

  getChildCaptures: async (studentId: number): Promise<{ captures: CaptureItem[] }> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/captures`);
    return res.data;
  },

  getAllCaptures: async (): Promise<{ captures: CaptureItem[] }> => {
    const res = await api.get('/mobile/parent/captures');
    return res.data;
  },

  getChildExercises: async (studentId: number): Promise<{ exercises: ExerciseItem[] }> => {
    // الخادم هو المصدر الأول والأخير — فشل الAPI خطأ يُعرض للمستخدم، وليس قائمة فارغة.
    const res = await api.get(`/mobile/parent/children/${studentId}/exercises`);
    return res.data;
  },

  getAllExercises: async (): Promise<{ exercises: ExerciseItem[] }> => {
    // الخادم هو المصدر الأول والأخير — فشل الAPI خطأ يُعرض للمستخدم، وليس قائمة فارغة.
    const res = await api.get('/mobile/parent/exercises');
    return res.data;
  },

  getChildResults: async (studentId: number): Promise<{ results: ResultItem[] }> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/results`);
    return res.data;
  },

  getAllResults: async (): Promise<{ results: ResultItem[] }> => {
    const res = await api.get('/mobile/parent/results');
    return res.data;
  },

  getChildAttendance: async (studentId: number) => {
    const res = await api.get(`/mobile/parent/children/${studentId}/attendance`);
    return res.data;
  },

  getPaymentStatus: async (studentId: number): Promise<PaymentStatusResponse> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/payment-status`);
    return res.data;
  },

  getChildClubs: async (studentId: number): Promise<ParentClubsResponse> => {
    const res = await api.get(`/mobile/parent/children/${studentId}/clubs`);
    return res.data;
  },

  getMessages: async (): Promise<{ messages: MessageItem[] }> => {
    const res = await api.get('/mobile/parent/messages');
    return res.data;
  },

  sendMessage: async (formData: FormData, idempotencyKey?: string) => {
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
    };
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const res = await api.post('/mobile/parent/messages', formData, {
      headers,
    });
    return res.data;
  },

  markMessageRead: async (messageId: number): Promise<{ success: boolean; id: number; read_at: string }> => {
    const res = await api.post(`/mobile/parent/messages/${messageId}/read`);
    return res.data;
  },

  deleteMessage: async (messageId: number): Promise<{ success: boolean; message: string }> => {
    const res = await api.delete(`/mobile/parent/messages/${messageId}`);
    return res.data;
  },

  updateProfile: async (data: { first_name: string; last_name: string }) => {
    const res = await api.post('/mobile/parent/profile', data);
    return res.data;
  },

  changePassword: async (data: { current_password: string; new_password: string }) => {
    const res = await api.post('/mobile/parent/change-password', data);
    return res.data;
  },
};
