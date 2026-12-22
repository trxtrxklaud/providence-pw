import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  getActiveEnrollment,
  normalizeStudentEnrollment,
  getSectionName,
  getLevelName,
  getAcademicYearString,
} from '@/utils/enrollment';
import {
  OfflineActionBlockedError,
  isBrowserOnline,
} from '@/lib/networkState';
import { clearUserOfflineData } from '@/lib/offlineStorage';
import {
  clearMemoryCache,
  executeDedupedGet,
  invalidateCacheForMutation,
} from '@/lib/requestCache';

export interface CachedRequestConfig extends AxiosRequestConfig {
  forceRefresh?: boolean;
  cacheTtlMs?: number;
}

const migrateLegacyAuthKeys = () => {
  try {
    const legacyToken = localStorage.getItem('auth_token');
    const newToken = localStorage.getItem('providence_auth_token');
    if (!newToken && legacyToken) localStorage.setItem('providence_auth_token', legacyToken);

    const legacyUser = localStorage.getItem('auth_user');
    const newUser = localStorage.getItem('providence_auth_user');
    if (!newUser && legacyUser) localStorage.setItem('providence_auth_user', legacyUser);

    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  } catch {
    // ignore storage failures
  }
};
migrateLegacyAuthKeys();


export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://laprovidencemfondationmnrh.cloud/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

// Alias for backwards compatibility with services
export const apiClient = api;

// Request Interceptor: Block unsafe offline writes + Attach Bearer Token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const method = (config.method || 'get').toLowerCase();
    const url = String(config.url || '');
    const isMutating = method !== 'get' && method !== 'head' && method !== 'options';
    if (isMutating && !isBrowserOnline() && !url.includes('/logout')) {
      return Promise.reject(new OfflineActionBlockedError());
    }

    const token = localStorage.getItem('providence_auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Deduped, memory-cached & offline-snapshot-backed GET wrapper (never alters HTTP headers)
const rawApiGet = api.get.bind(api);
api.get = ((url: string, config?: CachedRequestConfig) => {
  const { forceRefresh, cacheTtlMs, ...axiosConfig } = config || {};
  return executeDedupedGet(rawApiGet, url, axiosConfig, {
    forceRefresh,
    ttlMs: cacheTtlMs,
  });
}) as typeof api.get;

// Response Interceptor: Handle Cache Invalidation & Global Errors (401, 403, Network)
api.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (method !== 'get' && method !== 'head' && method !== 'options') {
      invalidateCacheForMutation(String(response.config?.url || ''));
    }
    return response;
  },
  (error: AxiosError<{ message?: string; code?: string; errors?: Record<string, string[]>; account_suspended?: boolean; password_change_required?: boolean; activation_required?: boolean }>) => {
    const status = error.response?.status;
    const data = error.response?.data;

    if ((status === 401 || (status === 403 && data?.account_suspended)) && !window.location.pathname.includes('/login')) {
      clearMemoryCache();
      void clearUserOfflineData({ clearDrafts: false, allUsers: false });
      localStorage.removeItem('providence_auth_token');
      localStorage.removeItem('providence_auth_user');
      localStorage.removeItem('providence_auth_profile');
      localStorage.removeItem('providence_active_role');
      window.dispatchEvent(new CustomEvent('providence:unauthorized'));
    } else if (status === 403 && (data?.activation_required || data?.code === 'ACTIVATION_REQUIRED')) {
      clearMemoryCache();
      window.dispatchEvent(
        new CustomEvent('providence:activation-required', {
          detail: { message: data?.message, code: data?.code },
        }),
      );
    } else if (status === 403 && data?.password_change_required) {
      window.dispatchEvent(new CustomEvent('providence:password-change-required'));
    } else if (status === 403) {
      window.dispatchEvent(
        new CustomEvent('providence:permission-denied', {
          detail: { message: data?.message, url: error.config?.url },
        }),
      );
    }
    return Promise.reject(error);
  }
);

// ======================
// Auth APIs
// ======================
export const authAPI = {
  requestOTP: (phone: string) =>
    api.get('/auth/request-otp', { params: { phone } }),

  loginByPhone: (phone: string, otp?: string) =>
    api.post('/auth/login-by-phone', { phone, otp_code: otp }),

  getMe: () => api.get('/auth/me'),
};

// ======================
// Parent APIs
// ======================
export const childrenAPI = {
  // قائمة الأبناء مع مطابقة التسجيل النشط
  getChildren: async () => {
    const res = await api.get('/mobile/parent/children');
    const raw = Array.isArray(res.data) ? res.data : res.data?.data || [];
    const data = raw.map((c: any) => normalizeStudentEnrollment(c));
    return { data };
  },

  // تفاصيل الابن
  // تفاصيل الابن الشاملة من السيرفر
  getChildDetails: async (id: number) => {
    // جلب كل البيانات المتعلقة بالابن بالتوازي
    const [profileRes, attRes, gradesRes, timetableRes, examsRes, clubsRes, ledgerRes, receiptsRes, childrenRes] =
      await Promise.allSettled([
        api.get(`/mobile/parent/children/${id}`),
        api.get(`/mobile/parent/children/${id}/attendance`),
        api.get(`/mobile/parent/children/${id}/grades`),
        api.get(`/mobile/parent/children/${id}/timetable`),
        api.get(`/mobile/parent/children/${id}/exams`),
        api.get(`/mobile/parent/children/${id}/clubs`),
        api.get(`/mobile/parent/children/${id}/ledger`),
        api.get(`/mobile/parent/children/${id}/receipts`),
        api.get('/mobile/parent/children'),
      ]);

    const profile = profileRes.status === 'fulfilled' ? profileRes.value.data : {};
    const attData = attRes.status === 'fulfilled' ? attRes.value.data : {};
    const gradesData = gradesRes.status === 'fulfilled' ? gradesRes.value.data : {};
    const timetableData = timetableRes.status === 'fulfilled' ? timetableRes.value.data : {};
    const examsData = examsRes.status === 'fulfilled' && Array.isArray(examsRes.value.data) ? examsRes.value.data : [];
    const clubsData = clubsRes.status === 'fulfilled' && Array.isArray(clubsRes.value.data) ? clubsRes.value.data : [];
    const rawLedger = ledgerRes.status === 'fulfilled' ? (ledgerRes.value.data?.ledger || []) : [];
    const receiptsData = receiptsRes.status === 'fulfilled' && Array.isArray(receiptsRes.value.data) ? receiptsRes.value.data : [];

    const realPaidTotal = receiptsData
      .filter((r: any) => !r.cancelled_at)
      .reduce((sum: number, r: any) => sum + Number(r.amount || 0), 0);

    // تحويل جدول الحصص إلى نسق الجدول الأسبوعي TimetableGrid
    const dayMap: Record<string, number> = {
      'الأحد': 0,
      'الإثنين': 1,
      'الاثنين': 1,
      'الثلاثاء': 2,
      'الأربعاء': 3,
      'الخميس': 4,
      'الجمعة': 5,
      'السبت': 6,
    };

    let lessonId = 1;
    const lessons: any[] = [];
    if (Array.isArray(timetableData.schedule)) {
      timetableData.schedule.forEach((d: any) => {
        const dayNum = dayMap[d.day] ?? 1;
        (d.sessions || []).forEach((s: any, idx: number) => {
          const parts = (s.time || '').split('-');
          lessons.push({
            id: lessonId++,
            subject: s.subject || '',
            teacher: '',
            room: s.room || '',
            day: dayNum,
            period: idx + 1,
            startTime: parts[0]?.trim() || '',
            endTime: parts[1]?.trim() || '',
          });
        });
      });
    }

    // تحويل الامتحانات — لا توقيت/مدة/موقع مصطنع: ما لا يعيده الخادم يبقى فارغاً.
    const exams = examsData.map((e: any, idx: number) => ({
      id: e.id || idx + 1,
      subject: e.title || '',
      type: (e.type?.includes('فرض') ? 'فرض' : e.type?.includes('اختبار') ? 'اختبار' : 'امتحان'),
      date: e.exam_date || e.date || null,
      time: e.start_time || e.time || null,
      duration: e.duration_minutes || e.duration || null,
      room: e.room || '',
      teacher: e.teacher_name || '',
    }));

    // تحويل النوادي
    const clubs = clubsData.map((c: any) => ({
      id: c.id,
      name: c.club_name || c.name || '',
      type: '',
      schedule: '',
      teacher: '',
      location: '',
      fee: Number(c.fee || 0),
    }));

// لا نعيد بناء أقساط مصطنعة: قيمة العمل Ledger تُمرَّر من الخادم كما هي،
// وفي حال الغياب تبقى القيم فارغة (null / []) — لا «مدفوع» ولا صفر مزيف.
const ledgerRawPassed = Array.isArray(rawLedger)
  ? rawLedger
  : (rawLedger && typeof rawLedger === 'object')
  ? Object.entries(rawLedger).map(([month, entry]: [string, any]) => ({
      month,
      ...(entry && typeof entry === 'object' ? entry : {}),
    }))
  : [];

    const rawKids = childrenRes.status === 'fulfilled'
      ? (Array.isArray(childrenRes.value.data) ? childrenRes.value.data : childrenRes.value.data?.data || [])
      : [];
    const matchedKid = rawKids.find((k: any) => k.id === id);
    const activeEnrollment = matchedKid
      ? getActiveEnrollment(matchedKid.enrollments)
      : getActiveEnrollment(profile.enrollments || (profile.enrollment ? [profile.enrollment] : []));
    const sectionName = getSectionName(activeEnrollment) || profile.section || '';
    const levelName = getLevelName(activeEnrollment) || profile.level || '';
    const academicYear = getAcademicYearString(activeEnrollment) || profile.academic_year || '2026-2027';

    return {
      data: {
        data: {
          id: profile.id || id,
          name: profile.name || '',
          student_code: profile.student_code || '',
          section: sectionName,
          level: levelName,
          academic_year: academicYear,
          photo_url: profile.photo || undefined,
          average: gradesData.average ?? profile.stats?.average_score ?? null,
          weeklyExams: exams.length,
          attendance: {
            // لا نسبة غياب مصطنعة (بدل الـ100 الافتراضية) — ما لا يعيده الخادم = null
            percentage: attData.stats?.attendance_rate ?? profile.stats?.attendance_rate ?? null,
            presentDays: attData.stats?.present_days ?? profile.stats?.present_days ?? null,
            absentDays: attData.stats?.absent_days ?? profile.stats?.absent_days ?? null,
            lateDays: attData.stats?.late_days ?? profile.stats?.late_days ?? null,
            records: attData.records || [],
          },
          timetable: lessons,
          exams: exams,
          clubs: clubs,
          ledger: {
            student_id: profile.id || id,
            // لا «مدفوع» ولا صفر مزيف — يأتي من الخادم أو يبقى فارغاً
            total_due: null,
            total_paid: realPaidTotal,
            discount: null,
            installments: ledgerRawPassed,
            receipts: receiptsData,
          },
        },
      },
    };
  },

  // الحضور والغياب
  getChildAttendance: (id: number) =>
    api.get(`/mobile/parent/children/${id}/attendance`),

  // جدول الحصص
  getChildTimetable: (id: number) =>
    api.get(`/mobile/parent/children/${id}/timetable`),

  // الفروض والامتحانات
  getChildExams: (id: number) =>
    api.get(`/mobile/parent/children/${id}/exams`),

  // كشف الحساب (المتخلد، الأقساط، الوصولات)
  getChildLedger: (id: number) =>
    api.get(`/mobile/parent/children/${id}/ledger`),

  // الوصولات
  getChildReceipts: (id: number) =>
    api.get(`/mobile/parent/children/${id}/receipts`),

  // النوادي والأنشطة
  getChildClubs: (id: number) =>
    api.get(`/mobile/parent/children/${id}/clubs`),

  // الدرجات والتقييمات
  getChildGrades: (id: number) =>
    api.get(`/mobile/parent/children/${id}/grades`),
};

// ======================
// Teacher APIs
// ======================
export const teacherAPI = {
  // أقسام المعلم
  getSections: () => api.get('/mobile/teacher/sections'),

  // طلاب القسم
  getSectionStudents: (sectionId: number) =>
    api.get(`/mobile/teacher/sections/${sectionId}/students`),

  // جلب سجلات الحضور لتاريخ معين
  getAttendance: (sectionId: number, date?: string) =>
    api.get(`/mobile/teacher/sections/${sectionId}/attendance`, { params: { date } }),

  // تسجيل الحضور
  submitAttendance: (sectionId: number, data: any) =>
    api.post(`/mobile/teacher/sections/${sectionId}/attendance`, data),

  // جلب النتائج المرصودة
  getResults: (sectionId: number, subject?: string, term?: string) =>
    api.get(`/mobile/teacher/sections/${sectionId}/results`, { params: { subject, term } }),

  // إدخال الدرجات والنتائج
  submitGrades: (sectionId: number, data: any) =>
    api.post(`/mobile/teacher/sections/${sectionId}/results`, data),

  // نشر إعلان أو واجب
  submitAnnouncement: (sectionId: number, data: any) =>
    api.post(`/mobile/teacher/sections/${sectionId}/announcements`, data),
};

// ======================
// Notifications APIs
// ======================
export const notificationsAPI = {
  // جلب الإشعارات الموحدة للوليّ
  getNotifications: () => api.get('/mobile/parent/notifications'),
  // جلب الإعلانات العامة
  getAnnouncements: () => api.get('/mobile/parent/announcements'),
};

// ======================
// Payment APIs
// ======================
export const paymentAPI = {
  // بدء الدفع
  initiatePayment: (data: any) =>
    api.post('/mobile/parent/payments/initiate', data),

  // تأكيد الدفع
  confirmPayment: (transactionId: string) =>
    api.post('/mobile/parent/payments/confirm', { transaction_id: transactionId }),

  // سجل المدفوعات
  getPaymentHistory: () =>
    api.get('/mobile/parent/payments/history'),
};

export default api;
