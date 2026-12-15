import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../../services/api';
import { parentAPI } from '../../../services/parentApi';
import type { ChildCard } from '../../../services/parentApi';
import { teacherAPI } from '../../../services/teacherApi';
import { useAuthStore } from '../../../store/useAuthStore';
import { KIDS_ENABLED } from '../config';

export type KidsAccessMode = 'parent' | 'admin' | 'teacher';

export interface VerifiedKidsChildState {
  loading: boolean;
  authorized: boolean;
  error: string | null;
  child: ChildCard | null;
  parentId: number | null;
  childIdNum: number | null;
  mode: KidsAccessMode;
  basePath: '/parent/kids' | '/admin/kids' | '/teacher/kids';
  backToListPath: '/parent/kids' | '/admin/students' | '/teacher/students';
}

export function inferKidsModeFromPath(pathname: string): KidsAccessMode {
  if (pathname.startsWith('/admin/kids')) return 'admin';
  if (pathname.startsWith('/teacher/kids')) return 'teacher';
  return 'parent';
}

function getBasePath(mode: KidsAccessMode): '/parent/kids' | '/admin/kids' | '/teacher/kids' {
  if (mode === 'admin') return '/admin/kids';
  if (mode === 'teacher') return '/teacher/kids';
  return '/parent/kids';
}

function getBackToListPath(
  mode: KidsAccessMode,
): '/parent/kids' | '/admin/students' | '/teacher/students' {
  if (mode === 'admin') return '/admin/students';
  if (mode === 'teacher') return '/teacher/students';
  return '/parent/kids';
}

function resolveUserRole(
  user: { role?: string | { name?: string } | null } | null,
  activeRole: string | null,
): string {
  if (activeRole) return activeRole;
  if (!user?.role) return '';
  return typeof user.role === 'string' ? user.role : (user.role.name ?? '');
}

interface RawAdminStudent {
  id: number;
  name?: string;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  level?: string | { name?: string };
  section?: string | { name?: string };
}

function toChildCardFromAdmin(raw: RawAdminStudent): ChildCard {
  const fullName =
    raw.name ||
    raw.full_name ||
    `${raw.first_name ?? ''} ${raw.last_name ?? ''}`.trim() ||
    `تلميذ #${raw.id}`;
  const levelName = typeof raw.level === 'string' ? raw.level : (raw.level?.name ?? '');
  const sectionName = typeof raw.section === 'string' ? raw.section : (raw.section?.name ?? '');

  return {
    id: Number(raw.id),
    name: fullName,
    level: levelName,
    section: sectionName,
    academic_year: '',
    indicators: {
      today_homework_count: 0,
      upcoming_exam: null,
      latest_result: null,
      payment_status: 'paid',
    },
  };
}

/**
 * يتحقق من صلاحية الوصول إلى مساحة الطفل حسب الدور (parent / admin / teacher).
 * لا يستدعي parentAPI أبداً لغير ولي الأمر.
 */
export function useVerifiedKidsChild(
  rawChildId: string | undefined,
  explicitMode?: KidsAccessMode,
): VerifiedKidsChildState {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const activeRole = useAuthStore((state) => state.activeRole);

  const mode: KidsAccessMode = explicitMode ?? inferKidsModeFromPath(location.pathname);
  const basePath = getBasePath(mode);
  const backToListPath = getBackToListPath(mode);

  const actorId = typeof user?.id === 'number' ? user.id : null;
  const roleName = resolveUserRole(user, activeRole);
  const parsedId = rawChildId ? Number(rawChildId) : NaN;
  const childIdNum = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [child, setChild] = useState<ChildCard | null>(null);

  useEffect(() => {
    if (!KIDS_ENABLED) {
      setLoading(false);
      setAuthorized(false);
      setChild(null);
      return;
    }

    if (!actorId || !childIdNum) {
      setLoading(false);
      setAuthorized(false);
      setChild(null);
      setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
      return;
    }

    // التحقق من تطابق الدور مع المسار
    const roleMatchesMode =
      (mode === 'parent' && roleName === 'parent') ||
      (mode === 'admin' && (roleName === 'admin' || roleName === 'super-admin')) ||
      (mode === 'teacher' && (roleName === 'teacher' || roleName === 'teacher_female'));

    if (!roleMatchesMode) {
      setLoading(false);
      setAuthorized(false);
      setChild(null);
      setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const verify = async () => {
      try {
        if (mode === 'parent') {
          const list: ChildCard[] = await parentAPI.getChildren();
          if (cancelled) return;
          const found = Array.isArray(list)
            ? list.find((c) => Number(c.id) === childIdNum) ?? null
            : null;
          if (found) {
            setChild(found);
            setAuthorized(true);
            setError(null);
          } else {
            setChild(null);
            setAuthorized(false);
            setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
          }
          return;
        }

        if (mode === 'admin') {
          const res = await api.get(`/mobile/admin/students/${childIdNum}`);
          if (cancelled) return;
          const payload = res.data as { data?: RawAdminStudent; student?: RawAdminStudent } & RawAdminStudent;
          const rawStudent = payload?.data ?? payload?.student ?? payload;
          if (rawStudent && Number(rawStudent.id) === childIdNum) {
            setChild(toChildCardFromAdmin(rawStudent));
            setAuthorized(true);
            setError(null);
          } else {
            setChild(null);
            setAuthorized(false);
            setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
          }
          return;
        }

        // mode === 'teacher'
        const sections = await teacherAPI.getSections();
        if (cancelled) return;
        if (!Array.isArray(sections) || sections.length === 0) {
          setChild(null);
          setAuthorized(false);
          setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
          return;
        }

        for (const sec of sections) {
          const roster = await teacherAPI.getSectionStudents(sec.id);
          if (cancelled) return;
          const found = Array.isArray(roster)
            ? roster.find((st) => Number(st.student_id) === childIdNum)
            : undefined;
          if (found) {
            setChild({
              id: Number(found.student_id),
              name: found.name,
              level: sec.level ?? '',
              section: sec.name ?? '',
              academic_year: '',
              indicators: {
                today_homework_count: 0,
                upcoming_exam: null,
                latest_result: null,
                payment_status: 'paid',
              },
            });
            setAuthorized(true);
            setError(null);
            return;
          }
        }

        setChild(null);
        setAuthorized(false);
        setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
      } catch {
        if (!cancelled) {
          setChild(null);
          setAuthorized(false);
          setError('لا يمكنك الوصول إلى مساحة هذا الطفل');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void verify();

    return () => {
      cancelled = true;
    };
  }, [actorId, childIdNum, mode, roleName]);

  return {
    loading,
    authorized,
    error,
    child,
    parentId: actorId,
    childIdNum,
    mode,
    basePath,
    backToListPath,
  };
}
