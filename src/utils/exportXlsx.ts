import * as XLSX from 'xlsx';

/**
 * تصدير مصفوفة بيانات الأعداد إلى ملف Excel (.xlsx) حقيقي بالاتجاه العربي من اليمين إلى اليسار (RTL)،
 * محلياً بالكامل داخل المتصفح دون أي طلبات شبكية خارجية.
 */
export function exportToXlsx(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const safeSheetName = (sheetName || 'الأعداد')
    .replace(/[\\/?*[\]:]/g, ' ')
    .trim()
    .slice(0, 31) || 'الأعداد';

  const normalizedRows = rows.map((row) =>
    row.map((cell) => (cell === null || cell === undefined ? '' : cell))
  );

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...normalizedRows]);

  // ضبط اتجاه الورقة من اليمين إلى اليسار (RTL) وعرض الأعمدة تلقائياً
  worksheet['!views'] = [{ rightToLeft: true }];
  worksheet['!cols'] = headers.map((header, colIdx) => {
    const maxDataLen = normalizedRows.reduce((max, r) => {
      const val = String(r[colIdx] ?? '');
      return Math.max(max, val.length);
    }, header.length);
    return { wch: Math.min(42, Math.max(14, maxDataLen + 6)) };
  });

  const workbook = XLSX.utils.book_new();
  workbook.Workbook = {
    Views: [{ RTL: true }],
  };

  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`, { compression: true });
}
