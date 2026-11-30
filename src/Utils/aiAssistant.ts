import { FoodItem } from '../types';
import { fmtMoney, fmtQty, finalUnitPrice } from './inventoryMovements';
import { formatHours, Insight, InsightActionType, suggestedDiscount } from './aiInsights';

// ─────────────────────────────────────────────────────────────────────────────
// Motor local del asistente: entiende preguntas en español sobre el inventario,
// la app, cálculos y conceptos de sostenibilidad, y responde con los datos reales
// de la app — sin necesitar el servidor de IA. Si no entiende la pregunta
// devuelve handled = false para que el chat la derive a Claude (si está conectado).
// ─────────────────────────────────────────────────────────────────────────────

export interface ReplyRow {
  label: string;
  value?: string;
  tone?: 'good' | 'warn' | 'bad' | 'muted';
  /** 0–100: dibuja una barra de progreso bajo la fila. */
  bar?: number;
}

export interface ReplyAction {
  type: InsightActionType | 'report';
  label: string;
  itemId?: string;
  primary?: boolean;
}

export interface AssistantReply {
  handled: boolean;
  text: string;
  rows?: ReplyRow[];
  actions?: ReplyAction[];
  followUps?: string[];
}

export interface AssistantContext {
  items: FoodItem[];
  insights: Insight[];
  /** Movimientos de inventario registrados en esta sesión. */
  movementCount: number;
  now?: Date;
}

/** Tarjetas de inicio del chat (qué se le puede preguntar). */
export const STARTERS: { key: string; title: string; hint: string; question: string }[] = [
  { key: 'summary', title: 'Estado del inventario', hint: 'Resumen de cómo vas hoy', question: '¿Cómo va mi inventario hoy?' },
  { key: 'expiry', title: 'Vencimientos', hint: 'Qué vence primero', question: '¿Qué productos vencen primero?' },
  { key: 'restock', title: 'Qué reponer', hint: 'Faltantes y demanda', question: '¿Qué debería reponer esta semana?' },
  { key: 'discount', title: 'Descuentos', hint: 'Cuánto rebajar', question: '¿Qué descuentos debería aplicar?' },
  { key: 'impact', title: 'Impacto ambiental', hint: 'CO₂ y agua', question: '¿Cuál es mi impacto ambiental?' },
  { key: 'ideas', title: 'Ideas para mermas', hint: 'Dar un segundo uso', question: '¿Qué hago con los productos que no se venden?' },
];

// ─── Utilidades de texto ─────────────────────────────────────────────────────

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP = new Set([
  'con', 'del', 'las', 'los', 'una', 'uno', 'por', 'para', 'que', 'gourmet', 'premium', 'fresco', 'fresca',
  'preparada', 'preparado', 'artesanal', 'ecologico', 'rustico', 'madura', 'maduro', 'curado', 'noruego',
]);

const tokens = (s: string) =>
  norm(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !STOP.has(t) && !/^\d/.test(t));

const tokMatch = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pct = (n: number) => `${Math.round(n)}%`;
const lines = (...l: string[]) => l.join('\n');

// ─── Resolución de productos y categorías ────────────────────────────────────

interface ProductGroup {
  name: string;
  lots: FoodItem[];
}

const groupProducts = (items: FoodItem[]): ProductGroup[] => {
  const map = new Map<string, ProductGroup>();
  for (const it of items) {
    const key = norm(it.name);
    const g = map.get(key);
    if (g) g.lots.push(it);
    else map.set(key, { name: it.name, lots: [it] });
  }
  return [...map.values()];
};

const findProducts = (q: string, items: FoodItem[]): ProductGroup[] => {
  const qt = tokens(q);
  if (!qt.length) return [];
  const scored = groupProducts(items)
    .map((g) => ({ g, score: tokens(g.name).filter((t) => qt.some((x) => tokMatch(x, t))).length }))
    .filter((x) => x.score > 0);
  if (!scored.length) return [];
  const best = Math.max(...scored.map((x) => x.score));
  return scored.filter((x) => x.score === best).map((x) => x.g);
};

const CATEGORY_PATTERNS: { re: RegExp; category: FoodItem['category'] }[] = [
  { re: /lacteo|yogur|leche/, category: 'Lácteos y Derivados' },
  { re: /fruta|verdura|hortaliza/, category: 'Frutas y Verduras' },
  { re: /carne|pescado|pescaderia|carniceria/, category: 'Carnes y Pescados' },
  { re: /panaderia|pasteleria|panificado/, category: 'Panadería y Pastelería' },
  { re: /plato|preparado|listo para/, category: 'Platos Preparados' },
  { re: /despensa|grano|abarrote/, category: 'Despensa y Granos' },
];

const findCategory = (q: string): FoodItem['category'] | null => CATEGORY_PATTERNS.find((c) => c.re.test(q))?.category ?? null;

// ─── Cálculo seguro de expresiones ───────────────────────────────────────────

const parseNum = (s: string) => Number(s.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, ''));

const evalExpr = (src: string): number | null => {
  const s = src.replace(/×|x/gi, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i];
  const num = (): number => {
    const m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
    if (!m) throw new Error('num');
    i += m[0].length;
    return Number(m[0].replace(',', '.'));
  };
  const atom = (): number => {
    if (peek() === '(') {
      i++;
      const v = expr();
      if (peek() !== ')') throw new Error(')');
      i++;
      return v;
    }
    if (peek() === '-') {
      i++;
      return -atom();
    }
    return num();
  };
  const term = (): number => {
    let v = atom();
    while (peek() === '*' || peek() === '/') {
      const op = s[i++];
      const r = atom();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    return i === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
};

const tryMath = (raw: string): AssistantReply | null => {
  const t = raw.toLowerCase();
  const p = /(\d+(?:[.,]\d+)?)\s*%\s*de\s*(\d+(?:[.,]\d+)?)/.exec(t);
  if (p) {
    const a = parseNum(p[1]);
    const b = parseNum(p[2]);
    return { handled: true, text: `El **${p[1]}%** de **${p[2]}** es **${fmtQty(round2((a / 100) * b))}**.`, followUps: ['¿Qué descuentos debería aplicar?'] };
  }
  const m = /[\d(][\d\s.,+\-*/x×÷()]*[\d)]/.exec(t);
  if (m && /[+\-*/x×÷]/.test(m[0].replace(/^-/, '')) && /\d\s*[+\-*/x×÷]\s*[\d(]|[)]\s*[+\-*/x×÷]/.test(m[0])) {
    const v = evalExpr(m[0]);
    if (v !== null) return { handled: true, text: `**${m[0].trim()}** = **${fmtQty(round2(v))}**` };
  }
  return null;
};

// ─── Conocimiento fijo ───────────────────────────────────────────────────────

const GLOSSARY: { re: RegExp; text: string; followUps?: string[] }[] = [
  // ── El negocio FoodSaver AI (datos del Proyecto de Inversión, Grupo 2) ──
  {
    re: /\broi\b|retorno de (la )?inversion|rentabilidad (para|del) (cliente|negocio)|cuanto ahorra|beneficio neto|vale la pena (contratar|pagar)/,
    text: 'Según la estimación del proyecto, el **Plan Profesional** cuesta **S/ 2 388 al año** y deja un **beneficio neto estimado de S/ 28 812** a un negocio que pierde S/ 500 o más al mes por merma. Es una estimación del estudio del grupo, no una garantía: el ahorro real depende de los datos y del uso de cada negocio.',
    followUps: ['¿Cuáles son los planes?'],
  },
  {
    re: /\bplanes\b|plan (basico|profesional|empresarial)|cuanto (cuesta|cobra\w*) (food ?saver|la plataforma|el servicio|la suscripcion|la app|usar|contratar)|precio.*(food ?saver|plataforma|suscripcion|mensual)|suscripcion|mensualidad|tarifas?/,
    text: lines(
      'FoodSaver AI se ofrece en **3 planes mensuales, sin permanencia**:',
      '- **Básico · S/ 99**: hasta 50 productos, 1 usuario, asesor IA con consultas limitadas y soporte por WhatsApp. Para negocios familiares (menús, juguerías, bodegas, puestos de mercado).',
      '- **Profesional · S/ 199**: hasta 500 productos, hasta 5 usuarios, alertas de vencimiento, reportes exportables y asesor IA con tope mensual. Para restaurantes, cafeterías, panaderías y minimarkets.',
      '- **Empresarial · S/ 399**: productos e IA ilimitados, gestión multilocal, predicción por plato y usuarios con roles. Para cadenas, hoteles y supermercados.'
    ),
    followUps: ['¿Cuánto ahorra un negocio con el Plan Profesional?', '¿Quiénes son la competencia?'],
  },
  {
    re: /que (es|hace) (food ?saver|esta (app|aplicacion|plataforma)|la plataforma)|de que (trata|se trata)|para que sirve (food ?saver|la (app|plataforma)|esta)|a que se dedica|explicame (food ?saver|el proyecto|la plataforma)/,
    text: '**FoodSaver AI** es una plataforma SaaS con inteligencia artificial que **predice la demanda y reduce el desperdicio de alimentos** en restaurantes, cafeterías, supermercados, mercados y bodegas del Perú. Junta tus ventas históricas, el inventario, las fechas de vencimiento y la estacionalidad para recomendarte cuánto comprar y qué liquidar antes de que se pierda.',
    followUps: ['¿Cuáles son los planes?', '¿Quiénes son la competencia?'],
  },
  {
    re: /que funciones|funcionalidades|que incluye (la plataforma|food ?saver)|caracteristicas (de la plataforma|del producto)|modulos de/,
    text: lines(
      'Las **6 funciones** del producto:',
      '1. **Dashboard en tiempo real**: inventario, stock y movimientos en un solo lugar.',
      '2. **Predicción de demanda**: la IA proyecta el stock semanal con estacionalidad e historial.',
      '3. **Asesor virtual con IA** (Claude): qué comprar, cuánto y a qué precio liquidar excedentes.',
      '4. **Alertas de vencimiento**: avisos antes de que el producto se convierta en merma.',
      '5. **Simulador de ROI**: cuánto se ahorraría al reducir el desperdicio.',
      '6. **Reportes exportables**: consumo, merma y rotación para auditoría, control interno y sustento tributario.'
    ),
  },
  {
    re: /competenc|competidor|cirkula|winnow|too good|orbisk|panca|en que se diferencia|que (nos )?diferencia|ventaja competitiva|sustitutos?/,
    text: lines(
      'Esto dice el análisis competitivo del proyecto:',
      '- **Cirkula**: es reactivo, vende la comida que ya sobró.',
      '- **Winnow**: mide lo ya desperdiciado, pero no lo previene.',
      '- **Software de inventario tradicional**: ya está posicionado, pero es fragmentado y caro para una MYPE.',
      '- **Excel o cuaderno**: sin alertas ni vínculo contable.',
      '**Nuestra ventaja:** FoodSaver AI es **preventivo** (predice antes de desperdiciar), **integral** (prevenir, gestionar y aprovechar) y **accesible** para la MYPE peruana.'
    ),
    followUps: ['¿Cuáles son los planes?', '¿A quién va dirigido?'],
  },
  {
    re: /a quien (va|esta) dirigid|publico objetivo|mercado objetivo|cliente (objetivo|ideal)|quienes (lo|la) (usan|compran|contratan)|para quien es/,
    text: lines(
      'El proyecto entra por **Lima** y segmenta por sector:',
      '- **Sector A** (Miraflores, San Isidro, Barranco, La Molina, Surco): alta cocina, cadenas y hoteles → **Plan Empresarial**.',
      '- **Sector B** (San Borja, Jesús María, Magdalena, Lince, San Miguel): restaurantes de un local, cafeterías, panaderías y minimarkets → **Plan Profesional**.',
      '- **Sector C** (Los Olivos, San Juan de Lurigancho, San Martín de Porres, Comas): negocios familiares, bodegas y puestos de mercado → **Plan Básico**.'
    ),
    followUps: ['¿Cuáles son los planes?'],
  },
  {
    re: /que problema (resuelve|soluciona)|por que (existe|es necesario|hace falta)|cuanto (se )?desperdicia|cuanto pierde un|encuesta/,
    text: lines(
      'El problema, según la encuesta del grupo a negocios del sector:',
      '- **97%** reporta merma en su negocio.',
      '- **57%** pierde **S/ 500 o más al mes**.',
      '- **53%** compra más de lo que consume.',
      'Por eso las funciones mejor valoradas fueron el simulador de ahorro (97%), el dashboard, la predicción con IA y el asesor con IA (93% cada uno).'
    ),
    followUps: ['¿Cuánto ahorra un negocio con el Plan Profesional?'],
  },
  {
    re: /\bfefo\b|\bpeps\b|primero (en )?(vencer|caducar)/,
    text: '**FEFO** (First Expired, First Out) significa que sale primero lo que vence antes, sin importar cuándo llegó. FoodSaver lo aplica solo: cuando hay varios lotes del mismo producto, la prioridad de rotación la decide la fecha de caducidad.',
  },
  {
    re: /ods 12|ods12|objetivo.*12\.?3|meta 12/,
    text: 'El **ODS 12.3** de la ONU busca reducir a la mitad el desperdicio de alimentos per cápita en la venta minorista y el consumo, y disminuir las pérdidas en la producción y el suministro, para 2030. Tus informes ESG & ODS miden tu avance.',
  },
  {
    re: /economia circular/,
    text: 'La **economía circular** busca mantener los recursos en uso el mayor tiempo posible. En alimentos: vender primero lo que vence antes, dar un segundo uso (cocina, transformación), donar lo que aún es seguro, y como último recurso valorizar la merma (compost o biogás).',
  },
  {
    re: /que es (la |una )?merma|\bmerma\b.*(significa|definicion)|definicion.*merma/,
    text: 'La **merma** es la parte del producto que se pierde antes de venderse: por vencimiento, deterioro, manipulación o exceso de stock. Reducirla mejora tu margen y tu huella ambiental.',
  },
  {
    re: /banco de alimentos|donar|donacion/,
    text: 'Donar a un **banco de alimentos** es la mejor salida para lo que aún es seguro pero no alcanzará a venderse. Coordina con la organización el horario y la cadena de frío, registra lo entregado y revisa la normativa vigente de donación de alimentos en Perú. En la app, las **Alertas de Vencimiento** te muestran qué lotes priorizar.',
    followUps: ['¿Qué productos vencen primero?'],
  },
  {
    re: /kardex/,
    text: 'El **kardex** es el registro cronológico de entradas y salidas de cada producto, con su saldo. En la app lo tienes en **Inventario → Reporte de Movimientos** (PDF o Excel).',
  },
  {
    re: /rotacion de inventario|indice de rotacion|que es la rotacion/,
    text: 'La **rotación** mide qué tan rápido se vende tu inventario: unidades vendidas ÷ stock promedio. Alta rotación = menos riesgo de merma y menos capital detenido. Aquí la ves como "% vendido" de cada lote.',
    followUps: ['¿Qué productos rotan más?'],
  },
  {
    re: /descuento dinamico|precio dinamico/,
    text: 'El **descuento dinámico** baja el precio a medida que se acerca el vencimiento para acelerar la venta. La regla que uso: **50%** si faltan 12 h o menos, **40%** hasta 36 h, **25%** hasta 72 h.',
    followUps: ['¿Qué descuentos debería aplicar?'],
  },
  {
    re: /punto de reorden|stock de seguridad|stock minimo/,
    text: 'El **punto de reorden** es el nivel de stock en el que conviene pedir de nuevo: demanda diaria × plazo de entrega + stock de seguridad. Si lo cruzas hacia abajo, repón antes de quedarte sin producto.',
  },
  {
    re: /que es (el )?abc|analisis abc|clasificacion abc/,
    text: 'El **análisis ABC** clasifica productos por su aporte al valor: A (pocos, ~80% del valor), B (intermedios) y C (muchos, poco valor). Te dice dónde concentrar el control del stock.',
  },
];

const HOWTO: { re: RegExp; text: string; actions?: ReplyAction[] }[] = [
  {
    re: /\bvent(a|as)\b|\bvend(o|er|erlo|iendo)\b/,
    text: lines(
      '**Registrar una venta:**',
      '1. Ve a **Inventario** y ubica el lote.',
      '2. Toca el icono de **carrito** (Registrar venta).',
      '3. Ingresa la cantidad y confirma.',
      'El stock baja solo y queda guardado en el Reporte de Movimientos.'
    ),
  },
  {
    re: /lote|ingres|agreg|registr.*producto|nuevo producto|reponer|reposicion/,
    text: lines(
      '**Registrar un lote nuevo:**',
      '1. **Inventario → Registrar Lote** (arriba a la derecha).',
      '2. Completa nombre, categoría, cantidad, precio y fecha de vencimiento.',
      '**Reponer un producto que ya tienes:** abre el lote con el icono de lápiz y usa la opción de agregar stock; se crea un lote adicional sin tocar el anterior.'
    ),
    actions: [{ type: 'newBatch', label: 'Registrar lote', primary: true }],
  },
  {
    re: /report|descarg|pdf|excel|kardex|movimiento/,
    text: lines(
      '**Descargar el reporte de movimientos:**',
      '1. **Inventario → Reporte de Movimientos**.',
      '2. Elige período y sucursal.',
      '3. Toca **Descargar PDF** o **Descargar Excel**.'
    ),
    actions: [{ type: 'report', label: 'Abrir reporte', primary: true }],
  },
  {
    re: /\bqr\b|etiqueta/,
    text: 'En la tarjeta del lote toca el icono **QR** para ver e imprimir su etiqueta con los datos del lote.',
  },
  {
    re: /descuento|rebaja|oferta/,
    text: lines(
      '**Aplicar un descuento:**',
      '1. En **Inventario**, toca el icono de **%** del lote (o usa el botón "Aplicar descuento" de los avisos del Consultor).',
      '2. Elige 20%, 35%, 50% o 60% y confirma.'
    ),
  },
  {
    re: /edit|corregir|modificar|retirar|eliminar|borrar|baja/,
    text: 'En cada lote: el icono de **lápiz** edita sus datos (stock, precio, fecha) y el de **papelera** lo retira. El retiro queda registrado como salida en el reporte de movimientos.',
  },
  {
    re: /finanz|ratio|roi|esg|informe/,
    text: '**Finanzas** analiza tus estados financieros con ratios (incluye ROE, ROA y ROI); **Informes ESG & ODS** resume tu impacto ambiental y avance hacia el ODS 12.3.',
  },
];

const IDEAS: Record<FoodItem['category'], string[]> = {
  'Frutas y Verduras': ['Mermeladas, compotas o salsas', 'Batidos, jugos o smoothies', 'Fruta deshidratada o congelada en porciones', 'Ensaladas y bowls en cocina central'],
  'Lácteos y Derivados': ['Salsas y gratinados en platos preparados', 'Tablas de degustación o packs con pan y fruta', 'Promoción 2x1 en góndola', 'Yogurt convertido en aderezos, postres o batidos'],
  'Carnes y Pescados': ['Congelado certificado inmediato (si está dentro de su vida útil)', 'Platos listos en cocina central (guisos, tiraditos o ceviche el mismo día)', 'Venta flash en la app antes de las 18:00', 'Porcionado y precocido'],
  'Panadería y Pastelería': ['Pan rallado, tostadas o croutones', 'Budín de pan o torrejas', 'Packs sorpresa "Rescate Verde" al cierre', 'Donación el mismo día'],
  'Platos Preparados': ['Descuento fuerte de cierre', 'Donación el mismo día', 'Cena lista 2x1', 'No recongelar: riesgo sanitario'],
  'Despensa y Granos': ['Packs y combos', 'Venta mayorista B2B', 'Donación (larga vida útil, ideal para bancos de alimentos)'],
};

// ─── Agregados ───────────────────────────────────────────────────────────────

const stockValue = (it: FoodItem) => it.currentStock * finalUnitPrice(it);
const soldRatio = (it: FoodItem) => (it.initialStock > 0 ? (it.initialStock - it.currentStock) / it.initialStock : 0);
const hoursTone = (h: number): ReplyRow['tone'] => (h <= 12 ? 'bad' : h <= 36 ? 'warn' : 'good');

const productCard = (g: ProductGroup): AssistantReply => {
  const lots = [...g.lots].sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry);
  const lead = lots[0];
  const stock = lots.reduce((s, l) => s + l.currentStock, 0);
  const initial = lots.reduce((s, l) => s + l.initialStock, 0);
  const sold = Math.max(0, initial - stock);
  const value = round2(lots.reduce((s, l) => s + stockValue(l), 0));
  const rows: ReplyRow[] = [
    { label: 'Stock actual', value: `${fmtQty(stock)} ${lead.unit}`, tone: stock === 0 ? 'bad' : 'muted' },
    { label: 'Vendido', value: `${fmtQty(sold)} de ${fmtQty(initial)}`, bar: initial ? (sold / initial) * 100 : 0 },
    { label: 'Precio de lista', value: fmtMoney(lead.originalPrice) },
    { label: 'Descuento vigente', value: lead.currentDiscount ? `${lead.currentDiscount}%` : 'Sin descuento' },
    { label: 'Vence en', value: stock ? formatHours(lead.hoursUntilExpiry) : '—', tone: stock ? hoursTone(lead.hoursUntilExpiry) : 'muted' },
    { label: 'Valor en stock', value: fmtMoney(value) },
  ];
  if (lots.length > 1) rows.unshift({ label: 'Lotes activos', value: String(lots.length), tone: 'muted' });
  const actions: ReplyAction[] = [];
  if (stock > 0) {
    actions.push({ type: 'discount', label: 'Aplicar descuento', itemId: lead.id, primary: lead.hoursUntilExpiry <= 72 });
    actions.push({ type: 'sale', label: 'Registrar venta', itemId: lead.id });
  }
  actions.push({ type: 'restock', label: 'Reponer stock', itemId: lead.id });
  const status =
    stock === 0
      ? 'Está **agotado**.'
      : lead.hoursUntilExpiry <= 36
      ? `Ojo: vence en **${formatHours(lead.hoursUntilExpiry)}**.`
      : 'Por ahora está dentro de su vida útil.';
  return {
    handled: true,
    text: `Esto tengo de **${g.name}**. ${status}`,
    rows,
    actions,
    followUps: [`¿Qué descuento le pongo a ${g.name.split(' ').slice(0, 2).join(' ')}?`, '¿Qué otros productos vencen pronto?'],
  };
};

// ─── Motor principal ─────────────────────────────────────────────────────────

export const answerLocal = (raw: string, ctx: AssistantContext): AssistantReply => {
  const q = norm(raw);
  const now = ctx.now ?? new Date();
  const items = ctx.items;
  const active = items.filter((i) => i.currentStock > 0);
  const has = (re: RegExp) => re.test(q);

  // 1) Cálculos
  const math = tryMath(raw);
  if (math) return math;

  // 2) Cortesía
  if (/^(hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hey|holi|que tal)\b/.test(q) && q.split(' ').length <= 5) {
    const urgent = ctx.insights.filter((i) => i.severity === 'critical' || i.severity === 'warning').length;
    return {
      handled: true,
      text: urgent
        ? `¡Hola! Qué gusto verte. Hoy hay **${urgent}** ${urgent === 1 ? 'aviso que merece' : 'avisos que merecen'} tu atención. ¿Empezamos por ahí?`
        : '¡Hola! Todo está tranquilo en tu inventario. ¿En qué te ayudo?',
      followUps: ['¿Qué productos vencen primero?', '¿Cómo va mi inventario hoy?'],
    };
  }
  if (/^(gracias|muchas gracias|genial|perfecto|excelente|ok gracias|vale gracias)\b/.test(q)) {
    return { handled: true, text: '¡De nada! Aquí sigo por si necesitas algo más.', followUps: ['¿Cómo va mi inventario hoy?'] };
  }
  if (has(/que (puedes|sabes) hacer|ayuda|en que me ayudas|para que sirves|que haces|funciones/)) {
    return {
      handled: true,
      text: lines(
        'Puedo ayudarte con:',
        '- **Tu inventario**: stock, precios, vencimientos y valor de cada producto.',
        '- **Decisiones**: qué descuento aplicar, qué reponer y qué se mueve lento.',
        '- **Ideas** para darle segundo uso a lo que no se vende.',
        '- **Impacto ambiental** (CO₂ y agua).',
        '- **La app**: cómo registrar ventas, lotes, reportes y más.',
        '- **Cálculos** rápidos y conceptos (FEFO, ODS 12.3, kardex…).',
        'Con el servidor de IA conectado, también respondo cualquier otra consulta.'
      ),
      followUps: ['¿Cómo va mi inventario hoy?', '¿Qué productos vencen primero?'],
    };
  }

  // 3) Fecha y hora
  if (has(/que hora es|hora actual|que hora/)) {
    return { handled: true, text: `Son las **${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}**.` };
  }
  if (has(/que dia es|fecha de hoy|fecha actual|que fecha|a cuanto estamos/)) {
    return { handled: true, text: `Hoy es **${now.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}**.` };
  }

  // 4) Glosario y "cómo se hace"
  for (const g of GLOSSARY) if (g.re.test(q)) return { handled: true, text: g.text, followUps: g.followUps };
  if (has(/\b(como|donde|que pasos|pasos para|se hace|puedo)\b/)) {
    const h = HOWTO.find((x) => x.re.test(q));
    if (h) return { handled: true, text: h.text, actions: h.actions, followUps: ['¿Cómo va mi inventario hoy?'] };
  }

  // 5) Producto concreto
  const found = findProducts(raw, items);
  const wantsDiscount = has(/descuento|rebaja|oferta|liquidar|bajar (el )?precio|precio.*(poner|bajar)/);
  const wantsIdeas = has(/sobrante|merma|aprovech|receta|cocin|reutiliz|segundo uso|que hago con|no se vende|no se venden|transformar/);

  if (found.length === 1) {
    const g = found[0];
    const lots = g.lots.filter((l) => l.currentStock > 0);
    const lead = [...(lots.length ? lots : g.lots)].sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry)[0];
    if (wantsDiscount && lots.length) {
      const sd = suggestedDiscount(lead.hoursUntilExpiry) || 15;
      const eff = Math.max(sd, lead.currentDiscount);
      const recover = round2(lots.reduce((s, l) => s + l.currentStock * l.originalPrice * (1 - eff / 100), 0));
      const atRisk = round2(lots.reduce((s, l) => s + stockValue(l), 0));
      const covered = lead.currentDiscount >= sd;
      return {
        handled: true,
        text: covered
          ? `**${g.name}** ya tiene **${lead.currentDiscount}%**, que cubre lo recomendado (${sd}%) para su plazo (${formatHours(lead.hoursUntilExpiry)}). Lo que falta es moverlo: dale visibilidad en el punto de venta.`
          : `Para **${g.name}** (vence en ${formatHours(lead.hoursUntilExpiry)}) te recomiendo **${sd}%** de descuento. Pasaría de ${fmtMoney(atRisk)} en juego a recuperar unos **${fmtMoney(recover)}**.`,
        rows: [
          { label: 'Descuento actual', value: `${lead.currentDiscount}%` },
          { label: 'Recomendado', value: `${sd}%`, tone: covered ? 'good' : 'warn' },
          { label: 'Recuperación estimada', value: fmtMoney(recover), tone: 'good' },
        ],
        actions: [
          { type: 'discount', label: covered ? 'Cambiar descuento' : `Aplicar descuento`, itemId: lead.id, primary: !covered },
          { type: 'sale', label: 'Registrar venta', itemId: lead.id, primary: covered },
        ],
        followUps: ['¿Qué otros productos vencen pronto?'],
      };
    }
    if (wantsIdeas) {
      const ideas = IDEAS[lead.category];
      return {
        handled: true,
        text: lines(
          `Ideas para **${g.name}** (${lead.category}):`,
          ...ideas.map((i) => `- ${i}`),
          'Respeta siempre la cadena de frío y las normas sanitarias vigentes.'
        ),
        actions: lots.length ? [{ type: 'discount', label: 'Aplicar descuento', itemId: lead.id }] : undefined,
        followUps: [`¿Qué descuento le pongo a ${g.name.split(' ').slice(0, 2).join(' ')}?`],
      };
    }
    return productCard(g);
  }
  if (found.length > 1 && found.length <= 4 && (wantsDiscount || has(/cuant|stock|queda|precio|hay |tengo|vence|informacion|lote/))) {
    return {
      handled: true,
      text: 'Encontré varios productos que coinciden. ¿Cuál te interesa?',
      followUps: found.map((f) => `Stock de ${f.name}`),
    };
  }

  // 6) Categoría
  const cat = findCategory(q);
  if (cat && !wantsIdeas && !wantsDiscount) {
    const lots = items.filter((i) => i.category === cat);
    if (!lots.length || !lots.some((l) => l.currentStock > 0)) {
      return {
        handled: true,
        text: `Hoy no tienes lotes activos de **${cat}**. Es una oportunidad: cada cliente que lo busque se va sin comprarlo.`,
        actions: [{ type: 'newBatch', label: 'Registrar lote', primary: true }],
      };
    }
    return {
      handled: true,
      text: `En **${cat}** tienes ${lots.filter((l) => l.currentStock > 0).length} ${lots.length === 1 ? 'lote' : 'lotes'} activos con un valor de **${fmtMoney(round2(lots.reduce((s, l) => s + stockValue(l), 0)))}**.`,
      rows: lots
        .sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry)
        .map((l) => ({
          label: l.name,
          value: `${fmtQty(l.currentStock)} ${l.unit} · ${l.currentStock ? formatHours(l.hoursUntilExpiry) : 'agotado'}`,
          tone: l.currentStock ? hoursTone(l.hoursUntilExpiry) : 'bad',
        })),
      followUps: [`¿Qué hago con los sobrantes de ${cat}?`],
    };
  }
  if (cat && wantsIdeas) {
    return {
      handled: true,
      text: lines(`Ideas para **${cat}**:`, ...IDEAS[cat].map((i) => `- ${i}`), 'Respeta siempre la cadena de frío y las normas sanitarias vigentes.'),
    };
  }

  // 7) Reporte / movimientos
  if (has(/movimiento|kardex|historial|reporte|registro de (entradas|salidas)/)) {
    return {
      handled: true,
      text: ctx.movementCount
        ? `Llevas **${ctx.movementCount}** ${ctx.movementCount === 1 ? 'movimiento registrado' : 'movimientos registrados'} desde que abriste la app (ventas, ingresos, ajustes, retiros). Puedes descargar el reporte completo con fecha y hora.`
        : 'Aún no hay movimientos nuevos en esta sesión (ventas, ingresos, ajustes). Igual puedes descargar el reporte: incluye el historial inicial de los lotes.',
      actions: [{ type: 'report', label: 'Abrir reporte de movimientos', primary: true }],
    };
  }

  // 8) Vencimientos
  if (has(/venc|caduc|por vencer|urgente|riesgo|expira|se (me )?vence|critico|alerta/)) {
    const list = [...active].sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry).filter((i) => i.hoursUntilExpiry <= 72);
    if (!list.length) {
      return { handled: true, text: 'Buenas noticias: no tienes lotes que venzan en las próximas 72 horas.', followUps: ['¿Cómo va mi inventario hoy?'] };
    }
    const atRisk = round2(list.reduce((s, l) => s + stockValue(l), 0));
    const lead = list[0];
    return {
      handled: true,
      text: `Tienes **${list.length}** ${list.length === 1 ? 'lote' : 'lotes'} que vencen en menos de 72 h, con **${fmtMoney(atRisk)}** en juego. El primero es **${lead.name}** (${formatHours(lead.hoursUntilExpiry)}).`,
      rows: list.slice(0, 6).map((l) => ({
        label: l.name,
        value: `${formatHours(l.hoursUntilExpiry)} · ${fmtQty(l.currentStock)} ${l.unit}`,
        tone: hoursTone(l.hoursUntilExpiry),
      })),
      actions: [
        { type: 'discount', label: `Descuento a ${lead.name.split(' ').slice(0, 2).join(' ')}`, itemId: lead.id, primary: true },
        { type: 'viewAlerts', label: 'Ver alertas de vencimiento' },
      ],
      followUps: ['¿Qué descuentos debería aplicar?', '¿Qué hago con los productos que no se venden?'],
    };
  }

  // 9) Descuentos (general)
  if (wantsDiscount) {
    const pend = active
      .filter((i) => i.hoursUntilExpiry <= 72)
      .map((i) => ({ i, sd: suggestedDiscount(i.hoursUntilExpiry) }))
      .filter((x) => x.i.currentDiscount < x.sd)
      .sort((a, b) => a.i.hoursUntilExpiry - b.i.hoursUntilExpiry);
    if (!pend.length) {
      return {
        handled: true,
        text: 'Tus descuentos están al día: todos los lotes próximos a vencer ya tienen el descuento recomendado. Mi regla: **50%** si faltan ≤12 h, **40%** ≤36 h, **25%** ≤72 h.',
      };
    }
    return {
      handled: true,
      text: `Estos lotes necesitan más descuento según su plazo (regla: **50%** ≤12 h, **40%** ≤36 h, **25%** ≤72 h):`,
      rows: pend.slice(0, 6).map(({ i, sd }) => ({
        label: i.name,
        value: `${i.currentDiscount}% → ${sd}% · ${formatHours(i.hoursUntilExpiry)}`,
        tone: hoursTone(i.hoursUntilExpiry),
      })),
      actions: [{ type: 'discount', label: `Aplicar a ${pend[0].i.name.split(' ').slice(0, 2).join(' ')}`, itemId: pend[0].i.id, primary: true }],
      followUps: ['¿Qué productos vencen primero?'],
    };
  }

  // 10) Reposición / faltantes / demanda
  if (has(/repon|comprar|pedir|pedido|abastec|faltante|agotad|\bfalta\w*|se acaba|se esta acabando|demanda|\bpico\b|que compro/)) {
    const rel = ctx.insights.filter((i) => i.kind === 'stockout' || i.kind === 'lowstock' || i.kind === 'coverage' || i.kind === 'peak');
    if (!rel.length) {
      return { handled: true, text: 'Por ahora nada urgente por reponer: no hay productos agotados ni con alta demanda y poco stock.', actions: [{ type: 'viewPlan', label: 'Ver plan de pedidos' }] };
    }
    const first = rel.find((r) => r.itemId);
    return {
      handled: true,
      text: `Esto es lo que yo repondría o cubriría primero:`,
      rows: rel.slice(0, 6).map((r) => ({ label: r.title, value: r.chip, tone: r.severity === 'warning' ? 'warn' : 'good' })),
      actions: [
        ...(first ? [{ type: 'restock' as const, label: 'Reponer stock', itemId: first.itemId, primary: true }] : []),
        { type: 'viewPlan', label: 'Ver plan de pedidos' },
      ],
      followUps: ['¿Cuánto vale mi inventario?'],
    };
  }

  // 11) Ventas / rotación
  if (has(/\b(rota|rotan|rotacion)\b|\bvend\w*|\bventas?\b|mejor|\btop\b|lento|se mueve|\bsalidas?\b|\bsalen\b|populares?|demandad\w*|mas (se )?(compra|lleva)|menos (se )?(compra|lleva)/)) {
    const ranked = items.filter((i) => i.initialStock > 0).map((i) => ({ i, r: soldRatio(i) })).sort((a, b) => b.r - a.r);
    if (!ranked.length) return { handled: true, text: 'Todavía no hay datos de ventas para analizar.' };
    const slow = [...ranked].reverse().slice(0, 2);
    const unitsSold = (i: FoodItem) => Math.max(0, i.initialStock - i.currentStock);
    const wantsLeast = has(/menos|peor|lento|no se vende|no sale|poca salida|menor/);
    const lead = wantsLeast ? slow[0] : ranked[0];
    const rowsSrc = wantsLeast ? [...ranked].reverse() : ranked;
    return {
      handled: true,
      text: wantsLeast
        ? `El producto con **menos salida** es **${lead.i.name}**: se vendieron ${fmtQty(unitsSold(lead.i))} ${lead.i.unit} de ${fmtQty(lead.i.initialStock)} (${pct(lead.r * 100)}). Conviene ponerle un descuento o darle visibilidad antes de que venza.`
        : `El producto con **más salida** es **${lead.i.name}**: se vendieron ${fmtQty(unitsSold(lead.i))} ${lead.i.unit} de ${fmtQty(lead.i.initialStock)} (${pct(lead.r * 100)}). Lo más lento es **${slow[0].i.name}** (${pct(slow[0].r * 100)}).`,
      rows: rowsSrc.slice(0, 5).map(({ i, r }) => ({
        label: i.name,
        value: `${fmtQty(unitsSold(i))} ${i.unit} · ${pct(r * 100)}`,
        bar: r * 100,
        tone: r >= 0.6 ? 'good' : r < 0.4 ? 'warn' : 'muted',
      })),
      actions: wantsLeast ? [{ type: 'discount', label: 'Aplicar descuento', itemId: lead.i.id, primary: true }] : undefined,
      followUps: ['¿Qué debería reponer esta semana?', '¿Qué descuentos debería aplicar?'],
    };
  }

  // 12) Valor del inventario
  if (has(/valor|cuanto vale|vale mi|dinero|plata|soles|capital|cuanto tengo/)) {
    const total = round2(active.reduce((s, i) => s + stockValue(i), 0));
    const byCat = new Map<string, number>();
    for (const i of active) byCat.set(i.category, (byCat.get(i.category) ?? 0) + stockValue(i));
    const rows = [...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => ({ label: c, value: fmtMoney(round2(v)), bar: total ? (v / total) * 100 : 0 }));
    return {
      handled: true,
      text: `Tu inventario activo vale **${fmtMoney(total)}** (a precio de venta, con los descuentos vigentes).`,
      rows,
      followUps: ['¿Qué productos vencen primero?'],
    };
  }

  // 13) Impacto ambiental
  if (has(/co2|carbono|agua|huella|ambient|ecolog|ods|sostenib|impacto|clima/)) {
    const savedCo2 = round2(items.reduce((s, i) => s + Math.max(0, i.initialStock - i.currentStock) * i.co2EquivalentKg, 0));
    const savedWater = Math.round(items.reduce((s, i) => s + Math.max(0, i.initialStock - i.currentStock) * i.waterFootprintLiters, 0));
    const riskCo2 = round2(active.filter((i) => i.hoursUntilExpiry <= 72).reduce((s, i) => s + i.currentStock * i.co2EquivalentKg, 0));
    return {
      handled: true,
      text: 'Estimación con los factores de cada lote (por unidad): lo ya vendido evitó desperdicio, y lo que vence pronto aún se puede rescatar.',
      rows: [
        { label: 'CO₂e evitado (ya vendido)', value: `${fmtQty(savedCo2)} kg`, tone: 'good' },
        { label: 'Agua evitada (ya vendido)', value: `${savedWater.toLocaleString('en-US')} L`, tone: 'good' },
        { label: 'CO₂e en riesgo (vence ≤72 h)', value: `${fmtQty(riskCo2)} kg`, tone: riskCo2 ? 'warn' : 'muted' },
      ],
      followUps: ['¿Qué productos vencen primero?', '¿Qué es el ODS 12.3?'],
    };
  }

  // 14) Ideas generales para mermas
  if (wantsIdeas) {
    const top = [...active].filter((i) => i.hoursUntilExpiry <= 72).sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry)[0];
    if (top) {
      return {
        handled: true,
        text: lines(
          `Empieza por lo más urgente: **${top.name}** (${formatHours(top.hoursUntilExpiry)}). Ideas para ${top.category}:`,
          ...IDEAS[top.category].map((i) => `- ${i}`),
          'Respeta siempre la cadena de frío y las normas sanitarias vigentes.'
        ),
        actions: [{ type: 'discount', label: 'Aplicar descuento', itemId: top.id, primary: true }],
        followUps: ['¿Qué descuentos debería aplicar?'],
      };
    }
    return {
      handled: true,
      text: 'Ahora no hay lotes en riesgo. Cuando haya, te propongo cómo darles segundo uso: cocina central, transformación, donación o descuento.',
    };
  }

  // 15) Resumen general
  if (has(/resumen|inventario|como voy|como va|estado|panorama|situacion|que tengo|dashboard|hoy|novedad/)) {
    const total = round2(active.reduce((s, i) => s + stockValue(i), 0));
    const d24 = active.filter((i) => i.hoursUntilExpiry <= 24).length;
    const d72 = active.filter((i) => i.hoursUntilExpiry <= 72).length;
    const out = items.filter((i) => i.currentStock === 0).length;
    const ini = items.reduce((s, i) => s + i.initialStock, 0);
    const sold = items.reduce((s, i) => s + Math.max(0, i.initialStock - i.currentStock), 0);
    const urgent = ctx.insights.filter((i) => i.severity === 'critical' || i.severity === 'warning').length;
    return {
      handled: true,
      text: urgent
        ? `Así va tu inventario. Hay **${urgent}** ${urgent === 1 ? 'aviso' : 'avisos'} que merecen atención hoy.`
        : 'Así va tu inventario: todo bajo control por ahora.',
      rows: [
        { label: 'Lotes activos', value: String(active.length) },
        { label: 'Valor del inventario', value: fmtMoney(total) },
        { label: 'Vencen en ≤24 h', value: String(d24), tone: d24 ? 'bad' : 'good' },
        { label: 'Vencen en ≤72 h', value: String(d72), tone: d72 ? 'warn' : 'good' },
        { label: 'Lotes agotados', value: String(out), tone: out ? 'warn' : 'good' },
        { label: 'Rotación (vendido)', value: ini ? pct((sold / ini) * 100) : '—', bar: ini ? (sold / ini) * 100 : 0 },
      ],
      actions: d72 ? [{ type: 'viewAlerts', label: 'Ver alertas de vencimiento', primary: true }] : undefined,
      followUps: ['¿Qué productos vencen primero?', '¿Qué debería reponer esta semana?', '¿Cuánto vale mi inventario?'],
    };
  }

  // 8) Disponibilidad de algo que no está registrado ("¿cuánto pollo me queda?")
  if (has(/cuant|queda|quedan|stock|existencia|disponible|\bhay\b|\btengo\b|\btienes\b|\btenemos\b/)) {
    const FILLER = new Set([
      'cuanto', 'cuantos', 'cuantas', 'queda', 'quedan', 'quedo', 'stock', 'existencias', 'existencia', 'hay', 'tengo',
      'tienes', 'tiene', 'tenemos', 'disponible', 'disponibles', 'inventario', 'todavia', 'aun', 'hoy', 'ahora',
      'unidades', 'unidad', 'lotes', 'lote', 'producto', 'productos', 'algo', 'tipo', 'favor', 'dime', 'dame', 'puedes',
      'saber', 'ver', 'revisa', 'revisar', 'consultar', 'como', 'estamos', 'estoy', 'andamos', 'mis', 'nos', 'les',
    ]);
    const subject = tokens(raw).filter((t) => !FILLER.has(t));
    const TOPIC = /valor|total|bajo|poco|vence|vencer|venc|semana|repon|pedir|compr|venta|vendi|descuento|alert|riesgo|merma|ahorro|dinero|ganancia/;
    if (subject.length >= 1 && subject.length <= 2 && !subject.some((t) => TOPIC.test(t))) {
      const what = subject.join(' ');
      return {
        handled: true,
        text: lines(
          `No tienes **${what}** registrado en tu inventario, así que ahora mismo no hay nada en stock.`,
          'Si lo acabas de recibir, regístralo como un lote nuevo y desde ahí lo controlo (vencimiento, descuentos y ventas).'
        ),
        actions: [{ type: 'newBatch', label: `Registrar lote de ${what}`, primary: true }],
        followUps: ['¿Cómo va mi inventario hoy?', '¿Qué productos vencen primero?'],
      };
    }
  }

  return { handled: false, text: '' };
};

/** Respuesta cuando la pregunta se sale de lo que el motor local entiende y no hay servidor de IA. */
export const offlineFallback = (): AssistantReply => (
  (import.meta as any).env?.PROD
    ? {
        handled: true,
        text: 'Esa consulta es más abierta de lo que puedo resolver ahora mismo. Con lo que sí te ayudo es con tu inventario, ventas y rotación, vencimientos, descuentos, reposición, impacto ambiental, los planes y la competencia de FoodSaver AI, la app y cálculos. Prueba reformulando la pregunta o toca una de estas opciones.',
        followUps: ['¿Cómo va mi inventario hoy?', '¿Qué productos vencen primero?', '¿Cuáles son los planes?'],
      }
    : offlineFallbackDev()
);

const offlineFallbackDev = (): AssistantReply => ({
  handled: true,
  text: lines(
    'Esa consulta es más abierta de lo que puedo resolver sin la conexión a Claude. Con lo que sí te ayudo ahora mismo es con tu inventario, los vencimientos, descuentos, reposición, impacto ambiental, la app y cálculos.',
    '',
    '**Para activar las respuestas abiertas (cualquier tema):**',
    '1. Copia `.env.example` como `.env` y pon tu `ANTHROPIC_API_KEY`.',
    '2. En otra terminal ejecuta `npm.cmd run server`.'
  ),
  followUps: ['¿Cómo va mi inventario hoy?', '¿Qué productos vencen primero?', '¿Qué puedes hacer?'],
});
