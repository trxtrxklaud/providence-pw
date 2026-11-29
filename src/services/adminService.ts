import apiClient from './api';
import { isBrowserOnline, OfflineActionBlockedError } from '@/lib/networkState';
import type {
  PwaResource,
  PwaExercise,
  PwaTransfer,
} from '@/db/pwaDb';

const loadPwaDb = () => import('@/db/pwaDb').then((m) => m.default);

// ─── Types ───────────────────────────────────────────────────────────────────

/** Legacy type kept for AdminUsersPage compatibility. */
export interface AdminUserItem {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  is_active: boolean;
  role?: { id: number; name: string; display_name: string };
}

export interface AdminStats {
  academic_year: string | null;
  total_students: number;
  active_enrollments: number;
  total_males: number;
  total_females: number;
  sections_count: number;
  levels_count: number;
  active_teachers: number;
  active_clubs: number;
  club_subscriptions: number;
  families_count: number;
}

export interface AdminLevel {
  id: number;
  name: string;
  order: number;
  sections_count: number;
}

export interface AdminTeacherRef {
  id: number;
  full_name: string;
  subject: string | null;
}

export interface AdminSection {
  id: number;
  level_id: number;
  name: string;
  code: string | null;
  capacity: number | null;
  active_students_count: number;
  level?: AdminLevel;
  teachers?: AdminTeacherRef[];
}

export interface AdminSectionDetail {
  data: AdminSection;
  teachers: AdminTeacherRef[];
  students: AdminSectionStudent[];
}

export interface AdminSectionStudent {
  id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  gender: string;
  dob: string | null;
  guardian_phone: string | null;
  guardian_first_name: string | null;
  guardian_last_name: string | null;
  enrollment_id: number;
}

export interface AdminFamily {
  guardian_phone: string;
  guardian_first_name: string;
  guardian_last_name: string;
  mother_name: string | null;
  guardian_email: string | null;
  student_count: number;
}

export interface AdminStudent {
  id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  first_name_fr?: string | null;
  last_name_fr?: string | null;
  gender: string;
  dob: string | null;
  guardian_phone: string | null;
  guardian_first_name: string | null;
  guardian_last_name: string | null;
  guardian_email?: string | null;
  status: string;
  deleted_at?: string | null;
  photo?: string | null;
  enrollment_date: string | null;
  enrollments?: Array<{
    id: number;
    status: string;
    section?: { id: number; name: string; code?: string | null } | null;
    level?: { id: number; name: string } | null;
    academic_year?: { id: number; name: string } | null;
  }>;
}

export interface AdminStudentDetail extends AdminStudent {
  attendance: AttendanceRecord[];
  results: ResultRecord[];
  fees: FeeRecord[];
  clubs: ClubSubRecord[];
}

export interface AttendanceRecord {
  date: string;
  status: string;
  note: string | null;
}

export interface ResultRecord {
  subject: string;
  term: string;
  score: string;
  max_score: string;
  published_at: string | null;
}

export interface FeeRecord {
  id: number;
  description: string;
  fee_type: string | null;
  amount_due: number;
  outstanding: number;
  due_date: string | null;
  status: string;
}

export interface ClubSubRecord {
  id: number;
  club: { id: number; name: string; monthly_fee: string; is_active: boolean } | null;
}

export interface AdminTeacher {
  id: number;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  job_title: string | null;
  staff_type: string;
  salary_type: string;
  is_active: boolean;
  hire_date: string | null;
  sections: Array<{
    section_id: number;
    section_name: string | null;
    section_code: string | null;
    level_name: string | null;
    subject: string | null;
  }>;
}

export interface AdminTeacherDetail extends AdminTeacher {
  total_students: number;
  attendance_last30: Record<string, number>;
}

export interface AdminClub {
  id: number;
  name: string;
  description: string | null;
  monthly_fee: string;
  is_active: boolean;
  subscriptions_count: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// ─── Admin Messages (صندوق المراسلات الإدارية) ────────────────────────────

export interface AdminMessageSender {
  id: number;
  name: string;
  phone?: string | null;
  role?: string | null;
}

export interface AdminMessageStudent {
  id: number;
  name: string;
  student_code?: string | null;
}

export interface AdminMessageReply {
  id: number;
  subject?: string | null;
  body: string;
  created_at: string;
  actor_type?: string;
  actor_id?: number | null;
  actor_name?: string;
}

export interface AdminMessage {
  id: number;
  subject?: string | null;
  body: string;
  attachment_url?: string | null;
  read_at?: string | null;
  created_at: string;
  is_unread?: boolean;
  sender?: AdminMessageSender | null;
  student?: AdminMessageStudent | null;
  replies?: AdminMessageReply[];
}

export interface AdminReplyResult {
  success: boolean;
  message: string;
  id: number;
  recipient_id: number;
  actor_type?: string;
  actor_id?: number;
  actor_name?: string;
  created_at: string;
}

export interface MobileAdminMember {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  email: string | null;
  role_key: string;
  role_label: string;
  permissions: string[];
  effective_permissions: string[];
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_by: number | null;
  created_at: string | null;
}

export interface MobileAdminRolePreset {
  label: string;
  permissions: string[];
}

export interface MobileAdminTeamResponse {
  success: boolean;
  members: MobileAdminMember[];
  role_presets: Record<string, MobileAdminRolePreset>;
  allowed_permissions: Record<string, string>;
}

export interface CreateTeamMemberPayload {
  name: string;
  username: string;
  phone?: string | null;
  email?: string | null;
  role_key: string;
  role_label?: string | null;
  permissions?: string[];
}

export interface AdminMarkReadResult {
  success: boolean;
  id: number;
  read_at: string;
}

export interface MobileAdminActivityLogItem {
  id: number;
  actor_type: 'primary_admin' | 'mobile_admin' | string;
  actor_id: number | null;
  actor_name: string;
  actor_role_label: string | null;
  action_key: string;
  action_label: string;
  target_type: string | null;
  target_id: number | null;
  target_label: string | null;
  metadata?: Record<string, any> | null;
  occurred_at_tunis: string;
  occurred_date_tunis: string;
  created_at?: string;
}

export interface MobileAdminActivityActor {
  actor_name: string;
  actor_type: string;
  actor_role_label: string | null;
}

export interface MobileAdminActivityLogResponse {
  success: boolean;
  retention_months: number;
  timezone?: string;
  actors: MobileAdminActivityActor[];
  data: PaginatedResponse<MobileAdminActivityLogItem>;
}

// ─── API ────────────────────────────────────────────────────────────────────

const BASE = '/mobile/admin';

export type SectionCreatePayload = {
  name: string;
  level?: string;
  level_id?: number;
  code?: string;
  capacity?: number;
};

export const adminService = {

  // ── إحصاءات ──────────────────────────────────────────────────────────────
  async getStats(): Promise<AdminStats> {
    const res = await apiClient.get<ApiResponse<AdminStats>>(`${BASE}/stats`);
    return res.data.data;
  },

  // ── المستويات ────────────────────────────────────────────────────────────
  async getLevels(): Promise<AdminLevel[]> {
    const sections = await this.getSections();
    if (sections.length > 0) {
      const levelsMap = new Map<string, AdminLevel>();
      for (const s of sections) {
        const levelName = s.level?.name;
        if (!levelName) continue;
        const existing = levelsMap.get(levelName);
        if (existing) {
          existing.sections_count += 1;
        } else {
          levelsMap.set(levelName, {
            id: s.level?.id || levelsMap.size + 1,
            name: levelName,
            order: s.level?.order || levelsMap.size + 1,
            sections_count: 1,
          });
        }
      }
      if (levelsMap.size > 0) {
        return Array.from(levelsMap.values());
      }
    }

    const pwaDb = await loadPwaDb();
    const pwaSections = await pwaDb.getSections();
    const fallbackMap = new Map<string, AdminLevel>();
    let id = 1;
    for (const s of pwaSections) {
      if (s.level && !fallbackMap.has(s.level)) {
        fallbackMap.set(s.level, {
          id: id++,
          name: s.level,
          order: id,
          sections_count: pwaSections.filter((x) => x.level === s.level).length,
        });
      }
    }
    return Array.from(fallbackMap.values());
  },

  // ── الأقسام ──────────────────────────────────────────────────────────────
  async getStudentSearchOptions(): Promise<{
    levels: Array<{ id: number; level_id?: number; label: string }>;
    sections: Array<{ id: number; level_id?: number; label: string }>;
    years: Array<{ id: number; name: string }>;
    active_year?: { id: number; name: string } | null;
  }> {
    try {
      const res = await apiClient.get<any>('/students/search-options');
      return res.data;
    } catch {
      return { levels: [], sections: [], years: [], active_year: { id: 3, name: '2026-2027' } };
    }
  },

  async getSections(_levelId?: number): Promise<AdminSection[]> {
    // 1. Try Live/Cached API first: /teacher-sections/sections (never eagerly loads pwaDb)
    try {
      const res = await apiClient.get<any[]>('/teacher-sections/sections');
      if (Array.isArray(res.data) && res.data.length > 0) {
        return res.data.map((s) => ({
          id: s.id,
          name: s.name,
          code: `L-${s.name}`,
          capacity: 30,
          level_id: s.level?.id || s.id,
          level: {
            id: s.level?.id || s.id,
            name: s.level?.name || '',
            order: s.level?.id || 1,
            sections_count: 1,
          },
          active_students_count: s.student_count ?? 0,
          teachers: Array.isArray(s.teachers) ? s.teachers : [],
        }));
      }
    } catch {
      // fallback to local DB only if API is completely unavailable with no snapshot
    }

    try {
      const pwaDb = await loadPwaDb();
      const pwaSections = await pwaDb.getSections();
      const allStudents = await pwaDb.getStudents();
      const allTeachers = await pwaDb.getTeachers();

      if (pwaSections.length > 0) {
        return pwaSections.map((s) => {
          const sectionStudents = allStudents.filter((st) => st.section_id === s.id && !st.is_archived);
          const sectionTeachers = allTeachers
            .filter((t) => t.assigned_sections?.some((a) => a.section_id === s.id) || t.section_id === s.id)
            .map((t) => ({ id: t.id, full_name: t.name, subject: t.subject }));

          return {
            id: s.id,
            name: s.name,
            code: `L-${s.name}`,
            capacity: s.capacity || 30,
            level_id: s.id,
            level: { id: s.id, name: s.level, order: s.id, sections_count: 1 },
            active_students_count: s.student_count ?? sectionStudents.length,
            teachers: sectionTeachers,
          };
        });
      }
    } catch (err) {
      console.warn('Error reading sections from pwaDb:', err);
    }
    return [];
  },

  async getSection(id: number): Promise<AdminSectionDetail> {
    const pwaDb = await loadPwaDb();
    const s = await pwaDb.getSectionById(id);
    const students = await pwaDb.getStudents({ section_id: id });
    const allTeachers = await pwaDb.getTeachers();

    const mappedStudents: AdminSectionStudent[] = students.map((st) => ({
      id: st.id,
      student_code: st.student_code || `PRV-2026-${st.id}`,
      first_name: st.name,
      last_name: '',
      gender: 'غير محدد',
      dob: null,
      guardian_phone: st.parent_phone || null,
      guardian_first_name: st.parent_name || 'ولي أمر',
      guardian_last_name: null,
      enrollment_id: st.id,
    }));

    const mappedTeachers: AdminTeacherRef[] = allTeachers
      .filter((t) => t.assigned_sections?.some((a) => a.section_id === id) || t.section_id === id)
      .map((t) => ({ id: t.id, full_name: t.name, subject: t.subject }));

    return {
      data: {
        id,
        name: s?.name || `قسم ${id}`,
        code: `SEC-${id}`,
        level_id: id,
        capacity: s?.capacity || 30,
        active_students_count: s?.student_count ?? mappedStudents.length,
        level: s ? { id, name: s.level, order: id, sections_count: 1 } : undefined,
      },
      teachers: mappedTeachers,
      students: mappedStudents,
    };
  },

  async createSection(payload: SectionCreatePayload): Promise<AdminSection> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    let levelName = payload.level || 'السنة الأولى';
    if (!payload.level && payload.level_id) {
      const levels = await this.getLevels();
      const match = levels.find((l) => l.id === payload.level_id);
      if (match) levelName = match.name;
    }
    const pwaDb = await loadPwaDb();
    const s = await pwaDb.addSection({ name: payload.name, level: levelName });
    return {
      id: s.id,
      name: s.name,
      code: payload.code || `L-${s.name}`,
      capacity: payload.capacity || 30,
      level_id: payload.level_id || s.id,
      level: { id: s.id, name: s.level, order: s.id, sections_count: 1 },
      active_students_count: 0,
      teachers: [],
    };
  },

  async updateSection(id: number, payload: Partial<{ name: string; level: string; level_id?: number }>): Promise<any> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    return pwaDb.updateSection(id, payload);
  },

  async deleteSection(id: number): Promise<{ message: string }> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteSection(id);
    return { message: 'تم حذف القسم بنجاح من المنظومة' };
  },

  async getSectionTimetable(sectionId: number) {
    const res = await apiClient.get(`${BASE}/sections/${sectionId}/timetable`);
    return res.data;
  },

  // ── العائلات ─────────────────────────────────────────────────────────────
  async getFamilies(page = 1, perPage = 20, search = ''): Promise<PaginatedResponse<AdminFamily>> {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<AdminFamily>>>(`${BASE}/families`, {
      params: { page, per_page: perPage, search: search || undefined },
    });
    return res.data.data;
  },

  async getFamily(phone: string) {
    const res = await apiClient.get(`${BASE}/families/show`, { params: { phone } });
    return res.data;
  },

  // ── التلاميذ ─────────────────────────────────────────────────────────────
  async getStudents(params: {
    page?: number;
    per_page?: number;
    search?: string;
    section_id?: number;
    level_id?: number;
    academic_year_id?: number;
    archived?: boolean;
    status?: string;
  } = {}): Promise<PaginatedResponse<AdminStudent>> {
    const pwaDb = await loadPwaDb();
    const sections = await pwaDb.getSections();
    const students = await pwaDb.getStudents({
      section_id: params.section_id,
      search: params.search,
      includeArchived: params.archived || params.status === 'archived',
    });

    const mapped: AdminStudent[] = students.map((st) => {
      const sec = sections.find((s) => s.id === st.section_id);
      return {
        id: st.id,
        student_code: st.student_code || `PRV-2026-${String(st.id).padStart(3, '0')}`,
        first_name: st.name,
        last_name: '',
        gender: 'غير محدد',
        dob: null,
        guardian_phone: st.parent_phone || null,
        guardian_first_name: st.parent_name || 'ولي أمر',
        guardian_last_name: null,
        guardian_email: null,
        status: st.is_archived ? 'archived' : 'active',
        enrollment_date: '2026-09-15',
        enrollments: sec
          ? [
              {
                id: st.id,
                status: st.is_archived ? 'archived' : 'active',
                section: { id: sec.id, name: sec.name, code: `L-${sec.name}` },
                level: { id: sec.id, name: sec.level },
                academic_year: { id: 3, name: st.academic_year },
              },
            ]
          : [],
      };
    });

    const page = params.page ?? 1;
    const perPage = params.per_page ?? 20;
    const total = mapped.length;
    const start = (page - 1) * perPage;
    const paginatedData = mapped.slice(start, start + perPage);

    return {
      data: paginatedData,
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      per_page: perPage,
      total,
    };
  },

  async addStudent(payload: FormData | Record<string, any>): Promise<any> {
    let name = '';
    let student_code = '';
    let parent_name = '';
    let parent_phone = '';
    let section_id = 1;

    if (payload instanceof FormData) {
      name = (payload.get('first_name') as string) || (payload.get('name') as string) || '';
      const lastName = (payload.get('last_name') as string) || '';
      if (lastName) name = `${name} ${lastName}`.trim();
      student_code = (payload.get('student_code') as string) || '';
      parent_name = (payload.get('guardian_first_name') as string) || (payload.get('parent_name') as string) || '';
      parent_phone = (payload.get('guardian_phone') as string) || (payload.get('parent_phone') as string) || '';
      section_id = Number(payload.get('section_id') || 1);
    } else {
      name = payload.name || `${payload.first_name || ''} ${payload.last_name || ''}`.trim();
      student_code = payload.student_code || '';
      parent_name = payload.parent_name || payload.guardian_first_name || '';
      parent_phone = payload.parent_phone || payload.guardian_phone || '';
      section_id = Number(payload.section_id || 1);
    }

    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    const created = await pwaDb.addStudent({
      name,
      student_code,
      parent_name,
      parent_phone,
      section_id,
    });
    return { success: true, message: 'تمت إضافة التلميذ بنجاح في المنظومة', data: created };
  },

  async transferStudent(payload: {
    academic_year_id: number;
    source_section_id: number;
    destination_section_id: number;
    student_ids: number[];
  }): Promise<{ transferred: number; message: string }> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    for (const id of payload.student_ids) {
      await pwaDb.transferStudent(id, payload.destination_section_id, 'الإدارة');
    }
    return {
      transferred: payload.student_ids.length,
      message: 'تم نقل التلميذ بنجاح في المنظومة وتسجيل حركة النقل.',
    };
  },

  async cancelEnrollment(studentId: number, _reason?: string): Promise<any> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.archiveStudent(studentId);
    return { message: 'تمت أرشفة وإلغاء ترسيم التلميذ بنجاح.' };
  },

  async deleteStudent(studentId: number): Promise<any> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteStudent(studentId);
    return { message: 'تم حذف التلميذ بنجاح من المنظومة.' };
  },

  async archiveStudent(studentId: number): Promise<any> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.archiveStudent(studentId);
    return { message: 'تمت أرشفة التلميذ بنجاح.' };
  },

  async restoreStudent(studentId: number): Promise<any> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.restoreStudent(studentId);
    return { message: 'تمت استعادة التلميذ بنجاح.' };
  },

  async getAcademicYears(): Promise<any[]> {
    return [{ id: 3, name: '2026-2027', is_active: true }];
  },

  async getStudent(id: number): Promise<AdminStudentDetail> {
    const pwaDb = await loadPwaDb();
    const s = await pwaDb.getStudentById(id);
    const sections = await pwaDb.getSections();
    const sec = s ? sections.find((x) => x.id === s.section_id) : undefined;

    return {
      id,
      student_code: s?.student_code || `PRV-2026-${String(id).padStart(3, '0')}`,
      first_name: s?.name || 'تلميذ',
      last_name: '',
      gender: 'غير محدد',
      dob: null,
      guardian_phone: s?.parent_phone || null,
      guardian_first_name: s?.parent_name || 'ولي أمر',
      guardian_last_name: null,
      guardian_email: null,
      status: s?.is_archived ? 'archived' : 'active',
      enrollment_date: '2026-09-15',
      enrollments: sec
        ? [
            {
              id,
              status: s?.is_archived ? 'archived' : 'active',
              section: { id: sec.id, name: sec.name, code: `L-${sec.name}` },
              level: { id: sec.id, name: sec.level },
              academic_year: { id: 3, name: s?.academic_year || '2026-2027' },
            },
          ]
        : [],
      attendance: [],
      results: [],
      fees: [],
      clubs: [],
    };
  },

  async getStudentAttendance(_studentId: number, _from?: string, _to?: string) {
    return [];
  },

  async getStudentGrades(_studentId: number) {
    return [];
  },

  async getStudentLedger(_studentId: number) {
    return [];
  },

  // ── المعلمون ─────────────────────────────────────────────────────────────
  async getTeachers(search = ''): Promise<AdminTeacher[]> {
    const q = search.trim().toLowerCase();

    // الخادم هو المصدر الوحيد — لا fallback محلي. الفشل ينبثق للواجهة
    // (ErrorState + إعادة محاولة) والقائمة الفارغة تُعرض كما هي (EmptyState).
    const res = await apiClient.get<any[]>('/teacher-sections/teachers');
    const list = Array.isArray(res.data) ? res.data : [];
    void q;
    const filtered = list.filter(
      (t: any) =>
        !q ||
        (t.name && t.name.toLowerCase().includes(q)) ||
        (t.phone && t.phone.includes(q)) ||
        (t.staff_type && t.staff_type.toLowerCase().includes(q))
    );

    return filtered.map((t: any) => {
      const [firstName, ...rest] = (t.name || '').split(' ');
      const rawSections = Array.isArray(t.sections)
        ? t.sections
        : Array.isArray(t.assigned_sections)
        ? t.assigned_sections
        : [];
      const sections = rawSections.map((as: any) => {
        const sectionName = as.section_name || as.section?.name || as.name || '';
        return {
          section_id: as.section_id || as.section?.id || as.id,
          section_name: sectionName,
          section_code: `L-${sectionName}`,
          level_name: as.level_name || as.section?.level?.name || '',
          subject: as.subject || t.subject || 'مادة تعليمية',
        };
      });

      return {
        id: t.id,
        first_name: firstName || t.name,
        last_name: rest.join(' '),
        phone: t.phone || null,
        email: t.email || null,
        job_title: t.subject || (t.staff_type === 'monthly_teacher' ? 'معلّم شهري' : 'معلّم بالساعات'),
        staff_type: t.staff_type || 'monthly_teacher',
        salary_type: 'شهري',
        is_active: true,
        hire_date: '2026-09-01',
        sections,
      };
    });
  },

  async getTeacher(employeeId: number): Promise<AdminTeacherDetail> {
    // الخادم هو المصدر الوحيد — لا fallback محلي. الفشل ينبثق للواجهة.
    const res = await apiClient.get<any>(`/teacher-sections/teachers/${employeeId}`);

    if (!res.data || !res.data.teacher) {
      throw new Error('تعذر تحميل تفاصيل المعلم من المنظومة.');
    }

    const t = res.data.teacher;
    const rawSections = res.data.sections || [];
    const [firstName, ...rest] = (t.name || '').split(' ');
    return {
      id: t.id,
      first_name: firstName || t.name,
      last_name: rest.join(' '),
      phone: t.phone || null,
      email: t.email || null,
      job_title: 'معلّم',
      staff_type: 'monthly_teacher',
      salary_type: 'شهري',
      is_active: true,
      hire_date: '2026-09-01',
      total_students: rawSections.reduce((acc: number, s: any) => acc + (s.section?.student_count || 0), 0),
      attendance_last30: {},
      sections: rawSections.map((s: any) => ({
        section_id: s.section?.id || s.id,
        section_name: s.section?.name || '',
        section_code: `L-${s.section?.name || ''}`,
        level_name: s.section?.level?.name || '',
        subject: s.subject || (Array.isArray(s.subjects) ? s.subjects.join('، ') : ''),
      })),
    };
  },

  /** الإنشاء والتعديل غير متاحين حالياً: لا endpoint خادمي، ولا كتابة محلية مزيفة. */
  async addTeacher(_payload: { name: string; phone: string; subject: string; section_id: number }): Promise<any> {
    void _payload;
    throw new Error('حفظ المعلم غير متاح حالياً.');
  },

  async updateTeacher(id: number, _payload: Partial<{ name: string; phone: string; subject: string; section_id: number }>): Promise<any> {
    void id;
    void _payload;
    throw new Error('حفظ المعلم غير متاح حالياً.');
  },

  async deleteTeacher(id: number): Promise<{ message: string }> {
    // حذف حقيقي عبر الخادم — لا رسالة نجاح إلا بعد نجاح الخادم.
    const res = await apiClient.delete(`/teacher-sections/teachers/${id}`);
    return res.data || { message: 'تم حذف المعلم بنجاح.' };
  },

  // ── الموارد والتمارين والنقل ──────────────────────────────────────────────
  async getResources(sectionId?: number): Promise<PwaResource[]> {
    const pwaDb = await loadPwaDb();
    return pwaDb.getResources(sectionId);
  },

  async addResource(payload: Omit<PwaResource, 'id' | 'created_at'>): Promise<PwaResource> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    return pwaDb.addResource(payload);
  },

  async deleteResource(id: number): Promise<{ message: string }> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteResource(id);
    return { message: 'تم حذف المورد التعليمي بنجاح.' };
  },

  async getExercises(sectionId?: number, teacherId?: number): Promise<PwaExercise[]> {
    const pwaDb = await loadPwaDb();
    return pwaDb.getExercises(sectionId, teacherId);
  },

  async addExercise(payload: Omit<PwaExercise, 'id' | 'status' | 'created_at'>): Promise<PwaExercise> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    return pwaDb.addExercise(payload);
  },

  async updateExerciseStatus(id: number, status: 'approved' | 'rejected' | 'pending'): Promise<void> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    return pwaDb.updateExerciseStatus(id, status);
  },

  async deleteExercise(id: number): Promise<{ message: string }> {
    if (!isBrowserOnline()) throw new OfflineActionBlockedError();
    const pwaDb = await loadPwaDb();
    await pwaDb.deleteExercise(id);
    return { message: 'تم حذف التمرين بنجاح.' };
  },

  async getTransfers(): Promise<PwaTransfer[]> {
    const pwaDb = await loadPwaDb();
    return pwaDb.getTransfers();
  },

  // ── الحضور (Admin) ───────────────────────────────────────────────────────
  async getAttendance(params: {
    section_id?: number;
    date?: string;
    status?: string;
    page?: number;
    per_page?: number;
  } = {}) {
    const res = await apiClient.get(`${BASE}/attendance`, { params });
    return res.data;
  },

  // ── الدرجات والأعداد (Admin) ──────────────────────────────────────────────
  async getGrades(params: {
    section_id?: number;
    subject?: string;
    term?: string;
    status?: string;
    include_deleted?: boolean;
    page?: number;
    per_page?: number;
  } = {}) {
    const res = await apiClient.get(`${BASE}/grades`, {
      params: {
        ...params,
        include_deleted: params.include_deleted ? 1 : undefined,
      },
    });
    return res.data;
  },

  async getGradeDetail(id: number, includeDeleted = false) {
    const res = await apiClient.get(`${BASE}/grades/${id}`, {
      params: includeDeleted ? { include_deleted: 1 } : {},
    });
    return res.data;
  },

  async getGradeAudits(id: number) {
    const res = await apiClient.get(`${BASE}/grades/${id}/audits`);
    return res.data;
  },

  async getGradeAuditLogs(params: {
    result_id?: number;
    section_id?: number;
    event_type?: string;
    page?: number;
    per_page?: number;
  } = {}) {
    const res = await apiClient.get(`${BASE}/grades/audit-logs`, { params });
    return res.data;
  },

  async publishGrade(id: number) {
    const res = await apiClient.post(`${BASE}/grades/${id}/publish`);
    return res.data;
  },

  async returnGrade(id: number, reason: string) {
    const res = await apiClient.post(`${BASE}/grades/${id}/return`, { reason });
    return res.data;
  },

  async updateGrade(id: number, payload: { score: number; reason: string; expected_lock_version?: number }) {
    const res = await apiClient.put(`${BASE}/grades/${id}`, payload);
    return res.data;
  },

  async cancelGrade(id: number, reason: string) {
    const res = await apiClient.post(`${BASE}/grades/${id}/cancel`, { reason });
    return res.data;
  },

  async softDeleteGrade(id: number, reason: string) {
    const res = await apiClient.delete(`${BASE}/grades/${id}`, { data: { reason } });
    return res.data;
  },

  // ── الكشف المالي (Admin) ─────────────────────────────────────────────────
  async getLedgers(params: {
    section_id?: number;
    status?: string;
    page?: number;
    per_page?: number;
  } = {}) {
    const res = await apiClient.get(`${BASE}/ledgers`, { params });
    return res.data;
  },

  // ── النوادي ──────────────────────────────────────────────────────────────
  async getClubs(): Promise<AdminClub[]> {
    const res = await apiClient.get<ApiResponse<AdminClub[]>>(`${BASE}/clubs`);
    return res.data.data;
  },

  async getClub(id: number) {
    const res = await apiClient.get(`${BASE}/clubs/${id}`);
    return res.data;
  },

  async getClubSubscriptions(params: { club_id?: number; page?: number } = {}) {
    const res = await apiClient.get(`${BASE}/club-subscriptions`, { params });
    return res.data;
  },

  // ── الجدول الزمني ────────────────────────────────────────────────────────
  async getTimetable() {
    const res = await apiClient.get(`${BASE}/timetable`);
    return res.data;
  },

  // ── الإشعارات (قراءة) ────────────────────────────────────────────────────
  async getNotifications(params: { scope?: 'school' | 'section'; limit?: number } = {}) {
    const res = await apiClient.get(`${BASE}/notifications`, { params });
    return res.data;
  },

  // ── إرسال إشعار عام ─────────────────────────────────────────────────────
  async sendNotification(payload: { title: string; body: string }): Promise<{ message: string }> {
    const res = await apiClient.post<{ message: string }>(`${BASE}/notifications/send`, payload);
    return res.data;
  },

  // ── Legacy: قائمة المستخدمين (AdminUsersPage) ────────────────────────────
  async getUsers(): Promise<{ data: AdminUserItem[] } | AdminUserItem[]> {
    const res = await apiClient.get<{ data: AdminUserItem[] } | AdminUserItem[]>('/users');
    return res.data;
  },

  // ═══════════════════════════════════════════════════════════════════════
  //  المالية قراءة-فقط (Zero Write): تلاميذ / أقساط / متخلد
  //  ملاحظة: مسارات /collection و /reports و /students تُرجع JSON خاماً
  //  (بدون غلاف {success,data})، عكس مسارات /mobile/admin.
  //  كل الدوال هنا GET فقط — لا POST/PUT/DELETE إطلاقاً.
  // ═══════════════════════════════════════════════════════════════════════

  /** المتخلد المحاسبي للتلميذ: GET /students/{id}/balance → {student_id, balance} */
  async getStudentBalance(studentId: number): Promise<number> {
    const res = await apiClient.get<{ student_id: number; balance: number }>(
      `/students/${studentId}/balance`,
    );
    return Number(res.data?.balance ?? 0);
  },

  /** أقساط التلميذ مفصّلة: GET /students/{id}/fees */
  async getStudentFees(studentId: number, enrollment_id?: number): Promise<StudentFeesByEnrollment[]> {
    const res = await apiClient.get<StudentFeesByEnrollment[] | { data: StudentFeesByEnrollment[] }>(
      `/students/${studentId}/fees`,
      { params: enrollment_id ? { enrollment_id } : {} },
    );
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
  },

  /** وصولات التلميذ (قراءة): GET /students/{id}/payments */
  async getStudentPayments(studentId: number) {
    const res = await apiClient.get(`/students/${studentId}/payments`);
    return res.data;
  },

  /** دفتر أشهر التسجيل: GET /enrollments/{id}/ledger */
  async getEnrollmentLedger(enrollmentId: number): Promise<EnrollmentLedger> {
    const res = await apiClient.get<EnrollmentLedger>(`/enrollments/${enrollmentId}/ledger`);
    return res.data;
  },

  /** السنوات الدراسية للاستخلاص: GET /collection/years (مصفوفة خام) */
  async getCollectionYears(): Promise<CollectionYear[]> {
    const res = await apiClient.get<CollectionYear[] | { data: CollectionYear[] }>('/collection/years');
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
  },

  /** أقسام سنة دراسية: GET /collection/years/{year}/sections (مصفوفة خام) */
  async getCollectionYearSections(yearId: number): Promise<CollectionSection[]> {
    const res = await apiClient.get<CollectionSection[] | { data: CollectionSection[] }>(
      `/collection/years/${yearId}/sections`,
    );
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
  },

  /** تلاميذ قسم للاستخلاص: GET /collection/sections/{section}/students (مصفوفة خام) */
  async getCollectionSectionStudents(sectionId: number, year_id?: number): Promise<CollectionStudent[]> {
    const res = await apiClient.get<CollectionStudent[] | { data: CollectionStudent[] }>(
      `/collection/sections/${sectionId}/students`,
      { params: year_id ? { year_id } : {} },
    );
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
  },

  /** أنواع الرسوم: GET /fee-types (مصفوفة خام) */
  async getFeeTypes(): Promise<FeeTypeItem[]> {
    const res = await apiClient.get<FeeTypeItem[] | { data: FeeTypeItem[] }>('/fee-types');
    return Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
  },

  /**
   * خيارات تقرير المتخلفين:
   * GET /reports/unpaid-monthly/options → {years, selected_year_id, months:[{value,label}], sections}
   */
  async getUnpaidOptions(academic_year_id?: number): Promise<UnpaidOptions> {
    const res = await apiClient.get<UnpaidOptions>('/reports/unpaid-monthly/options', {
      params: academic_year_id ? { academic_year_id } : {},
    });
    return res.data;
  },

  /**
   * تقرير المتخلفين — البارامترات الثلاثة إجبارية في الباكند:
   * GET /reports/unpaid-monthly?academic_year_id=&month=YYYY-MM&section_id=
   * → {rows:[{student_name, net_due, ...}], summary:{...}, section, month, ...}
   */
  async getUnpaidReport(params: {
    academic_year_id: number;
    month: string;
    section_id: number;
  }): Promise<UnpaidReport> {
    const res = await apiClient.get<UnpaidReport>('/reports/unpaid-monthly', { params });
    return res.data;
  },

  /** خيارات كشف القسم: GET /reports/classroom-roster/options */
  async getClassroomRosterOptions(): Promise<ClassroomRosterOptions> {
    const res = await apiClient.get<ClassroomRosterOptions>('/reports/classroom-roster/options');
    return res.data;
  },

  /** كشف القسم (كل التلاميذ + المتخلد): GET /reports/classroom-roster/{section} */
  async getClassroomRoster(
    sectionId: number,
    params: { academic_year_id?: number; month_from?: string; month_to?: string } = {},
  ): Promise<ClassroomRoster> {
    const res = await apiClient.get<ClassroomRoster>(`/reports/classroom-roster/${sectionId}`, {
      params,
    });
    return res.data;
  },

  /** تفصيل مداخيل تلميذ واحد: GET /reports/revenue/students/{student} */
  async getRevenueStudent(studentId: number) {
    const res = await apiClient.get(`/reports/revenue/students/${studentId}`);
    return res.data;
  },

  /** متخلد النوادي: GET /reports/club-arrears */
  async getClubArrears(params: Record<string, string | number> = {}) {
    const res = await apiClient.get('/reports/club-arrears', { params });
    return res.data;
  },

  // ── الجداول الدراسية وإسناد المعلمين ─────────────────────────────
  /** الجدول الأسبوعي الشامل لكافة الأقسام والحصص: GET /timetables/master-weekly */
  async getMasterWeekly(): Promise<MasterWeeklyResponse> {
    const res = await apiClient.get<MasterWeeklyResponse>('/timetables/master-weekly');
    return res.data;
  },

  /** جدول اليوم المجمع للأقسام والحصص: GET /timetables/today?day_of_week=X */
  async getTodaySchedule(dayOfWeek?: number): Promise<TodayScheduleResponse> {
    const params = dayOfWeek ? { day_of_week: dayOfWeek } : {};
    const res = await apiClient.get<TodayScheduleResponse>('/timetables/today', { params });
    return res.data;
  },

  /** إضافة حصة جديدة في جدول قسم: POST /timetables */
  async createTimetableSlot(payload: TimetableSlotPayload): Promise<any> {
    const res = await apiClient.post('/timetables', payload);
    return res.data;
  },

  /** تعديل حصة: PUT /timetables/{id} */
  async updateTimetableSlot(id: number, payload: Partial<TimetableSlotPayload>): Promise<any> {
    const res = await apiClient.put(`/timetables/${id}`, payload);
    return res.data;
  },

  /** حذف حصة من الجدول: DELETE /timetables/{id} */
  async deleteTimetableSlot(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await apiClient.delete<{ success: boolean; message?: string }>(`/timetables/${id}`);
    return res.data;
  },

  // ── صندوق المراسلات الإدارية ─────────────────────────────────────────────

  /**
   * GET /api/mobile/admin/messages
   * رسائل أولياء الأمور الواردة إلى صندوق الإدارة.
   */
  async getAdminMessages(): Promise<AdminMessage[]> {
    const res = await apiClient.get<{ messages: AdminMessage[] }>(`${BASE}/messages`);
    return res.data?.messages ?? [];
  },

  /**
   * POST /api/mobile/admin/messages/{id}/read
   * تعليم رسالة كمقروءة. الخادم يعيد الطابع الزمني المعتمد.
   */
  async markMessageRead(id: number): Promise<AdminMarkReadResult> {
    const res = await apiClient.post<AdminMarkReadResult>(`${BASE}/messages/${id}/read`);
    return res.data;
  },

  /**
   * POST /api/mobile/admin/messages/{id}/reply
   * إرسال رد من الإدارة إلى وليّ الأمر. التوجيه يحدده الخادم من الرسالة الأصلية.
   */
  async replyToMessage(
    id: number,
    payload: { body: string; subject?: string; idempotency_key?: string },
  ): Promise<AdminReplyResult> {
    const headers: Record<string, string> = {};
    if (payload.idempotency_key) {
      headers['Idempotency-Key'] = payload.idempotency_key;
    }
    const res = await apiClient.post<AdminReplyResult>(
      `${BASE}/messages/${id}/reply`,
      payload,
      { headers },
    );
    return res.data;
  },

  /**
   * DELETE /api/mobile/admin/messages/{id}
   * حذف/أرشفة رسالة من صندوق وارد الإدارة العام.
   */
  async deleteMessage(id: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`${BASE}/messages/${id}`);
    return res.data;
  },

  /** قائمة المعلمين المتاحين للإسناد: GET /teacher-sections/teachers */
  async getTeacherSectionsTeachers(): Promise<Array<{ id: number; name: string; phone?: string; email?: string }>> {
    const res = await apiClient.get<Array<{ id: number; name: string; phone?: string; email?: string }>>('/teacher-sections/teachers');
    return res.data;
  },

  /** قائمة الأقسام مع معلومات المعلمين: GET /teacher-sections/sections */
  async getTeacherSectionsList(): Promise<any[]> {
    const res = await apiClient.get<any[]>('/teacher-sections/sections');
    return res.data;
  },

  /** إسناد معلم لقسم ومواد (العلوم = رياضيات + إيقاظ): POST /teacher-sections/assign */
  async assignTeacher(payload: TeacherAssignmentPayload): Promise<any> {
    const res = await apiClient.post('/teacher-sections/assign', payload);
    return res.data;
  },

  /** إلغاء إسناد معلم من مادة أو قسم: DELETE /teacher-sections/remove */
  async unassignTeacher(payload: TeacherUnassignmentPayload): Promise<any> {
    const res = await apiClient.delete('/teacher-sections/remove', { data: payload });
    return res.data;
  },

  // ── فريق الإدارة (للمدير الرئيسي فقط) ─────────────────────────────────────

  async getTeamMembers(): Promise<MobileAdminTeamResponse> {
    const res = await apiClient.get<MobileAdminTeamResponse>(`${BASE}/team`);
    return res.data;
  },

  async createTeamMember(payload: CreateTeamMemberPayload): Promise<{
    success: boolean;
    message: string;
    member: MobileAdminMember;
    temporary_password: string;
  }> {
    const res = await apiClient.post(`${BASE}/team`, payload);
    return res.data;
  },

  async updateTeamMember(
    id: number,
    payload: Partial<CreateTeamMemberPayload>,
  ): Promise<{
    success: boolean;
    message: string;
    member: MobileAdminMember;
  }> {
    const res = await apiClient.put(`${BASE}/team/${id}`, payload);
    return res.data;
  },

  async toggleTeamMemberStatus(id: number): Promise<{
    success: boolean;
    message: string;
    member: MobileAdminMember;
  }> {
    const res = await apiClient.post(`${BASE}/team/${id}/toggle-status`);
    return res.data;
  },

  async resetTeamMemberPassword(id: number): Promise<{
    success: boolean;
    message: string;
    member: MobileAdminMember;
    temporary_password: string;
  }> {
    const res = await apiClient.post(`${BASE}/team/${id}/reset-password`);
    return res.data;
  },

  async deleteTeamMember(id: number): Promise<{
    success: boolean;
    message: string;
  }> {
    const res = await apiClient.delete(`${BASE}/team/${id}`, {
      data: { confirmed: true },
    });
    return res.data;
  },

  async changeAdminPassword(payload: {
    current_password: string;
    new_password: string;
    new_password_confirmation: string;
  }): Promise<{
    success: boolean;
    message: string;
    must_change_password: boolean;
  }> {
    const res = await apiClient.post(`${BASE}/change-password`, payload);
    return res.data;
  },

  // ── سجل النشاط (للقراءة فقط — المرحلة 3) ─────────────────────────────────
  async getActivityLogs(params: {
    page?: number;
    per_page?: number;
    search?: string;
    actor_name?: string;
    action_key?: string;
    date_from?: string;
    date_to?: string;
  } = {}): Promise<MobileAdminActivityLogResponse> {
    const res = await apiClient.get<MobileAdminActivityLogResponse>(`${BASE}/activity-logs`, { params });
    return res.data;
  },
};

// ─── Timetable & Master Weekly Types ─────────────────────────────────────
export interface MasterWeeklySlot {
  id: number;
  start_time: string;
  end_time: string;
  subject: string;
  teacher_name: string | null;
  room: string | null;
  employee_id?: number | null;
}

export interface MasterWeeklySection {
  id: number;
  name: string;
  code: string | null;
  level_name: string;
  days: Record<string, MasterWeeklySlot[]>;
}

export interface MasterWeeklyResponse {
  academic_year: string;
  academic_year_id: number;
  sections: MasterWeeklySection[];
}

export interface TodaySlot {
  id: number;
  start_time: string;
  end_time: string;
  subject: string;
  room?: string | null;
  employee_id?: number | null;
  teacher_name?: string | null;
}

export interface TodaySection {
  id: number;
  name: string;
  code: string | null;
  level_id: number;
  level_name: string;
  full_name: string;
  first_start_time: string;
  slots: TodaySlot[];
}

export interface TodayScheduleResponse {
  success: boolean;
  academic_year: string | null;
  academic_year_id: number | null;
  today_iso: number;
  day_of_week: number;
  day_name: string;
  total_sections: number;
  total_slots: number;
  sections: TodaySection[];
}

export interface TimetableSlotPayload {
  section_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject: string;
  employee_id?: number | null;
  room?: string | null;
  academic_year_id?: number;
}

export interface TeacherAssignmentPayload {
  employee_id: number;
  section_id: number;
  subject?: string | null;
  subjects?: string[];
}

export interface TeacherUnassignmentPayload {
  employee_id: number;
  section_id: number;
  subject?: string | null;
  subjects?: string[];
}

// ─── Finance types (قراءة-فقط، مطابقة لشكل الباكند الحقيقي) ────────────────

export interface StudentFeesByEnrollment {
  enrollment_id: number;
  academic_year: { id: number; name: string } | null;
  level: { id: number; name: string } | null;
  status: string;
  fees: Array<{
    id: number;
    description: string;
    amount_due: string | number;
    due_date: string | null;
    status: string;
    allocated: number;
    direct_paid: number;
    waived: number;
    remaining: number;
    frequency: string | null;
    category: string | null;
  }>;
}

export interface EnrollmentLedger {
  enrollment_id: number;
  paid_months: string[];
  ledger: Array<Record<string, unknown>>;
  year_months?: string[];
}

export interface CollectionYear {
  id: number;
  name: string;
  is_active: boolean;
  start_date: string;
  end_date: string;
}

export interface CollectionSection {
  id: number;
  level_id: number | null;
  name: string;
  level?: { id: number; name: string; code?: string } | null;
  students_count?: number;
}

export interface CollectionStudent {
  enrollment_id: number;
  student: { id: number; first_name: string; last_name: string; student_code: string };
  guardian: unknown;
}

export interface FeeTypeItem {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface UnpaidOptions {
  years: Array<{ id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  selected_year_id: number | null;
  months: Array<{ value: string; label: string }>;
  sections: Array<{
    id: number;
    name: string;
    level?: string | null;
    label: string;
    students_count: number;
  }>;
}

export interface UnpaidRow {
  enrollment_id: number;
  student_id: number;
  student_code: string | null;
  student_name: string;
  guardian_name: string;
  phone: string | null;
  father_name: string | null;
  father_phone: string | null;
  mother_name: string | null;
  mother_phone: string | null;
  enrollment_date: string | null;
  gross_amount: number;
  discount_amount: number;
  net_due: number;
  remaining_amount: number;
  discount_type: string | null;
  discount_reason: string | null;
  is_waived: boolean;
  status: 'unpaid' | 'discounted' | 'waived' | string;
  status_label: string;
}

export interface UnpaidReport {
  school_name?: string;
  title?: string;
  academic_year: { id: number; name: string };
  month: { value: string; label: string };
  section: { id: number; name: string; level?: string | null; label: string };
  generated_at?: string;
  report_date?: string;
  report_time?: string;
  rows: UnpaidRow[];
  summary: {
    unpaid_students_count: number;
    waived_students_count: number;
    total_students_count: number;
  };
}

export interface ClassroomRosterOptions {
  sections: Array<{ id: number; name: string; level?: string | null; level_id: number; label: string }>;
  years: Array<{ id: number; name: string; start_date: string; end_date: string; is_active: boolean }>;
  active_year_id: number | null;
  months: Array<{ key: string; label: string; year: number }>;
}

export interface ClassroomRoster {
  filters: Record<string, unknown>;
  section: { id: number; name: string; level?: string | null; label: string };
  academic_year: { id: number; name: string } | null;
  months: Array<{ key: string; label: string; year: number; elapsed: boolean; current: boolean }>;
  reference_monthly_fee: number;
  rows: Array<{
    student_id: number;
    student_code: string | null;
    name: string;
    phone: string | null;
    enrolled: boolean;
    months_arrears: number;
    outstanding: number;
    total: number;
    late_count: number;
    [key: string]: unknown;
  }>;
  summary: {
    students_count: number;
    enrolled_count: number;
    payers_count: number;
    debtors_count: number;
    total: number;
    months_arrears: number;
    outstanding_total: number;
  };
  report_date?: string;
  report_time?: string;
}

export default adminService;
