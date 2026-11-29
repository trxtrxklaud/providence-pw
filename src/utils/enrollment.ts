/**
 * Utility to extract active enrollment information for a student.
 * 
 * Rules:
 * 1. Prioritize active academic year 2026-2027 (current year).
 * 2. If multiple enrollments exist, sort descending by academic_year (e.g. "2026-2027" > "2025-2026").
 * 3. Extract level and section names accurately whether they are strings or objects.
 */

export interface NormalizedEnrollment {
  enrollment_id: number;
  section: string;
  level: string;
  academic_year: string;
}

export function getAcademicYearString(enrollment: any): string {
  if (!enrollment) return '';
  if (typeof enrollment.academic_year === 'string') return enrollment.academic_year;
  if (enrollment.academic_year && typeof enrollment.academic_year.name === 'string') return enrollment.academic_year.name;
  if (typeof enrollment.academicYear === 'string') return enrollment.academicYear;
  if (enrollment.academicYear && typeof enrollment.academicYear.name === 'string') return enrollment.academicYear.name;
  return '';
}

export function getSectionName(enrollment: any): string {
  if (!enrollment) return '';
  if (typeof enrollment.section === 'string') return enrollment.section;
  if (enrollment.section && typeof enrollment.section.name === 'string') return enrollment.section.name;
  return '';
}

export function getLevelName(enrollment: any): string {
  if (!enrollment) return '';
  if (typeof enrollment.level === 'string') return enrollment.level;
  if (enrollment.level && typeof enrollment.level.name === 'string') return enrollment.level.name;
  if (enrollment.section && enrollment.section.level && typeof enrollment.section.level.name === 'string') {
    return enrollment.section.level.name;
  }
  return '';
}

export function getActiveEnrollment<T = any>(enrollments?: T[] | null): T | null {
  if (!enrollments || !Array.isArray(enrollments) || enrollments.length === 0) {
    return null;
  }
  if (enrollments.length === 1) {
    return enrollments[0];
  }

  // 1. Current active academic year (2026-2027)
  const activeYearMatch = enrollments.find((e) => {
    const yr = getAcademicYearString(e);
    return yr === '2026-2027' || yr.includes('2026-2027') || yr.startsWith('2026');
  });
  if (activeYearMatch) return activeYearMatch;

  // 2. Sort descending by academic_year string (e.g. "2026-2027" > "2025-2026")
  const sorted = [...enrollments].sort((a, b) => {
    const yrA = getAcademicYearString(a);
    const yrB = getAcademicYearString(b);
    if (yrA && yrB) {
      return yrB.localeCompare(yrA, undefined, { numeric: true });
    }
    const idA = (a as any).enrollment_id ?? (a as any).id ?? 0;
    const idB = (b as any).enrollment_id ?? (b as any).id ?? 0;
    return idB - idA;
  });

  return sorted[0] || enrollments[0];
}

export function normalizeStudentEnrollment(student: any) {
  if (!student) return student;
  const activeEnr = getActiveEnrollment(student.enrollments);
  const section = getSectionName(activeEnr) || getSectionName(student) || student.section || 'غير محدد';
  const level = getLevelName(activeEnr) || getLevelName(student) || student.level || 'غير محدد';
  const academic_year = getAcademicYearString(activeEnr) || getAcademicYearString(student) || student.academic_year || '2026-2027';

  return {
    ...student,
    activeEnrollment: activeEnr,
    section,
    level,
    academic_year,
  };
}
