import { FoodItem, InventoryMovement } from '../types';
import { Insight, InsightActionType, DEMAND_PEAK, formatHours, isUrgent } from './aiInsights';
import { finalUnitPrice, fmtMoney, fmtQty } from './inventoryMovements';

// ─────────────────────────────────────────────────────────────────────────────
// Parte diario del asistente (Savi): convierte el inventario y los movimientos en
// vivo en una "situación del negocio" y una serie de mensajes que el avatar cuenta.
// Lógica pura (sin React).
// ─────────────────────────────────────────────────────────────────────────────

export type AvatarMood = 'idle' | 'happy' | 'alert';

export interface BriefingStory {
  id: string;
  mood: AvatarMood;
  /** Etiqueta corta sobre el mensaje ("Situación", "Urgente", "Novedad"...). */
  tag: string;
  /** Texto con **negritas** simples. */
  text: string;
  action?: { type: InsightActionType | 'report'; label: string; itemId?: string };
}

export interface BriefingKpis {
  health: number; // 0–100
  healthLabel: 'Saludable' | 'Atención' | 'Crítico';
  stockValue: number;
  atRiskValue: number;
  atRiskLots: number;
  soldPct: number; // % del stock inicial ya vendido/rotado
  movementsToday: number;
  salesToday: number; // S/ vendidos hoy
}

export interface Briefing {
  kpis: BriefingKpis;
  stories: BriefingStory[];
  mood: AvatarMood;
}

const isSameDay = (iso: string, now: Date) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
};

export const greeting = (now: Date) => {
  const h = now.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

/** "hace 3 min", "hace 2 h", "ayer"... */
export const timeAgo = (iso: string, now: Date = new Date()) => {
  const s = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  if (s < 45) return 'hace un momento';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
};

/** Frase corta que cuenta un movimiento ("Vendiste 3 bandejas de Fresas · S/ 8.64"). */
export const describeMovement = (m: InventoryMovement) => {
  const q = `${fmtQty(Math.abs(m.quantity))} ${m.unit}`;
  switch (m.kind) {
    case 'salida':
      return m.concept.toLowerCase().includes('venta')
        ? `Venta de ${q} de ${m.productName} · ${fmtMoney(m.amount)}`
        : `${m.concept}: ${q} de ${m.productName}`;
    case 'entrada':
      return `${m.concept}: +${q} de ${m.productName}`;
    case 'ajuste':
      return `${m.concept}: ${m.productName} (${m.quantity >= 0 ? '+' : '−'}${q})`;
    case 'precio':
      return `${m.concept}: ${m.productName}${m.discountPct ? ` · ${m.discountPct}% de descuento` : ''}`;
  }
};

export const buildBriefing = (
  items: FoodItem[],
  movements: InventoryMovement[],
  insights: Insight[],
  now: Date = new Date()
): Briefing => {
  const active = items.filter((i) => i.currentStock > 0 && i.status !== 'desperdicio');
  const stockValue = active.reduce((s, i) => s + i.currentStock * finalUnitPrice(i), 0);

  const risky = active.filter((i) => i.hoursUntilExpiry <= 72);
  const atRiskValue = risky.reduce((s, i) => s + i.currentStock * finalUnitPrice(i), 0);

  // Salud del inventario: cada lote cerca de vencer resta puntos (menos si ya tiene descuento).
  let health = 100;
  for (const i of risky) {
    const base = i.hoursUntilExpiry <= 12 ? 12 : i.hoursUntilExpiry <= 36 ? 8 : 4;
    health -= i.currentDiscount >= 25 ? base / 2 : base;
  }
  health -= items.filter((i) => i.currentStock === 0 && i.initialStock > 0 && i.status !== 'desperdicio').length * 3;
  health = Math.max(20, Math.min(100, Math.round(health)));

  const initial = items.reduce((s, i) => s + i.initialStock, 0);
  const left = items.reduce((s, i) => s + i.currentStock, 0);
  const soldPct = initial > 0 ? Math.max(0, Math.min(100, Math.round(((initial - left) / initial) * 100))) : 0;

  const today = movements.filter((m) => isSameDay(m.timestamp, now));
  const salesToday = today.filter((m) => m.kind === 'salida' && m.concept.toLowerCase().includes('venta')).reduce((s, m) => s + m.amount, 0);

  const kpis: BriefingKpis = {
    health,
    healthLabel: health >= 80 ? 'Saludable' : health >= 55 ? 'Atención' : 'Crítico',
    stockValue,
    atRiskValue,
    atRiskLots: risky.length,
    soldPct,
    movementsToday: today.length,
    salesToday,
  };

  const stories: BriefingStory[] = [];
  const urgent = insights.filter(isUrgent);
  const mood: AvatarMood = urgent.some((i) => i.severity === 'critical') ? 'alert' : 'idle';

  // 1) Situación general
  stories.push({
    id: 'situacion',
    mood: mood === 'alert' ? 'alert' : 'happy',
    tag: 'Situación del negocio',
    text:
      `${greeting(now)}. Tienes **${active.length} lotes con stock** por **${fmtMoney(stockValue)}**. ` +
      (risky.length
        ? `**${risky.length}** vencen en menos de 72 h (**${fmtMoney(atRiskValue)}** en juego). `
        : 'Ninguno vence en las próximas 72 h. ') +
      `Salud del inventario: **${health}/100** (${kpis.healthLabel.toLowerCase()}).`,
  });

  // 2) Lo más urgente, con botón para actuar
  urgent.slice(0, 3).forEach((i) => {
    const a = i.actions.find((x) => x.primary) ?? i.actions[0];
    stories.push({
      id: `ins-${i.id}`,
      mood: 'alert',
      tag: i.severity === 'critical' ? 'Urgente' : 'Conviene revisar',
      text: `**${i.title}.** ${i.message}`,
      action: a ? { type: a.type, label: a.label, itemId: i.itemId } : undefined,
    });
  });

  // 3) Oportunidades
  insights
    .filter((i) => i.severity === 'opportunity')
    .slice(0, 2)
    .forEach((i) => {
      const a = i.actions.find((x) => x.primary) ?? i.actions[0];
      stories.push({
        id: `opp-${i.id}`,
        mood: 'happy',
        tag: 'Oportunidad',
        text: `**${i.title}.** ${i.message}`,
        action: a ? { type: a.type, label: a.label, itemId: i.itemId } : undefined,
      });
    });

  // 4) Movimiento del día
  stories.push(
    today.length
      ? {
          id: 'hoy',
          mood: 'happy',
          tag: 'Hoy',
          text:
            `Hoy llevas **${today.length} movimientos** registrados` +
            (salesToday > 0 ? ` y **${fmtMoney(salesToday)}** vendidos` : '') +
            '. Todo queda anotado con fecha y hora en el reporte descargable.',
          action: { type: 'report', label: 'Ver reporte' },
        }
      : {
          id: 'hoy',
          mood: 'idle',
          tag: 'Hoy',
          text: 'Aún no hay movimientos registrados hoy. Registra una venta o un lote y te lo cuento al instante.',
        }
  );

  // 5) Demanda de la semana
  stories.push({
    id: 'demanda',
    mood: 'idle',
    tag: 'Predicción',
    text: `El pico de demanda de la semana será el **${DEMAND_PEAK.day}** (+${DEMAND_PEAK.pct}% sobre el promedio). Conviene llegar con stock y los lotes más cercanos a vencer a la vista.`,
    action: { type: 'viewPlan', label: 'Ver plan de pedidos' },
  });

  // 6) Dato curioso del lote más próximo a vencer
  const next = [...risky].sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry)[0];
  if (next && !urgent.some((i) => i.itemId === next.id)) {
    stories.push({
      id: `next-${next.id}`,
      mood: 'idle',
      tag: 'Próximo a vencer',
      text: `**${next.name}** vence en **${formatHours(next.hoursUntilExpiry)}**. Quedan ${fmtQty(next.currentStock)} ${next.unit}.`,
      action: { type: 'discount', label: 'Aplicar descuento', itemId: next.id },
    });
  }

  return { kpis, stories, mood };
};
