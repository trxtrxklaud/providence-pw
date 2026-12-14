import axios from 'axios';
import { api, type CachedRequestConfig } from '@/services/api';
import type {
  KidsAdminContentRecord,
  KidsAdminListParams,
  KidsAdminListResponse,
  KidsContentPayload,
  KidsConversionResult,
  KidsGame,
  KidsGameQuestion,
  KidsLevel,
  KidsParentContentDetail,
  KidsParentContentSummary,
  KidsParentListResult,
  KidsSectionRef,
  KidsStory,
  KidsStoryQuestion,
  KidsSubmissionRecord,
  KidsSubmitAnswersPayload,
  KidsTeacherContentRecord,
  KidsTeacherListParams,
} from './types';

interface ApiErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
}

export class KidsApiError extends Error {
  public readonly status: number;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = 'KidsApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function extractKidsApiError(error: unknown, fallback = 'تعذر إتمام الطلب، يرجى المحاولة لاحقاً'): KidsApiError {
  if (error instanceof KidsApiError) {
    return error;
  }

  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;
    const serverMessage = typeof body?.message === 'string' && body.message.trim() ? body.message.trim() : null;

    if (status === 401) {
      return new KidsApiError(401, serverMessage ?? 'انتهت جلسة الدخول، يرجى تسجيل الدخول مجدداً');
    }
    if (status === 403) {
      return new KidsApiError(403, serverMessage ?? 'عذراً، لا تملك صلاحية لتنفيذ هذا الإجراء');
    }
    if (status === 404) {
      return new KidsApiError(404, serverMessage ?? 'المحتوى المطلوب غير موجود');
    }
    if (status === 422) {
      const firstFieldError = body?.errors
        ? Object.values(body.errors)
            .flat()
            .find((m) => typeof m === 'string' && m.trim().length > 0)
        : undefined;
      return new KidsApiError(
        422,
        firstFieldError ?? serverMessage ?? 'البيانات المدخلة غير صالحة، يرجى مراجعة الحقول',
        body?.errors
      );
    }

    return new KidsApiError(status, serverMessage ?? fallback, body?.errors);
  }

  if (error instanceof Error && error.message.trim()) {
    return new KidsApiError(0, error.message);
  }

  return new KidsApiError(0, fallback);
}

function isOfflineHeader(headers: unknown): boolean {
  if (!headers || typeof headers !== 'object') return false;
  const record = headers as Record<string, unknown>;
  return record['x-offline-snapshot'] === '1' || record['X-Offline-Snapshot'] === '1';
}

function normalizeSectionList(raw: unknown): KidsSectionRef[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)
      ? (raw as { data: unknown[] }).data
      : [];

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const levelField = item.level;
      const levelObj =
        levelField && typeof levelField === 'object' ? (levelField as { id?: unknown; name?: unknown }) : null;
      const levelName =
        typeof item.level_name === 'string'
          ? item.level_name
          : typeof levelField === 'string'
            ? levelField
            : typeof levelObj?.name === 'string'
              ? levelObj.name
              : undefined;
      const levelId =
        typeof item.level_id === 'number'
          ? item.level_id
          : typeof levelObj?.id === 'number'
            ? levelObj.id
            : undefined;

      return {
        id: Number(item.id),
        name: String(item.name ?? ''),
        level_id: levelId,
        level_name: levelName,
        code: typeof item.code === 'string' ? item.code : null,
        capacity: typeof item.capacity === 'number' ? item.capacity : null,
        students_count: typeof item.students_count === 'number' ? item.students_count : undefined,
      };
    })
    .filter((s) => Number.isFinite(s.id) && s.id > 0);
}

function normalizeTeacherRecord(raw: unknown): KidsTeacherContentRecord {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const levelVal = rec.level;
  const levelObj = levelVal && typeof levelVal === 'object' ? (levelVal as { id?: unknown; name?: unknown }) : null;
  const levelId =
    typeof rec.level_id === 'number'
      ? rec.level_id
      : typeof levelVal === 'number'
        ? levelVal
        : typeof levelObj?.id === 'number'
          ? levelObj.id
          : 1;
  const levelName =
    typeof rec.level_name === 'string'
      ? rec.level_name
      : typeof levelObj?.name === 'string'
        ? levelObj.name
        : null;

  return {
    id: Number(rec.id),
    type: rec.type === 'story' ? 'story' : 'game',
    title: String(rec.title ?? ''),
    skill: typeof rec.skill === 'string' ? rec.skill : null,
    theme: typeof rec.theme === 'string' ? rec.theme : null,
    content_json: rec.content_json,
    level_id: levelId,
    level_name: levelName,
    is_active: Boolean(rec.is_active),
    created_by: typeof rec.created_by === 'number' ? rec.created_by : null,
    can_edit: typeof rec.can_edit === 'boolean' ? rec.can_edit : true,
    sections: normalizeSectionList(rec.sections),
    submissions_count: typeof rec.submissions_count === 'number' ? rec.submissions_count : undefined,
    created_at: typeof rec.created_at === 'string' ? rec.created_at : null,
  };
}

// ======================
// Admin Kids APIs
// ======================

export async function listAdminContents(params: KidsAdminListParams = {}): Promise<KidsAdminListResponse> {
  try {
    const query: Record<string, string | number | boolean> = {};
    if (params.level !== undefined && params.level !== '') query.level = params.level;
    if (params.type) query.type = params.type;
    if (params.skill && params.skill.trim()) query.skill = params.skill.trim();
    if (params.is_active !== undefined && params.is_active !== '') query.is_active = params.is_active;
    if (params.search && params.search.trim()) query.search = params.search.trim();
    if (params.page) query.page = params.page;
    if (params.per_page) query.per_page = params.per_page;

    const res = await api.get<{
      success?: boolean;
      data?: KidsAdminContentRecord[];
      pagination?: KidsAdminListResponse['pagination'];
    }>('/mobile/admin/kids/contents', { params: query, forceRefresh: true } as CachedRequestConfig);

    const data = Array.isArray(res.data?.data) ? res.data.data : [];
    const pagination = res.data?.pagination ?? {
      current_page: 1,
      last_page: 1,
      per_page: data.length || 20,
      total: data.length,
    };
    return { data, pagination };
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل قائمة محتويات الأطفال');
  }
}

export async function createAdminContent(payload: KidsContentPayload): Promise<KidsAdminContentRecord> {
  try {
    const res = await api.post<{ data?: KidsAdminContentRecord }>('/mobile/admin/kids/contents', payload);
    if (!res.data?.data) {
      throw new KidsApiError(500, 'استجابة غير متوقعة من الخادم عند إنشاء المحتوى');
    }
    return res.data.data;
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر إنشاء المحتوى');
  }
}

export async function updateAdminContent(
  id: number,
  payload: Partial<KidsContentPayload>
): Promise<KidsAdminContentRecord> {
  try {
    const res = await api.put<{ data?: KidsAdminContentRecord }>(`/mobile/admin/kids/contents/${id}`, payload);
    if (!res.data?.data) {
      throw new KidsApiError(500, 'استجابة غير متوقعة من الخادم عند تحديث المحتوى');
    }
    return res.data.data;
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحديث المحتوى');
  }
}

export async function deleteAdminContent(id: number): Promise<void> {
  try {
    await api.delete(`/mobile/admin/kids/contents/${id}`);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر حذف المحتوى');
  }
}

export async function assignAdminSections(id: number, sectionIds: number[]): Promise<KidsAdminContentRecord> {
  try {
    const res = await api.post<{ data?: KidsAdminContentRecord }>(
      `/mobile/admin/kids/contents/${id}/assign-sections`,
      { section_ids: sectionIds }
    );
    if (!res.data?.data) {
      throw new KidsApiError(500, 'استجابة غير متوقعة من الخادم عند تعيين الأقسام');
    }
    return res.data.data;
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تعيين الأقسام للمحتوى');
  }
}

export async function listAdminSections(levelId?: number): Promise<KidsSectionRef[]> {
  try {
    const res = await api.get<{ data?: unknown }>('/mobile/admin/kids/sections', {
      params: levelId ? { level_id: levelId } : undefined,
    });
    return normalizeSectionList(res.data?.data ?? res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل قائمة الأقسام');
  }
}

// ======================
// Teacher Kids APIs
// ======================

export async function listTeacherContents(
  params: KidsTeacherListParams = { mine: 1 }
): Promise<KidsTeacherContentRecord[]> {
  try {
    const query: Record<string, string | number> = {};
    if (params.mine !== undefined) query.mine = params.mine;
    if (params.level !== undefined && params.level !== '') query.level = params.level;
    if (params.type) query.type = params.type;
    if (params.skill && params.skill.trim()) query.skill = params.skill.trim();

    const res = await api.get<unknown>('/mobile/teacher/kids/contents', {
      params: query,
      forceRefresh: true,
    } as CachedRequestConfig);
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map(normalizeTeacherRecord);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل قائمة محتويات المعلم');
  }
}

export async function getTeacherContent(id: number): Promise<KidsTeacherContentRecord> {
  try {
    const res = await api.get<unknown>(`/mobile/teacher/kids/contents/${id}`, {
      forceRefresh: true,
    } as CachedRequestConfig);
    return normalizeTeacherRecord(res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل تفاصيل المحتوى');
  }
}

export async function createTeacherContent(payload: KidsContentPayload): Promise<KidsTeacherContentRecord> {
  try {
    const res = await api.post<unknown>('/mobile/teacher/kids/contents', payload);
    return normalizeTeacherRecord(res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر إنشاء المحتوى');
  }
}

export async function updateTeacherContent(
  id: number,
  payload: Partial<KidsContentPayload>
): Promise<KidsTeacherContentRecord> {
  try {
    const res = await api.put<unknown>(`/mobile/teacher/kids/contents/${id}`, payload);
    return normalizeTeacherRecord(res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحديث المحتوى');
  }
}

export async function deleteTeacherContent(id: number): Promise<void> {
  try {
    await api.delete(`/mobile/teacher/kids/contents/${id}`);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر حذف المحتوى');
  }
}

export async function assignTeacherSections(id: number, sectionIds: number[]): Promise<KidsTeacherContentRecord> {
  try {
    const res = await api.post<unknown>(`/mobile/teacher/kids/contents/${id}/assign-sections`, {
      section_ids: sectionIds,
    });
    return normalizeTeacherRecord(res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر إرسال المحتوى للأقسام المختارة');
  }
}

export async function listTeacherSections(): Promise<KidsSectionRef[]> {
  try {
    const res = await api.get<unknown>('/mobile/teacher/sections');
    return normalizeSectionList(res.data);
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل أقسام المعلم');
  }
}

// ======================
// Parent Kids APIs
// ======================

export async function listChildContents(studentId: number): Promise<KidsParentListResult> {
  try {
    const res = await api.get<KidsParentContentSummary[]>('/mobile/parent/kids/contents', {
      params: { student_id: studentId },
    });
    const items = Array.isArray(res.data) ? res.data : [];
    return {
      items,
      fromOfflineSnapshot: isOfflineHeader(res.headers),
    };
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل محتويات الطفل');
  }
}

export async function getChildContent(contentId: number, studentId: number): Promise<KidsParentContentDetail> {
  try {
    const res = await api.get<KidsParentContentDetail>(`/mobile/parent/kids/contents/${contentId}`, {
      params: { student_id: studentId },
    });
    return {
      ...res.data,
      fromOfflineSnapshot: isOfflineHeader(res.headers),
    };
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر تحميل تفاصيل المحتوى');
  }
}

export async function submitChildAnswers(
  contentId: number,
  payload: KidsSubmitAnswersPayload
): Promise<KidsSubmissionRecord> {
  try {
    const res = await api.post<KidsSubmissionRecord>(`/mobile/parent/kids/contents/${contentId}/submit`, payload);
    return res.data;
  } catch (error) {
    throw extractKidsApiError(error, 'تعذر إرسال الإجابات، يرجى المحاولة مجدداً');
  }
}

// ======================
// content_json Converters
// ======================

function toKidsLevel(raw: unknown): KidsLevel | null {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (Number.isInteger(n) && n >= 1 && n <= 6) {
    return n as KidsLevel;
  }
  return null;
}

function parseQuestions(raw: unknown, prefix: string): KidsConversionResult<KidsGameQuestion[]> {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: 'قائمة الأسئلة غير صالحة أو فارغة في بيانات المحتوى' };
  }

  const parsed: KidsGameQuestion[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `السؤال رقم ${i + 1} تالف في بيانات المحتوى` };
    }
    const q = item as Record<string, unknown>;
    const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
    const explanation = typeof q.explanation === 'string' ? q.explanation.trim() : '';
    const optionsRaw = q.options;
    const correctIndexRaw =
      typeof q.correctIndex === 'number'
        ? q.correctIndex
        : typeof q.correct_index === 'number'
          ? q.correct_index
          : NaN;

    if (!prompt) {
      return { ok: false, error: `نص السؤال رقم ${i + 1} مفقود` };
    }
    if (!Array.isArray(optionsRaw) || optionsRaw.length < 2) {
      return { ok: false, error: `خيارات السؤال رقم ${i + 1} غير مكتملة` };
    }
    const options = optionsRaw.map((opt) => (typeof opt === 'string' ? opt.trim() : '')).filter(Boolean);
    if (options.length !== optionsRaw.length) {
      return { ok: false, error: `أحد خيارات السؤال رقم ${i + 1} فارغ أو غير صالح` };
    }
    if (!Number.isInteger(correctIndexRaw) || correctIndexRaw < 0 || correctIndexRaw >= options.length) {
      return { ok: false, error: `فهرس الإجابة الصحيحة في السؤال رقم ${i + 1} غير صالح` };
    }

    const id = typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `${prefix}-q${i + 1}`;
    parsed.push({
      id,
      prompt,
      options,
      correctIndex: correctIndexRaw,
      explanation: explanation || 'أحسنت على المحاولة!',
    });
  }

  return { ok: true, data: parsed };
}

function unwrapContentJson(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

export function toKidsGame(content: {
  id: number | string;
  type: string;
  title: string;
  skill?: string | null;
  level_id?: number;
  level?: number | { id: number };
  content_json: unknown;
}): KidsConversionResult<KidsGame> {
  if (content.type !== 'game') {
    return { ok: false, error: 'نوع المحتوى ليس لعبة صالحة' };
  }
  const title = typeof content.title === 'string' ? content.title.trim() : '';
  if (!title) {
    return { ok: false, error: 'عنوان اللعبة مفقود' };
  }
  const levelRaw =
    content.level_id ?? (typeof content.level === 'object' && content.level ? content.level.id : content.level);
  const level = toKidsLevel(levelRaw);
  if (!level) {
    return { ok: false, error: 'مستوى اللعبة غير صالح (يجب أن يكون بين 1 و6)' };
  }
  const json = unwrapContentJson(content.content_json);
  if (!json) {
    return { ok: false, error: 'بيانات اللعبة (content_json) تالفة ولا يمكن عرضها' };
  }
  const questionsRes = parseQuestions(json.questions, `game-${content.id}`);
  if (!questionsRes.ok) {
    return questionsRes;
  }

  return {
    ok: true,
    data: {
      id: String(content.id),
      level,
      title,
      skill: typeof content.skill === 'string' && content.skill.trim() ? content.skill.trim() : 'مهارة معرفية',
      questions: questionsRes.data,
    },
  };
}

export function formatKidsMetaLabel(skill?: string | null, theme?: string | null): string {
  const s = typeof skill === 'string' ? skill.trim() : '';
  const t = typeof theme === 'string' ? theme.trim() : '';
  if (s && t && s === t) {
    return s;
  }
  return [s, t].filter(Boolean).join(' · ');
}

export function toKidsStory(content: {
  id: number | string;
  type: string;
  title: string;
  theme?: string | null;
  level_id?: number;
  level?: number | { id: number };
  content_json: unknown;
}): KidsConversionResult<KidsStory> {
  if (content.type !== 'story') {
    return { ok: false, error: 'نوع المحتوى ليس قصة صالحة' };
  }
  const title = typeof content.title === 'string' ? content.title.trim() : '';
  if (!title) {
    return { ok: false, error: 'عنوان القصة مفقود' };
  }
  const levelRaw =
    content.level_id ?? (typeof content.level === 'object' && content.level ? content.level.id : content.level);
  const level = toKidsLevel(levelRaw);
  if (!level) {
    return { ok: false, error: 'مستوى القصة غير صالح (يجب أن يكون بين 1 و6)' };
  }
  const json = unwrapContentJson(content.content_json);
  if (!json) {
    return { ok: false, error: 'بيانات القصة (content_json) تالفة ولا يمكن عرضها' };
  }
  const text = typeof json.text === 'string' ? json.text.trim() : '';
  if (!text) {
    return { ok: false, error: 'نص القصة مفقود في بيانات المحتوى' };
  }
  const questionsRes = parseQuestions(json.questions, `story-${content.id}`);
  if (!questionsRes.ok) {
    return questionsRes;
  }
  const storyQuestions: KidsStoryQuestion[] = questionsRes.data;

  return {
    ok: true,
    data: {
      id: String(content.id),
      level,
      title,
      theme: typeof content.theme === 'string' && content.theme.trim() ? content.theme.trim() : 'قصة تربوية',
      text,
      questions: storyQuestions,
    },
  };
}
