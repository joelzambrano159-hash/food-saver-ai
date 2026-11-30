import { FoodItem } from '../types';
import { normalizeProductName } from './productGrouping';
import { fmtMoney, fmtQty, finalUnitPrice } from './inventoryMovements';

// ─────────────────────────────────────────────────────────────────────────────
// Motor de alertas y oportunidades del Consultor IA.
// Lee el inventario EN VIVO (lo que hay ahora en la app) y devuelve avisos
// accionables: vencimientos que se acercan, productos que se están acabando con
// demanda, rubros sin stock, el pico de demanda de la semana, etc.
// Es lógica pura (sin React): cada cambio en el inventario recalcula los avisos.
// ─────────────────────────────────────────────────────────────────────────────

export type InsightSeverity = 'critical' | 'warning' | 'opportunity' | 'info' | 'success';
export type InsightKind = 'expiry' | 'stockout' | 'lowstock' | 'coverage' | 'peak' | 'slow' | 'win';
export type InsightActionType = 'discount' | 'sale' | 'restock' | 'newBatch' | 'viewAlerts' | 'viewPlan';

export interface InsightAction {
  type: InsightActionType;
  label: string;
  primary?: boolean;
}

export interface Insight {
  /** Estable entre recálculos (sirve para recordar "pospuesto" / "resuelto"). */
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  title: string;
  message: string;
  /** Datos concretos en los que se basa el aviso ("¿Por qué lo sugiere?"). */
  why: string[];
  /** Etiqueta corta destacada (cuenta regresiva, % vendido…). */
  chip?: string;
  /** Lote al que apunta la acción (descuento, venta, reposición). */
  itemId?: string;
  /** Dinero que se podría perder si no se actúa (S/). */
  valueAtRisk?: number;
  /** Dinero que se podría ganar si se actúa (S/). */
  opportunity?: number;
  actions: InsightAction[];
  /** Frase que "dice" el usuario al pulsar Preguntar a la IA. */
  question: string;
  /** Respuesta de la IA, redactada con los datos reales del aviso. */
  answer: string;
  priority: number;
}

// Mismo pico que muestra la Predicción de Demanda Semanal del Consultor.
export const DEMAND_PEAK = { day: 'sábado', dayIndex: 6, pct: 46 };

const ALL_CATEGORIES: FoodItem['category'][] = [
  'Frutas y Verduras',
  'Lácteos y Derivados',
  'Carnes y Pescados',
  'Panadería y Pastelería',
  'Platos Preparados',
  'Despensa y Granos',
];

const SEVERITY_WEIGHT: Record<InsightSeverity, number> = { critical: 0, warning: 1, opportunity: 2, info: 3, success: 4 };

export const formatHours = (h: number) => {
  if (h <= 0) return 'menos de 1 h';
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  const rest = h % 24;
  return rest ? `${d} d ${rest} h` : `${d} d`;
};

/** Descuento recomendado según el tiempo que queda de vida útil. */
export const suggestedDiscount = (hours: number) => (hours <= 12 ? 50 : hours <= 36 ? 40 : hours <= 72 ? 25 : 0);

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pct = (n: number) => `${Math.round(n)}%`;

const daysToPeak = (now: Date) => (DEMAND_PEAK.dayIndex - now.getDay() + 7) % 7;
const peakWhen = (d: number) => (d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`);

export const buildInsights = (items: FoodItem[], now: Date = new Date()): Insight[] => {
  const out: Insight[] = [];
  const peakDays = daysToPeak(now);

  const active = items.filter((i) => i.currentStock > 0);

  // 1) Vencimientos próximos ────────────────────────────────────────────────
  for (const it of active) {
    const h = it.hoursUntilExpiry;
    if (h > 72) continue;
    const sd = suggestedDiscount(h);
    const covered = it.currentDiscount >= sd;
    const t = formatHours(h);
    const atRisk = round2(it.currentStock * finalUnitPrice(it));
    const recover = round2(it.currentStock * it.originalPrice * (1 - Math.max(sd, it.currentDiscount) / 100));
    const sold = it.initialStock - it.currentStock;
    const soldPct = it.initialStock > 0 ? (sold / it.initialStock) * 100 : 0;
    const urgent = h <= 12 || it.status === 'critico';

    const severity: InsightSeverity = covered ? (h <= 12 ? 'warning' : 'info') : urgent ? 'critical' : 'warning';

    const actions: InsightAction[] = covered
      ? [{ type: 'sale', label: 'Registrar venta', primary: true }]
      : [
          { type: 'discount', label: `Aplicar descuento (sugerido ${sd}%)`, primary: true },
          { type: 'sale', label: 'Registrar venta' },
        ];
    if (h <= 24) actions.push({ type: 'viewAlerts', label: 'Ver opciones de donación' });

    out.push({
      id: `expiry:${it.id}`,
      kind: 'expiry',
      severity,
      title: covered ? `${it.name} vence en ${t}` : `${it.name} está por vencer`,
      message: covered
        ? `Ya tiene ${it.currentDiscount}% de descuento. Quedan ${fmtQty(it.currentStock)} ${it.unit}: sigue empujándolo o prepara la donación.`
        : `Vence en ${t} y aún quedan ${fmtQty(it.currentStock)} ${it.unit} (${fmtMoney(atRisk)} en juego). Un descuento del ${sd}% ayudaría a que salga a tiempo.`,
      why: [
        `Le quedan ${t} de vida útil.`,
        `Se vendió el ${pct(soldPct)} del lote (${fmtQty(sold)} de ${fmtQty(it.initialStock)} ${it.unit}).`,
        `Descuento actual: ${it.currentDiscount}% · recomendado para este plazo: ${sd}%.`,
        covered
          ? 'El descuento ya es suficiente: lo que falta es que salga a tiempo.'
          : `Con ${sd}% recuperarías cerca de ${fmtMoney(recover)} en lugar de perder el lote.`,
      ],
      chip: t,
      itemId: it.id,
      valueAtRisk: atRisk,
      opportunity: covered ? undefined : recover,
      actions,
      question: `¿Qué hago con ${it.name}? Vence en ${t}.`,
      answer: covered
        ? `${it.name} vence en ${t} y ya tiene ${it.currentDiscount}% de descuento, así que el precio ya no es el problema. Quedan ${fmtQty(it.currentStock)} ${it.unit} (${fmtMoney(atRisk)}). Ponlo visible en el punto de venta${
            h <= 24 ? ' y, si a última hora sigue sin salir, derívalo a donación o a la cocina central antes de que venza.' : '.'
          }`
        : `${it.name} vence en ${t} y todavía tienes ${fmtQty(it.currentStock)} ${it.unit}. Si no se mueve, perderías unos ${fmtMoney(atRisk)}. Te recomiendo un descuento de ${sd}%: así podrías recuperar cerca de ${fmtMoney(recover)}. Si ${
            h <= 24 ? 'en unas horas' : 'mañana'
          } sigue sin salir, lo mejor es donarlo o llevarlo a cocina central. ¿Te abro el descuento?`,
      priority: SEVERITY_WEIGHT[severity] * 1000 + h,
    });
  }

  // 2) Stock bajo / agotado con demanda (por producto) ─────────────────────
  const byProduct = new Map<string, FoodItem[]>();
  for (const it of items) {
    const k = normalizeProductName(it.name);
    byProduct.set(k, [...(byProduct.get(k) ?? []), it]);
  }
  for (const lots of byProduct.values()) {
    const name = lots[0].name;
    const unit = lots[0].unit;
    const stock = lots.reduce((s, l) => s + l.currentStock, 0);
    const initial = lots.reduce((s, l) => s + l.initialStock, 0);
    const sold = Math.max(0, initial - stock);
    if (initial <= 0 || sold <= 0) continue;
    const soldRatio = sold / initial;
    const price = lots[0].originalPrice;
    const restockQty = Math.max(5, Math.round(sold * 0.5));
    const lostSales = round2(restockQty * price);
    // Lote de referencia para reponer: el que tenga más vida útil.
    const base = [...lots].sort((a, b) => b.hoursUntilExpiry - a.hoursUntilExpiry)[0];

    if (stock === 0) {
      out.push({
        id: `stockout:${normalizeProductName(name)}`,
        kind: 'stockout',
        severity: 'warning',
        title: `${name}: sin stock`,
        message: `Se agotó. Se vendió todo lo que ingresó (${fmtQty(sold)} ${unit}) y cada cliente que lo busque ahora se va sin comprarlo. Reponer ~${fmtQty(restockQty)} ${unit} podría representar unos ${fmtMoney(lostSales)}.`,
        why: [
          `Stock actual: 0 ${unit}; se vendió el ${pct(soldRatio * 100)} de lo ingresado.`,
          `Reposición estimada: ${fmtQty(restockQty)} ${unit} (la mitad de lo ya vendido).`,
          `El ${DEMAND_PEAK.day} ${peakWhen(peakDays)} se espera un pico de demanda de +${DEMAND_PEAK.pct}%.`,
        ],
        chip: 'Agotado',
        itemId: base.id,
        opportunity: lostSales,
        actions: [
          { type: 'restock', label: 'Reponer stock', primary: true },
          { type: 'newBatch', label: 'Registrar lote nuevo' },
        ],
        question: `¿Cuánto debería reponer de ${name}?`,
        answer: `${name} está agotado. Vendiste ${fmtQty(sold)} ${unit}, así que hay demanda real. Te sugiero reponer unas ${fmtQty(restockQty)} ${unit} (estimación basada en lo vendido) y tenerlo antes del ${DEMAND_PEAK.day}, que se proyecta +${DEMAND_PEAK.pct}% de demanda. Potencial: ${fmtMoney(lostSales)}.`,
        priority: SEVERITY_WEIGHT.warning * 1000 + 100,
      });
    } else if (stock / initial <= 0.3 && soldRatio >= 0.6) {
      out.push({
        id: `lowstock:${normalizeProductName(name)}`,
        kind: 'lowstock',
        severity: 'opportunity',
        title: `${name}: alta demanda, poco stock`,
        message: `Ya se vendió el ${pct(soldRatio * 100)} y solo quedan ${fmtQty(stock)} ${unit}. Si se acaba antes del ${DEMAND_PEAK.day}, perderás ventas: conviene reponer ~${fmtQty(restockQty)} ${unit}.`,
        why: [
          `Quedan ${fmtQty(stock)} de ${fmtQty(initial)} ${unit} (${pct((stock / initial) * 100)}).`,
          `Rotación alta: se vendió el ${pct(soldRatio * 100)} de lo ingresado.`,
          `El ${DEMAND_PEAK.day} ${peakWhen(peakDays)} se espera un pico de +${DEMAND_PEAK.pct}%.`,
          `Reposición sugerida: ${fmtQty(restockQty)} ${unit} → hasta ${fmtMoney(lostSales)} en ventas.`,
        ],
        chip: `${pct(soldRatio * 100)} vendido`,
        itemId: base.id,
        opportunity: lostSales,
        actions: [
          { type: 'restock', label: 'Reponer stock', primary: true },
          { type: 'viewPlan', label: 'Ver plan de pedidos' },
        ],
        question: `¿Debería reponer ${name}?`,
        answer: `Sí, ${name} se está vendiendo muy bien: ${pct(soldRatio * 100)} del lote ya salió y quedan ${fmtQty(stock)} ${unit}. Con el pico del ${DEMAND_PEAK.day} (+${DEMAND_PEAK.pct}%) te conviene reponer alrededor de ${fmtQty(restockQty)} ${unit}. Es una oportunidad de hasta ${fmtMoney(lostSales)}.`,
        priority: SEVERITY_WEIGHT.opportunity * 1000 + Math.round((stock / initial) * 100),
      });
    }
  }

  // 3) Rubros sin ningún lote activo ────────────────────────────────────────
  for (const cat of ALL_CATEGORIES) {
    if (active.some((i) => i.category === cat)) continue;
    out.push({
      id: `coverage:${cat}`,
      kind: 'coverage',
      severity: 'opportunity',
      title: `Hoy no tienes nada de ${cat}`,
      message: `No hay ningún lote activo en este rubro. Cada cliente que lo busque es una venta que se va a otro lado: registra un lote para cubrirlo.`,
      why: [
        `Lotes activos en "${cat}": 0.`,
        'Un catálogo completo ayuda a que el cliente haga toda su compra contigo.',
      ],
      chip: 'Sin stock',
      actions: [{ type: 'newBatch', label: 'Registrar lote', primary: true }],
      question: `¿Vale la pena tener ${cat} en el inventario?`,
      answer: `Ahora mismo no tienes ningún lote de ${cat}. Sumarlo te permite cubrir compras que hoy se pierden. Empieza con un lote pequeño y vigila su rotación para no generar merma.`,
      priority: SEVERITY_WEIGHT.opportunity * 1000 + 500,
    });
  }

  // 4) Pico de demanda de la semana ─────────────────────────────────────────
  const fast = active
    .filter((i) => i.initialStock > 0 && (i.initialStock - i.currentStock) / i.initialStock >= 0.5)
    .sort((a, b) => (b.initialStock - b.currentStock) / b.initialStock - (a.initialStock - a.currentStock) / a.initialStock)
    .slice(0, 3);
  if (fast.length) {
    out.push({
      id: `peak:${DEMAND_PEAK.day}`,
      kind: 'peak',
      severity: 'opportunity',
      title: `El ${DEMAND_PEAK.day} ${peakWhen(peakDays)} llega el pico de demanda`,
      message: `Se proyecta +${DEMAND_PEAK.pct}% de demanda. Los que más rotan: ${fast.map((f) => `${f.name} (${fmtQty(f.currentStock)} ${f.unit})`).join(', ')}.`,
      why: [
        `Pico proyectado: ${DEMAND_PEAK.day}, +${DEMAND_PEAK.pct}% sobre el promedio semanal.`,
        ...fast.map((f) => `${f.name}: vendido ${pct(((f.initialStock - f.currentStock) / f.initialStock) * 100)}, quedan ${fmtQty(f.currentStock)} ${f.unit}.`),
      ],
      chip: `+${DEMAND_PEAK.pct}%`,
      actions: [{ type: 'viewPlan', label: 'Ver plan de pedidos', primary: true }],
      question: `¿Cómo me preparo para el pico del ${DEMAND_PEAK.day}?`,
      answer: `El ${DEMAND_PEAK.day} ${peakWhen(peakDays)} se proyecta +${DEMAND_PEAK.pct}% de demanda. Asegura stock de lo que más rota: ${fast
        .map((f) => `${f.name} (${fmtQty(f.currentStock)} ${f.unit})`)
        .join(', ')}. Revisa el Plan de Pedidos más abajo para ajustar cantidades por categoría.`,
      priority: SEVERITY_WEIGHT.opportunity * 1000 + 50,
    });
  }

  // 5) Lotes que se mueven lento y todavía tienen margen ────────────────────
  for (const it of active) {
    const h = it.hoursUntilExpiry;
    if (h <= 72 || h > 240 || it.initialStock <= 0) continue;
    const soldRatio = (it.initialStock - it.currentStock) / it.initialStock;
    if (soldRatio >= 0.4 || it.currentStock < 10) continue;
    const t = formatHours(h);
    const value = round2(it.currentStock * finalUnitPrice(it));
    out.push({
      id: `slow:${it.id}`,
      kind: 'slow',
      severity: 'warning',
      title: `${it.name} se está moviendo lento`,
      message: `Solo se vendió el ${pct(soldRatio * 100)} y vence en ${t}. Actúa antes de que se convierta en urgencia: un descuento suave o un combo ayudan.`,
      why: [
        `Vendido: ${pct(soldRatio * 100)} del lote; quedan ${fmtQty(it.currentStock)} ${it.unit} (${fmtMoney(value)}).`,
        `Vence en ${t}.`,
      ],
      chip: `${pct(soldRatio * 100)} vendido`,
      itemId: it.id,
      valueAtRisk: value,
      actions: [
        { type: 'discount', label: 'Aplicar descuento', primary: true },
        { type: 'sale', label: 'Registrar venta' },
      ],
      question: `¿Cómo muevo ${it.name}?`,
      answer: `${it.name} rota más lento de lo esperado (${pct(soldRatio * 100)} vendido) y vence en ${t}. Te recomiendo un descuento suave del 15–20% o armarlo en combo con un producto de alta rotación, antes de que entre en zona crítica.`,
      priority: SEVERITY_WEIGHT.warning * 1000 + 300,
    });
  }

  // 6) Buenas noticias ──────────────────────────────────────────────────────
  const totalInitial = items.reduce((s, i) => s + i.initialStock, 0);
  const totalSold = items.reduce((s, i) => s + Math.max(0, i.initialStock - i.currentStock), 0);
  if (totalInitial > 0 && totalSold > 0) {
    const soldValue = round2(items.reduce((s, i) => s + Math.max(0, i.initialStock - i.currentStock) * finalUnitPrice(i), 0));
    out.push({
      id: 'win:rotation',
      kind: 'win',
      severity: 'success',
      title: `Buen ritmo: ya salió el ${pct((totalSold / totalInitial) * 100)} de lo ingresado`,
      message: `Vas rescatando producto antes de que se pierda: unas ${fmtQty(totalSold)} unidades movidas (≈ ${fmtMoney(soldValue)} a precios actuales).`,
      why: [
        `Ingresado: ${fmtQty(totalInitial)} unidades · vendido/retirado: ${fmtQty(totalSold)}.`,
        'Valorizado a precio de lista con el descuento vigente de cada lote.',
      ],
      chip: pct((totalSold / totalInitial) * 100),
      actions: [],
      question: '¿Cómo voy con la rotación?',
      answer: `Vas bien: ya salió el ${pct((totalSold / totalInitial) * 100)} de lo ingresado (${fmtQty(totalSold)} de ${fmtQty(totalInitial)} unidades), unos ${fmtMoney(soldValue)} a precios actuales. Mantén el foco en los lotes que vencen primero.`,
      priority: SEVERITY_WEIGHT.success * 1000,
    });
  }

  return out.sort((a, b) => a.priority - b.priority);
};

export const isUrgent = (i: Insight) => i.severity === 'critical' || i.severity === 'warning';

// ─── "Pospuesto / resuelto" (se recuerda mientras la pestaña siga abierta) ─────
const DISMISS_KEY = 'foodsaver-ai-dismissed';
export interface DismissState {
  snoozed: string[];
  done: string[];
}

export const loadDismissed = (): DismissState => {
  try {
    const raw = sessionStorage.getItem(DISMISS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { snoozed: Array.isArray(p.snoozed) ? p.snoozed : [], done: Array.isArray(p.done) ? p.done : [] };
    }
  } catch {
    /* sin almacenamiento: funciona igual, solo no se recuerda */
  }
  return { snoozed: [], done: [] };
};

export const saveDismissed = (s: DismissState) => {
  try {
    sessionStorage.setItem(DISMISS_KEY, JSON.stringify(s));
  } catch {
    /* ignorar */
  }
};
