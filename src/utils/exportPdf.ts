import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export interface PdfExportOptions {
  filename: string;
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
}

/**
 * تصدير جدول الأعداد إلى ملف PDF عربي RTL مع خط Cairo المحلي المثبت داخل الحزمة
 * وبمعالجة محلية 100% دون أي طلبات شبكة أو موارد خارجية.
 */
export async function exportGradesToPdf({
  filename,
  title,
  subtitle,
  headers,
  rows,
}: PdfExportOptions): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // متابعة التصدير حتى إذا تعذر انتظار واجهة الخطوط
    }
  }

  const container = document.createElement('div');
  container.dir = 'rtl';
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '1060px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#0f172a';
  container.style.fontFamily = "'Cairo', Tahoma, Arial, sans-serif";
  container.style.padding = '28px 32px';
  container.style.boxSizing = 'border-box';
  container.style.zIndex = '-1';

  const headerBox = document.createElement('div');
  headerBox.style.display = 'flex';
  headerBox.style.justifyContent = 'space-between';
  headerBox.style.alignItems = 'flex-start';
  headerBox.style.borderBottom = '2px solid #7e22ce';
  headerBox.style.paddingBottom = '14px';
  headerBox.style.marginBottom = '18px';

  const titleWrap = document.createElement('div');
  const schoolEl = document.createElement('div');
  schoolEl.textContent = 'مركب العناية للتعليم الخاص — سيدي بوزيد';
  schoolEl.style.fontSize = '13px';
  schoolEl.style.fontWeight = '700';
  schoolEl.style.color = '#7e22ce';
  schoolEl.style.marginBottom = '4px';

  const h1 = document.createElement('h1');
  h1.textContent = title;
  h1.style.fontSize = '20px';
  h1.style.fontWeight = '800';
  h1.style.margin = '0';
  h1.style.color = '#0f172a';

  titleWrap.appendChild(schoolEl);
  titleWrap.appendChild(h1);

  if (subtitle) {
    const subEl = document.createElement('div');
    subEl.textContent = subtitle;
    subEl.style.fontSize = '12px';
    subEl.style.color = '#475569';
    subEl.style.marginTop = '4px';
    titleWrap.appendChild(subEl);
  }

  const metaEl = document.createElement('div');
  metaEl.style.fontSize = '11px';
  metaEl.style.color = '#64748b';
  metaEl.style.textAlign = 'left';
  metaEl.textContent = `تاريخ التصدير: ${new Date().toISOString().slice(0, 10)}`;

  headerBox.appendChild(titleWrap);
  headerBox.appendChild(metaEl);
  container.appendChild(headerBox);

  const table = document.createElement('table');
  table.style.width = '100%';
  table.style.borderCollapse = 'collapse';
  table.style.fontSize = '12px';
  table.style.direction = 'rtl';

  const thead = document.createElement('thead');
  const headTr = document.createElement('tr');
  headTr.style.backgroundColor = '#6b21a8';
  headTr.style.color = '#ffffff';

  headers.forEach((h) => {
    const th = document.createElement('th');
    th.textContent = h;
    th.style.padding = '10px 8px';
    th.style.textAlign = 'right';
    th.style.fontWeight = '700';
    th.style.border = '1px solid #cbd5e1';
    headTr.appendChild(th);
  });
  thead.appendChild(headTr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.style.backgroundColor = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
    row.forEach((cell) => {
      const td = document.createElement('td');
      td.textContent = cell === null || cell === undefined ? '—' : String(cell);
      td.style.padding = '8px';
      td.style.textAlign = 'right';
      td.style.border = '1px solid #cbd5e1';
      td.style.color = '#1e293b';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  container.appendChild(table);

  const footer = document.createElement('div');
  footer.style.marginTop = '14px';
  footer.style.fontSize = '10px';
  footer.style.color = '#64748b';
  footer.style.display = 'flex';
  footer.style.justifyContent = 'space-between';
  const countSpan = document.createElement('span');
  countSpan.textContent = `إجمالي السجلات المصدّرة: ${rows.length}`;
  const scaleSpan = document.createElement('span');
  scaleSpan.textContent = 'السلم المعتمد: من 20';
  footer.appendChild(countSpan);
  footer.appendChild(scaleSpan);
  container.appendChild(footer);

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: false,
      allowTaint: false,
      proxy: undefined,
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const usableWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;

    const imgHeightMm = (canvas.height * usableWidth) / canvas.width;
    let heightLeft = imgHeightMm;
    let positionY = margin;

    pdf.addImage(imgData, 'PNG', margin, positionY, usableWidth, imgHeightMm);
    heightLeft -= usableHeight;

    while (heightLeft > 0) {
      pdf.addPage();
      positionY = margin - (imgHeightMm - heightLeft);
      pdf.addImage(imgData, 'PNG', margin, positionY, usableWidth, imgHeightMm);
      heightLeft -= usableHeight;
    }

    pdf.save(`${filename}.pdf`);
  } finally {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }
}
