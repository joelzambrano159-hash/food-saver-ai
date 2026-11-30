import {
  ReportData,
  KIND_LABEL,
  fmtDate,
  fmtTime,
  fmtDateTime,
  fmtNum,
  fmtQty,
  fmtMoney,
} from './inventoryMovements';

// ─────────────────────────────────────────────────────────────────────────────
// Generación de los archivos descargables (PDF y Excel).
// Las librerías (jsPDF, jsPDF-AutoTable y SheetJS) se cargan desde un CDN solo la
// primera vez que se descarga un reporte — igual que ya hace la importación de Excel
// de Finanzas — así no hace falta correr `npm install` ni tocar la terminal.
// ─────────────────────────────────────────────────────────────────────────────

const JSPDF_URL = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
const AUTOTABLE_URL = 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js';
const XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';

const scriptPromises = new Map<string, Promise<void>>();

const loadScript = (url: string): Promise<void> => {
  const cached = scriptPromises.get(url);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = url;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      el.remove();
      scriptPromises.delete(url); // permite reintentar si falló por conexión
      reject(new Error('No se pudo descargar una librería necesaria. Revisa tu conexión a internet e inténtalo de nuevo.'));
    };
    document.head.appendChild(el);
  });
  scriptPromises.set(url, promise);
  return promise;
};

type RGB = [number, number, number];
const DARK: RGB = [12, 54, 32];
const GREEN: RGB = [25, 119, 91];
const LOGO_GREEN: RGB = [43, 146, 112];
const SLATE: RGB = [30, 41, 59];
const MUTED: RGB = [100, 116, 139];
const LINE: RGB = [226, 232, 240];
const SOFT: RGB = [244, 249, 246];
const RED: RGB = [185, 28, 28];
const AMBER: RGB = [180, 83, 9];
const EMERALD: RGB = [21, 128, 61];

// jsPDF usa fuentes estándar (Latin-1): se limpian los caracteres que no soportan.
const pdfSafe = (s: unknown) =>
  String(s ?? '')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^ -~ -ÿ\n]/g, '');

const fileSafe = (s: string) => s.replace(/[^A-Za-z0-9_-]+/g, '_');

// ─── PDF ────────────────────────────────────────────────────────────────────

export const downloadReportPdf = async (data: ReportData): Promise<string> => {
  await loadScript(JSPDF_URL);
  await loadScript(AUTOTABLE_URL);
  const { jsPDF } = (window as any).jspdf;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(); // 297
  const H = doc.internal.pageSize.getHeight(); // 210
  const M = 12;
  const k = data.kpis;

  const text = (s: unknown, x: number, y: number, opts?: any) => doc.text(pdfSafe(s), x, y, opts);

  const drawLogo = (x: number, y: number, size: number) => {
    doc.setFillColor(...LOGO_GREEN);
    doc.roundedRect(x, y, size, size, size * 0.28, size * 0.28, 'F');
    const s = size / 18;
    const cx = x + size / 2;
    const cy = y + size / 2;
    doc.setFillColor(255, 255, 255);
    doc.lines(
      [
        [9 * s, 4 * s, 7 * s, 12 * s, 0, 14 * s],
        [-8 * s, -2 * s, -9 * s, -10 * s, 0, -14 * s],
      ],
      cx,
      cy - 7 * s,
      [1, 1],
      'F',
      true
    );
    doc.setDrawColor(...LOGO_GREEN);
    doc.setLineWidth(0.5);
    doc.line(cx, cy + 6 * s, cx, cy - 3 * s);
  };

  const runningHeader = (pageNumber: number) => {
    if (pageNumber <= 1) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...DARK);
    text('FoodSaver AI', M, 9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    text('  |  Reporte de Movimientos de Inventario', M + 18, 9);
    text(`N° ${data.reportNumber}`, W - M, 9, { align: 'right' });
    doc.setDrawColor(...GREEN);
    doc.setLineWidth(0.4);
    doc.line(M, 11.5, W - M, 11.5);
  };

  const section = (title: string, y: number) => {
    doc.setFillColor(...GREEN);
    doc.rect(M, y - 3.8, 1.6, 5.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...DARK);
    text(title, M + 4, y);
  };

  const newPage = () => {
    doc.addPage();
    runningHeader(doc.getNumberOfPages());
  };

  const tableBase = {
    margin: { top: 16, left: M, right: M, bottom: 16 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 1.6,
      textColor: SLATE,
      lineColor: LINE,
      lineWidth: 0.1,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: { fillColor: DARK, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', valign: 'middle' },
    alternateRowStyles: { fillColor: SOFT },
    didDrawPage: (d: any) => runningHeader(d.pageNumber),
  };

  // ── Página 1: encabezado, datos del reporte e indicadores ──
  doc.setFillColor(...DARK);
  doc.rect(0, 0, W, 34, 'F');
  doc.setFillColor(...GREEN);
  doc.rect(0, 34, W, 1.2, 'F');

  drawLogo(M, 8, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  text('FoodSaver AI', M + 23, 16.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(190, 225, 205);
  text('GESTION CIRCULAR DE ALIMENTOS', M + 23, 22);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  text('REPORTE DE MOVIMIENTOS DE INVENTARIO', W - M, 15.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 225, 205);
  text('Kardex consolidado de entradas y salidas', W - M, 22, { align: 'right' });
  doc.setFontSize(8);
  text(`N° ${data.reportNumber}`, W - M, 28, { align: 'right' });

  // Tarjeta de datos del reporte
  const infoY = 42;
  doc.setDrawColor(...LINE);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.roundedRect(M, infoY, W - 2 * M, 28, 2, 2, 'FD');
  const infoCols = [
    [
      ['N° DE REPORTE', data.reportNumber],
      ['PERIODO', data.periodLabel],
    ],
    [
      ['FECHA Y HORA DE EMISION', fmtDateTime(data.generatedAt)],
      ['SUCURSAL', data.branchLabel],
    ],
    [
      ['ZONA HORARIA', data.timeZone],
      ['MONEDA', 'Soles peruanos (S/)'],
    ],
    [
      ['GENERADO POR', 'Sistema FoodSaver AI'],
      ['ESTADO', 'Emitido - generado automaticamente'],
    ],
  ];
  const colW = (W - 2 * M - 8) / 4;
  infoCols.forEach((col, ci) => {
    const x = M + 4 + ci * colW;
    col.forEach(([label, value], ri) => {
      const y = infoY + 7 + ri * 12;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...MUTED);
      text(label, x, y);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...SLATE);
      const lines = doc.splitTextToSize(pdfSafe(value), colW - 4);
      doc.text(lines.slice(0, 2), x, y + 4.6);
    });
  });

  // Tarjetas de indicadores
  const kpiY = infoY + 28 + 6;
  const cards: { label: string; value: string; sub: string; color: RGB }[] = [
    {
      label: 'MOVIMIENTOS',
      value: String(k.movementCount),
      sub: `${k.entryCount} entradas / ${k.exitCount} salidas / ${k.adjustCount} ajustes`,
      color: DARK,
    },
    { label: 'VALOR DE ENTRADAS', value: fmtMoney(k.entriesAmount), sub: 'a precio de lista', color: EMERALD },
    { label: 'VALOR DE SALIDAS', value: fmtMoney(k.exitsAmount), sub: 'ventas y retiros', color: RED },
    { label: 'LOTES ACTIVOS', value: String(k.activeLots), sub: `${k.lotsWithMovement} con movimiento`, color: DARK },
    { label: 'VALOR DEL INVENTARIO', value: fmtMoney(k.inventoryValue), sub: 'al momento de la emision', color: GREEN },
  ];
  const gap = 4;
  const cw = (W - 2 * M - gap * (cards.length - 1)) / cards.length;
  cards.forEach((c, i) => {
    const x = M + i * (cw + gap);
    doc.setFillColor(...SOFT);
    doc.setDrawColor(...LINE);
    doc.roundedRect(x, kpiY, cw, 25, 2, 2, 'FD');
    doc.setFillColor(...c.color);
    doc.roundedRect(x, kpiY, 1.8, 25, 0.9, 0.9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    text(c.label, x + 5, kpiY + 6.5);
    doc.setFontSize(14);
    doc.setTextColor(...c.color);
    text(c.value, x + 5, kpiY + 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    text(c.sub, x + 5, kpiY + 21);
  });

  // 1. Resumen por unidad de medida
  const unitTitleY = kpiY + 25 + 12;
  section('1. Resumen por unidad de medida', unitTitleY);
  (doc as any).autoTable({
    ...tableBase,
    startY: unitTitleY + 3.5,
    head: [['Unidad', 'Saldo inicial', 'Entradas', 'Salidas', 'Ajustes (neto)', 'Saldo final']],
    body: data.byUnit.length
      ? data.byUnit.map((u) => [
          u.unit,
          fmtQty(u.opening),
          fmtQty(u.entries),
          fmtQty(u.exits),
          u.adjustments > 0 ? `+${fmtQty(u.adjustments)}` : fmtQty(u.adjustments),
          fmtQty(u.closing),
        ])
      : [['Sin datos', '', '', '', '', '']],
    columnStyles: {
      0: { halign: 'left', fontStyle: 'bold' },
      1: { halign: 'right' },
      2: { halign: 'right', textColor: EMERALD },
      3: { halign: 'right', textColor: RED },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  text(
    'Las cantidades se expresan en la unidad propia de cada producto; no se suman unidades distintas entre si.',
    M,
    (doc as any).lastAutoTable.finalY + 5
  );

  // ── 2. Kardex ──
  newPage();
  section('2. Detalle de movimientos (Kardex)', 22);
  const kardexHead = [
    'N°',
    'Fecha',
    'Hora',
    'Tipo',
    'Concepto',
    'Lote / SKU',
    'Producto / Sucursal',
    'Entrada',
    'Salida',
    'Saldo lote',
    'Unid.',
    'P. lista (S/)',
    'Desc.',
    'Importe (S/)',
  ];
  const kardexBody = data.rows.map((r) => [
    String(r.n),
    r.dateKnown ? fmtDate(r.ts) : 's/f',
    r.timeKnown ? fmtTime(r.ts) : '-',
    KIND_LABEL[r.kind],
    r.note ? `${r.concept}\n${r.note}` : r.concept,
    `${r.batchNumber}\n${r.sku}`,
    `${r.productName}\n${r.branch}`,
    r.qtyIn ? fmtQty(r.qtyIn) : '',
    r.qtyOut ? fmtQty(r.qtyOut) : '',
    fmtQty(r.balance),
    r.unit,
    fmtNum(r.unitPrice),
    r.discountPct ? `${r.discountPct}%` : '-',
    r.amount ? fmtNum(r.amount) : '-',
  ]);
  (doc as any).autoTable({
    ...tableBase,
    startY: 26,
    styles: { ...tableBase.styles, fontSize: 6.8, cellPadding: 1.3 },
    head: [kardexHead],
    body: kardexBody.length
      ? kardexBody
      : [['', '', '', '', 'Sin movimientos en el periodo seleccionado.', '', '', '', '', '', '', '', '', '']],
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 17, halign: 'center' },
      2: { cellWidth: 14, halign: 'center' },
      3: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 45 },
      5: { cellWidth: 27 },
      6: { cellWidth: 46 },
      7: { cellWidth: 14, halign: 'right', fontStyle: 'bold', textColor: EMERALD },
      8: { cellWidth: 14, halign: 'right', fontStyle: 'bold', textColor: RED },
      9: { cellWidth: 15, halign: 'right' },
      10: { cellWidth: 13, halign: 'center' },
      11: { cellWidth: 15, halign: 'right' },
      12: { cellWidth: 10, halign: 'center' },
      13: { cellWidth: 19, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (d: any) => {
      if (d.section !== 'body' || d.column.index !== 3) return;
      const row = data.rows[d.row.index];
      if (!row) return;
      d.cell.styles.textColor =
        row.kind === 'entrada' ? EMERALD : row.kind === 'salida' ? RED : row.kind === 'ajuste' ? AMBER : MUTED;
    },
  });

  // ── 3. Resumen por producto ──
  let y = (doc as any).lastAutoTable.finalY + 12;
  if (y > H - 50) {
    newPage();
    y = 22;
  }
  section('3. Resumen por producto', y);
  (doc as any).autoTable({
    ...tableBase,
    startY: y + 3.5,
    head: [['Producto', 'Unid.', 'Lotes', 'Entradas', 'Salidas', 'Ajustes', 'Stock actual', 'Valor actual (S/)']],
    body: data.byProduct.length
      ? data.byProduct.map((p) => [
          p.product,
          p.unit,
          String(p.lots),
          fmtQty(p.entries),
          fmtQty(p.exits),
          p.adjustments > 0 ? `+${fmtQty(p.adjustments)}` : fmtQty(p.adjustments),
          fmtQty(p.stock),
          fmtNum(p.value),
        ])
      : [['Sin datos', '', '', '', '', '', '', '']],
    columnStyles: {
      0: { halign: 'left', cellWidth: 98 },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', textColor: EMERALD },
      4: { halign: 'right', textColor: RED },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
    foot: [['TOTAL VALOR DEL INVENTARIO', '', '', '', '', '', '', fmtNum(k.inventoryValue)]],
    footStyles: { fillColor: SOFT, textColor: DARK, fontStyle: 'bold', halign: 'right' },
  });

  // ── 4. Estado actual de lotes ──
  y = (doc as any).lastAutoTable.finalY + 12;
  if (y > H - 50) {
    newPage();
    y = 22;
  }
  section('4. Estado actual de los lotes', y);
  (doc as any).autoTable({
    ...tableBase,
    startY: y + 3.5,
    styles: { ...tableBase.styles, fontSize: 7, cellPadding: 1.4 },
    head: [
      ['Lote', 'SKU', 'Producto', 'Sucursal', 'Ingreso', 'Vence', 'Stock inicial', 'Stock actual', 'Unid.', 'Desc.', 'Estado', 'Valor (S/)'],
    ],
    body: data.stock.length
      ? data.stock.map((s) => [
          s.batchNumber,
          s.sku,
          s.productName,
          s.branch,
          s.entryDate.split('-').reverse().join('/'),
          s.expirationDate.split('-').reverse().join('/'),
          fmtQty(s.initialStock),
          fmtQty(s.currentStock),
          s.unit,
          s.discountPct ? `${s.discountPct}%` : '-',
          s.statusLabel,
          fmtNum(s.value),
        ])
      : [['Sin lotes', '', '', '', '', '', '', '', '', '', '', '']],
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 18 },
      2: { cellWidth: 56 },
      3: { cellWidth: 40 },
      4: { cellWidth: 17, halign: 'center' },
      5: { cellWidth: 17, halign: 'center' },
      6: { cellWidth: 15, halign: 'right' },
      7: { cellWidth: 15, halign: 'right', fontStyle: 'bold' },
      8: { cellWidth: 14, halign: 'center' },
      9: { cellWidth: 10, halign: 'center' },
      10: { cellWidth: 24, halign: 'center' },
      11: { cellWidth: 19, halign: 'right', fontStyle: 'bold' },
    },
  });

  // ── Notas y conformidad ──
  y = (doc as any).lastAutoTable.finalY + 12;
  if (y > H - 78) {
    newPage();
    y = 22;
  }
  section('Notas y conformidad', y);
  const notes = [
    'Los importes se valorizan a precio de venta de lista (S/). Las ventas registradas se valorizan con el descuento vigente al momento de la venta; el sistema no registra costo de adquisicion.',
    'Las filas "Ingreso del lote (historico)" resumen el stock con el que se cargo el sistema: llevan fecha de ingreso pero no hora exacta. Las salidas acumuladas previas figuran como "s/f" (sin fecha), valorizadas con el descuento actual del lote.',
    'Los movimientos nuevos (ingresos, ventas, ajustes, retiros y cambios de precio) se registran con la fecha y hora exactas del equipo en que se usa la aplicacion.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE);
  let ny = y + 6;
  notes.forEach((n, i) => {
    const lines = doc.splitTextToSize(`${i + 1}. ${pdfSafe(n)}`, W - 2 * M - 4);
    doc.text(lines, M + 2, ny);
    ny += lines.length * 3.6 + 1.5;
  });

  const sigY = ny + 14;
  const sigW = (W - 2 * M - 2 * 14) / 3;
  ['Elaborado por', 'Revisado por', 'V° B° Responsable de inventarios'].forEach((label, i) => {
    const x = M + i * (sigW + 14);
    doc.setDrawColor(...SLATE);
    doc.setLineWidth(0.3);
    doc.line(x, sigY, x + sigW, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE);
    text(label, x + sigW / 2, sigY + 4.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    text('Nombre, firma y fecha', x + sigW / 2, sigY + 9, { align: 'center' });
  });

  // ── Pie de página en todas las hojas ──
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.3);
    doc.line(M, H - 10, W - M, H - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    text(`FoodSaver AI  |  Reporte N° ${data.reportNumber}`, M, H - 6);
    text(`Emitido el ${fmtDateTime(data.generatedAt)}  |  ${data.timeZone}`, W / 2, H - 6, { align: 'center' });
    text(`Pagina ${p} de ${pages}`, W - M, H - 6, { align: 'right' });
  }

  const filename = `${fileSafe(data.reportNumber)}_Movimientos_de_Inventario.pdf`;
  doc.save(filename);
  return filename;
};

// ─── Excel ──────────────────────────────────────────────────────────────────

/** yyyy-mm-dd -> número de serie de Excel (sin problemas de zona horaria). */
const excelDate = (yyyyMmDd: string): number | string => {
  const [y, m, d] = (yyyyMmDd || '').split('-').map(Number);
  if (!y || !m || !d) return yyyyMmDd || '';
  return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
};

const excelDateOf = (d: Date): number =>
  (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000;

const excelTimeOf = (d: Date): number => (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400;

export const downloadReportXlsx = async (data: ReportData): Promise<string> => {
  await loadScript(XLSX_URL);
  const XLSX = (window as any).XLSX;
  const k = data.kpis;
  const wb = XLSX.utils.book_new();

  const applyFormats = (ws: any, formats: Record<number, string>, firstDataRow: number, lastDataRow: number) => {
    for (let r = firstDataRow; r <= lastDataRow; r++) {
      for (const [col, z] of Object.entries(formats)) {
        const cell = ws[XLSX.utils.encode_cell({ r, c: Number(col) })];
        if (cell && cell.t === 'n') cell.z = z;
      }
    }
  };

  // Hoja 1: Resumen
  const resumen: (string | number)[][] = [
    ['REPORTE DE MOVIMIENTOS DE INVENTARIO'],
    ['FoodSaver AI - Gestión Circular de Alimentos'],
    [],
    ['N° de reporte', data.reportNumber],
    ['Fecha y hora de emisión', fmtDateTime(data.generatedAt)],
    ['Zona horaria', data.timeZone],
    ['Período', data.periodLabel],
    ['Sucursal', data.branchLabel],
    ['Moneda', 'Soles peruanos (S/)'],
    ['Generado por', 'Sistema FoodSaver AI'],
    [],
    ['INDICADORES'],
    ['Movimientos registrados', k.movementCount],
    ['Entradas (registros)', k.entryCount],
    ['Salidas (registros)', k.exitCount],
    ['Ajustes (registros)', k.adjustCount],
    ['Cambios de precio (registros)', k.priceEventCount],
    ['Valor de entradas (S/)', k.entriesAmount],
    ['Valor de salidas (S/)', k.exitsAmount],
    ['Lotes activos', k.activeLots],
    ['Lotes con movimiento', k.lotsWithMovement],
    ['Valor del inventario actual (S/)', k.inventoryValue],
    [],
    ['RESUMEN POR UNIDAD DE MEDIDA'],
    ['Unidad', 'Saldo inicial', 'Entradas', 'Salidas', 'Ajustes (neto)', 'Saldo final'],
    ...data.byUnit.map((u) => [u.unit, u.opening, u.entries, u.exits, u.adjustments, u.closing]),
    [],
    ['Notas'],
    ['Los importes se valorizan a precio de venta de lista (S/); las ventas con el descuento vigente al registrarlas.'],
    ['Las filas históricas resumen el stock con el que se cargó el sistema: llevan fecha de ingreso pero no hora exacta; las salidas previas figuran como "s/f".'],
    ['No se suman unidades de medida distintas entre sí.'],
  ];
  const wsResumen = XLSX.utils.aoa_to_sheet(resumen);
  wsResumen['!cols'] = [{ wch: 38 }, { wch: 46 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');

  // Hoja 2: Movimientos (kardex)
  const movHead = [
    'N°',
    'Código',
    'Fecha',
    'Hora',
    'Tipo',
    'Concepto',
    'Observación',
    'Lote',
    'SKU',
    'Producto',
    'Sucursal',
    'Unidad',
    'Entrada',
    'Salida',
    'Saldo del lote',
    'Precio de lista (S/)',
    'Descuento (%)',
    'Importe (S/)',
    'Origen',
  ];
  const movRows = data.rows.map((r) => [
    r.n,
    r.id,
    r.dateKnown ? excelDateOf(r.ts) : 's/f',
    r.timeKnown ? excelTimeOf(r.ts) : '-',
    KIND_LABEL[r.kind],
    r.concept,
    r.note,
    r.batchNumber,
    r.sku,
    r.productName,
    r.branch,
    r.unit,
    r.qtyIn || '',
    r.qtyOut || '',
    r.balance,
    r.unitPrice,
    r.discountPct,
    r.amount,
    r.source === 'historico' ? 'Histórico' : 'Sistema',
  ]);
  const wsMov = XLSX.utils.aoa_to_sheet([movHead, ...movRows]);
  wsMov['!cols'] = [4, 11, 11, 9, 9, 48, 30, 16, 11, 40, 30, 10, 9, 9, 12, 14, 12, 13, 10].map((wch) => ({ wch }));
  wsMov['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: movRows.length, c: movHead.length - 1 } }) };
  applyFormats(wsMov, { 2: 'dd/mm/yyyy', 3: 'hh:mm:ss', 15: '#,##0.00', 17: '#,##0.00' }, 1, movRows.length);
  XLSX.utils.book_append_sheet(wb, wsMov, 'Movimientos');

  // Hoja 3: Por producto
  const prodHead = ['Producto', 'Unidad', 'Lotes', 'Entradas', 'Salidas', 'Ajustes', 'Stock actual', 'Valor actual (S/)'];
  const prodRows = data.byProduct.map((p) => [p.product, p.unit, p.lots, p.entries, p.exits, p.adjustments, p.stock, p.value]);
  const wsProd = XLSX.utils.aoa_to_sheet([prodHead, ...prodRows, [], ['TOTAL VALOR DEL INVENTARIO', '', '', '', '', '', '', k.inventoryValue]]);
  wsProd['!cols'] = [46, 10, 8, 11, 11, 11, 13, 16].map((wch) => ({ wch }));
  applyFormats(wsProd, { 7: '#,##0.00' }, 1, prodRows.length + 2);
  XLSX.utils.book_append_sheet(wb, wsProd, 'Por producto');

  // Hoja 4: Stock actual por lote
  const stockHead = [
    'Lote',
    'SKU',
    'Producto',
    'Sucursal',
    'Fecha de ingreso',
    'Vencimiento',
    'Stock inicial',
    'Stock actual',
    'Unidad',
    'Precio de lista (S/)',
    'Descuento (%)',
    'Estado',
    'Valor (S/)',
  ];
  const stockRows = data.stock.map((s) => [
    s.batchNumber,
    s.sku,
    s.productName,
    s.branch,
    excelDate(s.entryDate),
    excelDate(s.expirationDate),
    s.initialStock,
    s.currentStock,
    s.unit,
    s.unitPrice,
    s.discountPct,
    s.statusLabel,
    s.value,
  ]);
  const wsStock = XLSX.utils.aoa_to_sheet([stockHead, ...stockRows]);
  wsStock['!cols'] = [16, 11, 40, 30, 15, 13, 12, 12, 10, 16, 13, 17, 12].map((wch) => ({ wch }));
  wsStock['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: stockRows.length, c: stockHead.length - 1 } }) };
  applyFormats(wsStock, { 4: 'dd/mm/yyyy', 5: 'dd/mm/yyyy', 9: '#,##0.00', 12: '#,##0.00' }, 1, stockRows.length);
  XLSX.utils.book_append_sheet(wb, wsStock, 'Stock actual');

  const filename = `${fileSafe(data.reportNumber)}_Movimientos_de_Inventario.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
};
