/**
 * أداة تصدير البيانات إلى ملف CSV متوافق بالكامل مع Excel واللغة العربية (UTF-8 BOM).
 */
export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const sanitize = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Excel Arabic display
    headers.map(sanitize).join(',') +
    '\r\n' +
    rows.map((row) => row.map(sanitize).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface GradeExportRow {
  level?: string | null;
  section?: string | null;
  subject: string;
  student_name?: string | null;
  student_code?: string | null;
  score: number | string | null | undefined;
  term?: string | null;
  status?: string | null;
  deleted_at?: string | null;
}

export const GRADE_TERM_LABELS: Record<string, string> = {
  t1: 'الثلاثي الأول',
  t2: 'الثلاثي الثاني',
  t3: 'الثلاثي الثالث',
};

export const GRADE_STATUS_LABELS: Record<string, string> = {
  draft: 'مسودة',
  submitted: 'مُرسَل للمراجعة',
  published: 'مُعتمد ومنشور',
  returned: 'مُرجَع للمعلّم',
  cancelled: 'ملغى',
};

export function formatGradeTerm(term?: string | null): string {
  if (!term) return '—';
  return GRADE_TERM_LABELS[term] || term;
}

export function formatGradeStatus(status?: string | null, deletedAt?: string | null): string {
  if (deletedAt) return 'محذوف';
  if (!status) return 'غير محدد';
  return GRADE_STATUS_LABELS[status] || status;
}

export const GRADE_EXPORT_HEADERS = [
  'الصف / المستوى',
  'القسم',
  'المادة',
  'التلميذ',
  'العلامة من 20',
  'الفترة / الدورة',
  'تاريخ التصدير',
];

export const GRADE_EXPORT_HEADERS_WITH_STATUS = [
  ...GRADE_EXPORT_HEADERS,
  'الحالة',
];

export function buildGradeExportDataset(
  items: GradeExportRow[],
  options: { includeStatus?: boolean; exportDate?: string } = {}
): { headers: string[]; rows: (string | number)[][] } {
  const exportDate = options.exportDate || new Date().toISOString().slice(0, 10);
  // استبعاد السجلات المحذوفة ناعماً دائماً من ملفات التصدير الرسمية
  const activeItems = items.filter((item) => !item.deleted_at);

  const headers = options.includeStatus ? GRADE_EXPORT_HEADERS_WITH_STATUS : GRADE_EXPORT_HEADERS;
  const rows = activeItems.map((item) => {
    const studentLabel = item.student_code
      ? `${item.student_name || '—'} (${item.student_code})`
      : item.student_name || '—';
    const numericScore =
      item.score === null || item.score === undefined || item.score === ''
        ? '—'
        : Number(item.score).toFixed(2).replace(/\.00$/, '');
    const termCode = item.term || '—';
    const termDisplay = GRADE_TERM_LABELS[termCode] ? `${GRADE_TERM_LABELS[termCode]} (${termCode})` : termCode;

    const base: (string | number)[] = [
      item.level || '—',
      item.section || '—',
      item.subject || '—',
      studentLabel,
      numericScore === '—' ? '—' : `${numericScore} / 20`,
      termDisplay,
      exportDate,
    ];

    if (options.includeStatus) {
      base.push(formatGradeStatus(item.status, item.deleted_at));
    }

    return base;
  });

  return { headers, rows };
}
