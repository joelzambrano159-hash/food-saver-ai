import { FoodItem, InventoryMovement, MovementKind } from '../types';
import { normalizeProductName } from './productGrouping';

// ─────────────────────────────────────────────────────────────────────────────
// Registro de movimientos de inventario (kardex) + armado de los datos del reporte.
// Todo es lógica pura (sin React ni librerías) para poder probarla por separado.
// ─────────────────────────────────────────────────────────────────────────────

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Precio de venta vigente de un lote (precio de lista menos su descuento actual). */
export const finalUnitPrice = (i: { originalPrice: number; currentDiscount: number }) =>
  i.originalPrice * (1 - i.currentDiscount / 100);

interface NewMovementInput {
  kind: MovementKind;
  concept: string;
  /** Variación de stock con signo: positivo entra, negativo sale, 0 si no cambia el stock. */
  delta: number;
  stockBefore: number;
  stockAfter: number;
  /** Descuento aplicado al valorizar el movimiento (ventas); 0 = precio de lista. */
  discountPct?: number;
  note?: string;
}

/** Crea un movimiento con fecha y hora exactas del momento en que se registra. */
export const buildMovement = (
  seq: number,
  item: FoodItem,
  input: NewMovementInput,
  now: Date = new Date()
): InventoryMovement => {
  const discountPct = input.discountPct ?? 0;
  return {
    id: `MOV-${String(seq).padStart(4, '0')}`,
    timestamp: now.toISOString(),
    kind: input.kind,
    concept: input.concept,
    itemId: item.id,
    batchNumber: item.batchNumber,
    sku: item.sku,
    productName: item.name,
    category: item.category,
    branch: item.branch,
    unit: item.unit,
    quantity: input.delta,
    stockBefore: input.stockBefore,
    stockAfter: input.stockAfter,
    unitPrice: item.originalPrice,
    discountPct,
    amount: round2(Math.abs(input.delta) * item.originalPrice * (1 - discountPct / 100)),
    note: input.note,
  };
};

// ─── Formato ────────────────────────────────────────────────────────────────

const pad = (n: number, len = 2) => String(n).padStart(len, '0');

export const fmtDate = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export const fmtTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const fmtDateTime = (d: Date) => `${fmtDate(d)} ${fmtTime(d)}`;

/** 1234.5 -> "1,234.50" (mismo criterio decimal que usa el resto de la app). */
export const fmtNum = (n: number, decimals = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Cantidades: enteras sin decimales, con decimales solo si hacen falta. */
export const fmtQty = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 2 });

export const fmtMoney = (n: number) => `S/ ${fmtNum(n)}`;

export const timeZoneLabel = (d: Date = new Date()) => {
  let tz = 'Hora local';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
  } catch {
    /* sin Intl: usa la etiqueta genérica */
  }
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  return `${tz} (UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)})`;
};

const parseLocalDate = (yyyyMmDd: string): Date => {
  const [y, m, d] = (yyyyMmDd || '').split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const STATUS_LABEL: Record<FoodItem['status'], string> = {
  optimo: 'Óptimo',
  proximo_vencer: 'Próximo a vencer',
  critico: 'Crítico',
  salvado: 'Salvado',
  desperdicio: 'Desperdicio',
};

export const KIND_LABEL: Record<MovementKind, string> = {
  entrada: 'Entrada',
  salida: 'Salida',
  ajuste: 'Ajuste',
  precio: 'Precio',
};

// ─── Datos del reporte ──────────────────────────────────────────────────────

export type ReportPeriod = 'all' | 'today' | '7d' | '30d' | 'custom';

export interface ReportFilters {
  period: ReportPeriod;
  /** yyyy-mm-dd, solo cuando period = 'custom' (vacío = sin límite). */
  from: string;
  to: string;
  /** 'all' o el nombre exacto de la sucursal. */
  branch: string;
}

export interface ReportRow {
  n: number;
  id: string;
  ts: Date;
  /** false en los movimientos históricos previos al sistema (no se conoce el día exacto). */
  dateKnown: boolean;
  /** false cuando solo se conoce la fecha (histórico) y no la hora. */
  timeKnown: boolean;
  kind: MovementKind;
  concept: string;
  batchNumber: string;
  sku: string;
  productName: string;
  branch: string;
  unit: string;
  delta: number;
  qtyIn: number;
  qtyOut: number;
  balance: number;
  unitPrice: number;
  discountPct: number;
  amount: number;
  source: 'sistema' | 'historico';
  note: string;
}

export interface UnitSummary {
  unit: string;
  opening: number;
  entries: number;
  exits: number;
  adjustments: number;
  closing: number;
}

export interface ProductSummary {
  product: string;
  unit: string;
  lots: number;
  entries: number;
  exits: number;
  adjustments: number;
  stock: number;
  value: number;
}

export interface StockRow {
  batchNumber: string;
  sku: string;
  productName: string;
  branch: string;
  entryDate: string;
  expirationDate: string;
  initialStock: number;
  currentStock: number;
  unit: string;
  unitPrice: number;
  discountPct: number;
  statusLabel: string;
  value: number;
}

export interface ReportData {
  generatedAt: Date;
  reportNumber: string;
  timeZone: string;
  periodLabel: string;
  branchLabel: string;
  rows: ReportRow[];
  kpis: {
    movementCount: number;
    entryCount: number;
    exitCount: number;
    adjustCount: number;
    priceEventCount: number;
    entriesAmount: number;
    exitsAmount: number;
    activeLots: number;
    lotsWithMovement: number;
    inventoryValue: number;
  };
  byUnit: UnitSummary[];
  byProduct: ProductSummary[];
  stock: StockRow[];
}

interface BuildInput {
  /** Inventario con el que arrancó la app (lotes ya cargados antes del primer movimiento). */
  openingItems: FoodItem[];
  currentItems: FoodItem[];
  movements: InventoryMovement[];
  filters: ReportFilters;
  now?: Date;
}

type RowDraft = Omit<ReportRow, 'n' | 'qtyIn' | 'qtyOut'>;

const periodRange = (filters: ReportFilters, now: Date): { start: Date | null; end: Date | null; label: string } => {
  switch (filters.period) {
    case 'today': {
      const start = startOfDay(now);
      return { start, end: null, label: `Hoy, ${fmtDate(now)}` };
    }
    case '7d': {
      const start = startOfDay(new Date(now.getTime() - 6 * 86400000));
      return { start, end: null, label: `Últimos 7 días (${fmtDate(start)} al ${fmtDate(now)})` };
    }
    case '30d': {
      const start = startOfDay(new Date(now.getTime() - 29 * 86400000));
      return { start, end: null, label: `Últimos 30 días (${fmtDate(start)} al ${fmtDate(now)})` };
    }
    case 'custom': {
      const start = filters.from ? parseLocalDate(filters.from) : null;
      const end = filters.to
        ? (() => {
            const d = parseLocalDate(filters.to);
            return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
          })()
        : null;
      const a = start ? fmtDate(start) : 'el inicio';
      const b = end ? fmtDate(end) : fmtDate(now);
      return { start, end, label: `Del ${a} al ${b}` };
    }
    default:
      return { start: null, end: null, label: 'Todo el historial' };
  }
};

export const buildReport = ({ openingItems, currentItems, movements, filters, now = new Date() }: BuildInput): ReportData => {
  const inBranch = (branch: string) => filters.branch === 'all' || branch === filters.branch;

  // 1) Todas las filas posibles: histórico previo al sistema + movimientos registrados.
  const drafts: RowDraft[] = [];

  for (const it of openingItems.filter((i) => inBranch(i.branch))) {
    const entryTs = parseLocalDate(it.entryDate);
    drafts.push({
      id: `HIS-${it.batchNumber}-IN`,
      ts: entryTs,
      dateKnown: true,
      timeKnown: false,
      kind: 'entrada',
      concept: 'Ingreso del lote (histórico previo al sistema)',
      batchNumber: it.batchNumber,
      sku: it.sku,
      productName: it.name,
      branch: it.branch,
      unit: it.unit,
      delta: it.initialStock,
      balance: it.initialStock,
      unitPrice: it.originalPrice,
      discountPct: 0,
      amount: round2(it.initialStock * it.originalPrice),
      source: 'historico',
      note: '',
    });
    const soldBefore = it.initialStock - it.currentStock;
    if (soldBefore > 0) {
      drafts.push({
        id: `HIS-${it.batchNumber}-OUT`,
        ts: entryTs,
        dateKnown: false,
        timeKnown: false,
        kind: 'salida',
        concept: 'Salidas acumuladas del lote (previas al sistema, sin fecha exacta)',
        batchNumber: it.batchNumber,
        sku: it.sku,
        productName: it.name,
        branch: it.branch,
        unit: it.unit,
        delta: -soldBefore,
        balance: it.currentStock,
        unitPrice: it.originalPrice,
        discountPct: it.currentDiscount,
        amount: round2(soldBefore * it.originalPrice * (1 - it.currentDiscount / 100)),
        source: 'historico',
        note: '',
      });
    }
  }

  for (const m of movements.filter((x) => inBranch(x.branch))) {
    drafts.push({
      id: m.id,
      ts: new Date(m.timestamp),
      dateKnown: true,
      timeKnown: true,
      kind: m.kind,
      concept: m.concept,
      batchNumber: m.batchNumber,
      sku: m.sku,
      productName: m.productName,
      branch: m.branch,
      unit: m.unit,
      delta: m.quantity,
      balance: m.stockAfter,
      unitPrice: m.unitPrice,
      discountPct: m.discountPct,
      amount: m.amount,
      source: 'sistema',
      note: m.note ?? '',
    });
  }

  // Orden cronológico estable (si empatan, se respeta el orden en que se registraron).
  const sorted = drafts
    .map((r, i) => ({ r, i }))
    .sort((a, b) => a.r.ts.getTime() - b.r.ts.getTime() || a.i - b.i)
    .map((x) => x.r);

  // 2) Período.
  const { start, end, label: periodLabel } = periodRange(filters, now);
  const before = start ? sorted.filter((r) => r.ts.getTime() < start.getTime()) : [];
  const inPeriod = sorted.filter(
    (r) => (!start || r.ts.getTime() >= start.getTime()) && (!end || r.ts.getTime() <= end.getTime())
  );

  const rows: ReportRow[] = inPeriod.map((r, i) => ({
    ...r,
    n: i + 1,
    qtyIn: r.delta > 0 ? r.delta : 0,
    qtyOut: r.delta < 0 ? -r.delta : 0,
  }));

  // 3) Resumen por unidad de medida (no se suman unidades distintas entre sí).
  const unitMap = new Map<string, UnitSummary>();
  const unitOf = (unit: string) => {
    if (!unitMap.has(unit)) unitMap.set(unit, { unit, opening: 0, entries: 0, exits: 0, adjustments: 0, closing: 0 });
    return unitMap.get(unit)!;
  };
  for (const r of before) unitOf(r.unit).opening += r.delta;
  for (const r of rows) {
    const u = unitOf(r.unit);
    if (r.kind === 'entrada') u.entries += r.delta;
    else if (r.kind === 'salida') u.exits += -r.delta;
    else if (r.kind === 'ajuste') u.adjustments += r.delta;
  }
  const byUnit = Array.from(unitMap.values())
    .map((u) => ({ ...u, closing: u.opening + u.entries - u.exits + u.adjustments }))
    .sort((a, b) => a.unit.localeCompare(b.unit, 'es'));

  // 4) Stock actual por lote.
  const stock: StockRow[] = currentItems
    .filter((i) => inBranch(i.branch))
    .map((i) => ({
      batchNumber: i.batchNumber,
      sku: i.sku,
      productName: i.name,
      branch: i.branch,
      entryDate: i.entryDate,
      expirationDate: i.expirationDate,
      initialStock: i.initialStock,
      currentStock: i.currentStock,
      unit: i.unit,
      unitPrice: i.originalPrice,
      discountPct: i.currentDiscount,
      statusLabel: STATUS_LABEL[i.status] ?? i.status,
      value: round2(i.currentStock * finalUnitPrice(i)),
    }))
    .sort(
      (a, b) =>
        a.productName.localeCompare(b.productName, 'es') || a.expirationDate.localeCompare(b.expirationDate)
    );

  // 5) Resumen por producto.
  const prodMap = new Map<string, ProductSummary>();
  const prodOf = (name: string, unit: string) => {
    const key = normalizeProductName(name);
    if (!prodMap.has(key)) {
      prodMap.set(key, { product: name, unit, lots: 0, entries: 0, exits: 0, adjustments: 0, stock: 0, value: 0 });
    }
    return prodMap.get(key)!;
  };
  for (const s of stock) {
    const p = prodOf(s.productName, s.unit);
    p.lots += 1;
    p.stock += s.currentStock;
    p.value = round2(p.value + s.value);
  }
  for (const r of rows) {
    const p = prodOf(r.productName, r.unit);
    if (r.kind === 'entrada') p.entries += r.delta;
    else if (r.kind === 'salida') p.exits += -r.delta;
    else if (r.kind === 'ajuste') p.adjustments += r.delta;
  }
  const byProduct = Array.from(prodMap.values()).sort((a, b) => a.product.localeCompare(b.product, 'es'));

  // 6) Indicadores.
  const stockMoves = rows.filter((r) => r.kind !== 'precio');
  const kpis = {
    movementCount: rows.length,
    entryCount: rows.filter((r) => r.kind === 'entrada').length,
    exitCount: rows.filter((r) => r.kind === 'salida').length,
    adjustCount: rows.filter((r) => r.kind === 'ajuste').length,
    priceEventCount: rows.filter((r) => r.kind === 'precio').length,
    entriesAmount: round2(rows.filter((r) => r.kind === 'entrada').reduce((s, r) => s + r.amount, 0)),
    exitsAmount: round2(rows.filter((r) => r.kind === 'salida').reduce((s, r) => s + r.amount, 0)),
    activeLots: stock.length,
    lotsWithMovement: new Set(stockMoves.map((r) => r.batchNumber)).size,
    inventoryValue: round2(stock.reduce((s, r) => s + r.value, 0)),
  };

  const reportNumber = `RMI-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(
    now.getMinutes()
  )}${pad(now.getSeconds())}`;

  return {
    generatedAt: now,
    reportNumber,
    timeZone: timeZoneLabel(now),
    periodLabel,
    branchLabel: filters.branch === 'all' ? 'Todas las sucursales' : filters.branch,
    rows,
    kpis,
    byUnit,
    byProduct,
    stock,
  };
};
