import { WasteStat } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Informe de Impacto (versión simple del reporte ESG / ODS 12.3).
// Todo sale de los datos mensuales de la app (kg salvados, desperdicio, CO2, ahorro)
// más unas pocas equivalencias para que las cifras se entiendan a simple vista.
// ─────────────────────────────────────────────────────────────────────────────

/** Supuestos de las equivalencias (se muestran en el informe). */
export const ASSUMPTIONS = {
  kgPerServing: 0.4, // 1 ración de comida ≈ 400 g
  litersPerKg: 380, // agua "virtual" que costó producir 1 kg de alimento (promedio del prototipo)
  kgCo2PerTree: 21, // lo que absorbe un árbol adulto en un año
  litersPerPool: 2_500_000, // piscina olímpica
};

export interface ImpactSummary {
  periodLabel: string; // "Mar – Ago"
  months: { month: string; salvadoKg: number; desperdicioKg: number }[];
  rescuedKg: number;
  wastedKg: number;
  usedPct: number; // % de la comida que se aprovechó
  servings: number;
  co2Tons: number;
  trees: number;
  waterLiters: number;
  pools: number;
  moneySaved: number;
  firstWaste: number; // desperdicio del primer mes
  lastWaste: number; // desperdicio del último mes
  wasteReductionPct: number; // cuánto bajó el desperdicio mensual
  goalPct: number; // meta ODS 12.3
  goalMet: boolean;
}

export const buildImpact = (stats: WasteStat[]): ImpactSummary => {
  const rescuedKg = stats.reduce((s, m) => s + m.salvadoKg, 0);
  const wastedKg = stats.reduce((s, m) => s + m.desperdicioKg, 0);
  const co2Kg = stats.reduce((s, m) => s + m.co2EvitadoKg, 0);
  const moneySaved = stats.reduce((s, m) => s + m.ahorroEuros, 0);
  const waterLiters = Math.round(rescuedKg * ASSUMPTIONS.litersPerKg);
  const first = stats[0]?.desperdicioKg ?? 0;
  const last = stats[stats.length - 1]?.desperdicioKg ?? 0;
  const reduction = first > 0 ? ((first - last) / first) * 100 : 0;
  const total = rescuedKg + wastedKg;

  return {
    periodLabel: stats.length ? `${stats[0].month} – ${stats[stats.length - 1].month}` : '—',
    months: stats.map(({ month, salvadoKg, desperdicioKg }) => ({ month, salvadoKg, desperdicioKg })),
    rescuedKg,
    wastedKg,
    usedPct: total > 0 ? (rescuedKg / total) * 100 : 0,
    servings: Math.round(rescuedKg / ASSUMPTIONS.kgPerServing),
    co2Tons: co2Kg / 1000,
    trees: Math.round(co2Kg / ASSUMPTIONS.kgCo2PerTree),
    waterLiters,
    pools: waterLiters / ASSUMPTIONS.litersPerPool,
    moneySaved,
    firstWaste: first,
    lastWaste: last,
    wasteReductionPct: reduction,
    goalPct: 50,
    goalMet: reduction >= 50,
  };
};

export const n0 = (n: number) => Math.round(n).toLocaleString('es-PE');
export const n1 = (n: number) => n.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ─── PDF de una página ───────────────────────────────────────────────────────

const JSPDF_URL = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
let jspdfPromise: Promise<void> | null = null;
const loadJsPdf = (): Promise<void> => {
  if ((window as any).jspdf) return Promise.resolve();
  if (!jspdfPromise) {
    jspdfPromise = new Promise<void>((resolve, reject) => {
      const el = document.createElement('script');
      el.src = JSPDF_URL;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => {
        el.remove();
        jspdfPromise = null;
        reject(new Error('No se pudo descargar la librería del PDF. Revisa tu conexión a internet e inténtalo de nuevo.'));
      };
      document.head.appendChild(el);
    });
  }
  return jspdfPromise;
};

// jsPDF usa fuentes estándar: se limpian los caracteres que no soporta.
const pdfSafe = (s: string) =>
  s
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/₂/g, '2')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^ -~ -ÿ\n]/g, '');

type RGB = [number, number, number];
const DARK: RGB = [12, 54, 32];
const GREEN: RGB = [29, 122, 69];
const SLATE: RGB = [30, 41, 59];
const MUTED: RGB = [100, 116, 139];
const SOFT: RGB = [240, 247, 241];
const LINE: RGB = [226, 232, 240];

export const downloadImpactPdf = async (i: ImpactSummary, branchName: string): Promise<string> => {
  await loadJsPdf();
  const { jsPDF } = (window as any).jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const M = 16;
  const T = (s: string) => pdfSafe(s);

  // Franja superior
  doc.setFillColor(...DARK);
  doc.rect(0, 0, W, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Informe de Impacto', M, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(T(`FoodSaver AI  |  ${branchName}`), M, 24);
  doc.text(T(`Periodo: ${i.periodLabel}  |  Emitido el ${new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })}`), M, 29.5);

  // Frase principal
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const head = doc.splitTextToSize(T(`Rescatamos ${n0(i.rescuedKg)} kg de comida que se iba a desperdiciar.`), W - 2 * M);
  doc.text(head, M, 47);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...MUTED);
  const sub = doc.splitTextToSize(
    T(`De cada 100 kg de comida, ${n0(i.usedPct)} se aprovecharon y solo ${n0(100 - i.usedPct)} se perdieron.`),
    W - 2 * M
  );
  doc.text(sub, M, 47 + head.length * 7 + 1);

  // Tarjetas de impacto (2 x 2)
  const cards = [
    { t: 'COMIDA', big: `${n0(i.servings)} raciones`, s: `Alcanza para dar de comer a ${n0(i.servings)} personas por un dia.` },
    { t: 'CLIMA', big: `${n1(i.co2Tons)} t de CO2`, s: `Evitadas. Es lo que absorben ${n0(i.trees)} arboles en un ano.` },
    { t: 'AGUA', big: `${n1(i.waterLiters / 1_000_000)} millones de litros`, s: `Ahorrados. Equivale a ${n1(i.pools)} piscinas olimpicas.` },
    { t: 'DINERO', big: `S/ ${n0(i.moneySaved)}`, s: 'Recuperados al vender a tiempo, con descuento o donar.' },
  ];
  const cw = (W - 2 * M - 6) / 2;
  const ch = 34;
  let y0 = 68;
  cards.forEach((c, k) => {
    const x = M + (k % 2) * (cw + 6);
    const y = y0 + Math.floor(k / 2) * (ch + 6);
    doc.setFillColor(...SOFT);
    doc.roundedRect(x, y, cw, ch, 3, 3, 'F');
    doc.setTextColor(...GREEN);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(c.t, x + 5, y + 7);
    doc.setTextColor(...SLATE);
    doc.setFontSize(15);
    doc.text(T(c.big), x + 5, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(T(c.s), cw - 10), x + 5, y + 23);
  });

  // Mes a mes
  let y = y0 + 2 * (ch + 6) + 6;
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Mes a mes', M, y);
  y += 5;
  const max = Math.max(...i.months.map((m) => m.salvadoKg), 1);
  const barMax = 90;
  doc.setFontSize(8.5);
  i.months.forEach((m) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE);
    doc.text(T(m.month), M, y + 4);
    doc.setFillColor(...LINE);
    doc.roundedRect(M + 14, y, barMax, 5, 1.5, 1.5, 'F');
    doc.setFillColor(...GREEN);
    doc.roundedRect(M + 14, y, Math.max(2, (m.salvadoKg / max) * barMax), 5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    doc.text(T(`${n0(m.salvadoKg)} kg rescatados  |  ${n0(m.desperdicioKg)} kg perdidos`), M + 14 + barMax + 4, y + 4);
    y += 8;
  });

  // ODS 12.3
  y += 4;
  doc.setFillColor(...DARK);
  doc.roundedRect(M, y, W - 2 * M, 25, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Meta de la ONU (ODS 12.3): reducir a la mitad el desperdicio de comida', M + 6, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const goalTxt = doc.splitTextToSize(
    T(
      `El desperdicio mensual bajo de ${n0(i.firstWaste)} kg a ${n0(i.lastWaste)} kg: una reduccion de ${n0(i.wasteReductionPct)}%. ` +
        (i.goalMet ? 'La meta del 50% ya esta superada.' : 'Todavia falta para llegar al 50%.')
    ),
    W - 2 * M - 12
  );
  doc.text(goalTxt, M + 6, y + 15);
  y += 33;

  // Cómo se calculó
  doc.setTextColor(...MUTED);
  doc.setFontSize(7.5);
  const notes = doc.splitTextToSize(
    T(
      'Como se calculo: los kg rescatados, el desperdicio, el CO2 y el dinero salen de los registros mensuales de la plataforma (datos de ejemplo del prototipo). ' +
        `Equivalencias: 1 racion = ${ASSUMPTIONS.kgPerServing * 1000} g; ${ASSUMPTIONS.litersPerKg} litros de agua por kg de alimento; ` +
        `1 arbol absorbe ${ASSUMPTIONS.kgCo2PerTree} kg de CO2 al ano; 1 piscina olimpica = ${n0(ASSUMPTIONS.litersPerPool)} litros.`
    ),
    W - 2 * M
  );
  doc.text(notes, M, y);

  const filename = `Informe_de_Impacto_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
  return filename;
};
