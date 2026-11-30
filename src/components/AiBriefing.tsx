import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowDownLeft, ArrowUpRight, Pencil, Tag, Radio, Activity, Wallet, AlertTriangle, ShoppingBag } from 'lucide-react';
import { FoodItem, InventoryMovement } from '../types';
import { Insight } from '../Utils/aiInsights';
import { BriefingStory, buildBriefing, describeMovement, timeAgo } from '../Utils/aiBriefing';
import { fmtMoney } from '../Utils/inventoryMovements';
import { AiAvatar } from './AiAvatar';

interface AiBriefingProps {
  items: FoodItem[];
  movements: InventoryMovement[];
  insights: Insight[];
  onAction: (type: NonNullable<BriefingStory['action']>['type'], itemId?: string) => void;
}

// Cuántos movimientos ya había visto el usuario la última vez que abrió el Consultor
// (se recuerda mientras la app siga abierta) para contarle las novedades al volver.
let lastSeenMovements: number | null = null;

// Muestra **negritas** sencillas; tolera un "**" abierto mientras se escribe.
const renderRich = (text: string) =>
  text
    .replace(/\*$/, '')
    .split('**')
    .map((part, i) =>
      i % 2 ? (
        <strong key={i} className="font-bold text-slate-900">
          {part}
        </strong>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );

const TAG_STYLE: Record<string, string> = {
  Urgente: 'bg-red-50 text-red-600 border-red-100',
  'Conviene revisar': 'bg-amber-50 text-amber-700 border-amber-100',
  Oportunidad: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Novedad: 'bg-blue-50 text-blue-700 border-blue-100',
};

const KIND_ICON = {
  entrada: { Icon: ArrowDownLeft, cls: 'bg-emerald-50 text-emerald-600' },
  salida: { Icon: ArrowUpRight, cls: 'bg-blue-50 text-blue-600' },
  ajuste: { Icon: Pencil, cls: 'bg-amber-50 text-amber-600' },
  precio: { Icon: Tag, cls: 'bg-violet-50 text-violet-600' },
} as const;

export const AiBriefing: React.FC<AiBriefingProps> = ({ items, movements, insights, onAction }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const briefing = useMemo(() => buildBriefing(items, movements, insights, now), [items, movements, insights, now]);
  const { kpis } = briefing;

  // Reacción inmediata a lo que el usuario hace (vender, registrar un lote, aplicar un descuento…).
  const [reaction, setReaction] = useState<BriefingStory | null>(null);
  const prevCount = useRef<number>(lastSeenMovements ?? movements.length);
  useEffect(() => {
    if (movements.length > prevCount.current) {
      const fresh = movements.slice(prevCount.current);
      const last = fresh[fresh.length - 1];
      setReaction({
        id: `mov-${last.id}`,
        mood: 'happy',
        tag: 'Novedad',
        text:
          fresh.length === 1
            ? `**¡Anotado!** ${describeMovement(last)}.`
            : `**Mientras no estabas** se registraron **${fresh.length} movimientos**. El último: ${describeMovement(last)}.`,
        action: { type: 'report', label: 'Ver reporte' },
      });
    }
    prevCount.current = movements.length;
    lastSeenMovements = movements.length;
  }, [movements]);
  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => setReaction(null), 9000);
    return () => clearTimeout(t);
  }, [reaction]);

  // Rotación de mensajes con efecto de escritura.
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [poke, setPoke] = useState(0);
  const stories = briefing.stories;
  const story = reaction ?? stories[Math.min(idx, stories.length - 1)];
  const [shown, setShown] = useState(0);
  const text = story.text;

  useEffect(() => {
    setShown(0);
    const t = setInterval(() => setShown((s) => (s >= text.length ? s : s + 2)), 18);
    return () => clearInterval(t);
  }, [story.id, text, poke]);

  const done = shown >= text.length;
  useEffect(() => {
    if (!done || paused || reaction) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % stories.length), 6500 + Math.min(text.length * 25, 4000));
    return () => clearTimeout(t);
  }, [done, paused, reaction, stories.length, text.length, idx]);

  const go = (d: number) => {
    setReaction(null);
    setIdx((i) => (i + d + stories.length) % stories.length);
    setPoke((p) => p + 1);
  };

  const mood = story.mood;
  const tagCls = TAG_STYLE[story.tag] ?? 'bg-slate-50 text-slate-600 border-slate-200';
  const healthColor = kpis.health >= 80 ? '#16A34A' : kpis.health >= 55 ? '#D97706' : '#DC2626';
  const circ = 2 * Math.PI * 26;

  const feed = [...movements].reverse().slice(0, 4);

  return (
    <section
      className="relative overflow-hidden bg-white rounded-[2rem] border border-slate-100 shadow-sm"
      aria-label="Asistente Savi: situación del negocio y novedades"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-green-50 via-white to-emerald-50/60 pointer-events-none" />
      <div className="relative grid lg:grid-cols-[1fr_320px]">
        {/* Avatar + mensaje + indicadores */}
        <div className="p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-[auto_1fr] gap-x-3 sm:gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => go(1)}
              title="Toca a Savi para el siguiente mensaje"
              className="sm:row-span-2 self-start shrink-0 cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
            >
              <span className="hidden sm:block">
                <AiAvatar mood={mood} talking={!done} size={132} />
              </span>
              <span className="sm:hidden block">
                <AiAvatar mood={mood} talking={!done} size={84} />
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 self-center sm:self-end min-w-0">
                <span className="text-sm font-bold font-heading text-slate-900">Savi</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                    <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
                  </span>
                  En línea · revisando tu negocio
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${tagCls}`}>{story.tag}</span>
            </div>

            <div
              className="col-span-2 sm:col-span-1 sm:col-start-2 min-w-0"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >

              <div className="relative bg-white border border-slate-200 rounded-3xl rounded-tl-md px-4 sm:px-5 py-3.5 shadow-xs min-h-[104px]" aria-live="polite">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {renderRich(text.slice(0, shown))}
                  {!done && <span className="inline-block w-0.5 h-4 bg-green-600 align-middle ml-0.5 animate-pulse" />}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-3 min-h-[28px]">
                  {done && story.action && (
                    <button
                      type="button"
                      onClick={() => onAction(story.action!.type, story.action!.itemId)}
                      className="px-3.5 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold cursor-pointer shadow-xs shadow-green-500/20"
                    >
                      {story.action.label}
                    </button>
                  )}
                </div>
              </div>

              {/* Navegación entre mensajes */}
              <div className="flex items-center gap-2 mt-2.5">
                <button type="button" onClick={() => go(-1)} aria-label="Mensaje anterior" className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  {stories.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Mensaje ${i + 1}`}
                      onClick={() => {
                        setReaction(null);
                        setIdx(i);
                        setPoke((p) => p + 1);
                      }}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${!reaction && i === idx ? 'w-5 bg-green-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'}`}
                    />
                  ))}
                </div>
                <button type="button" onClick={() => go(1)} aria-label="Mensaje siguiente" className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Situación del negocio */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white/80 border border-slate-100 rounded-2xl p-3.5 flex items-center gap-3">
              <svg width="58" height="58" viewBox="0 0 64 64" className="shrink-0" role="img" aria-label={`Salud del inventario ${kpis.health} de 100`}>
                <circle cx="32" cy="32" r="26" fill="none" stroke="#E2E8F0" strokeWidth="7" />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke={healthColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={`${(kpis.health / 100) * circ} ${circ}`}
                  transform="rotate(-90 32 32)"
                  style={{ transition: 'stroke-dasharray .8s ease, stroke .4s' }}
                />
                <text x="32" y="37" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0F172A">
                  {kpis.health}
                </text>
              </svg>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Salud</p>
                <p className="text-sm font-bold" style={{ color: healthColor }}>{kpis.healthLabel}</p>
              </div>
            </div>
            <Kpi icon={<Wallet className="w-4 h-4" />} tone="text-green-700 bg-green-50" label="Valor en stock" value={fmtMoney(kpis.stockValue)} sub={`${kpis.soldPct}% ya rotado`} />
            <Kpi
              icon={<AlertTriangle className="w-4 h-4" />}
              tone={kpis.atRiskLots ? 'text-red-600 bg-red-50' : 'text-emerald-700 bg-emerald-50'}
              label="En riesgo (72 h)"
              value={fmtMoney(kpis.atRiskValue)}
              sub={kpis.atRiskLots ? `${kpis.atRiskLots} lotes` : 'Sin lotes en riesgo'}
            />
            <Kpi
              icon={<ShoppingBag className="w-4 h-4" />}
              tone="text-blue-700 bg-blue-50"
              label="Hoy"
              value={fmtMoney(kpis.salesToday)}
              sub={`${kpis.movementsToday} movimientos`}
            />
          </div>
        </div>

        {/* Novedades */}
        <aside className="relative border-t lg:border-t-0 lg:border-l border-slate-100 bg-white/60 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-heading text-slate-900">Novedades</h3>
              <p className="text-[11px] text-slate-400">Lo último que pasó en tu inventario</p>
            </div>
          </div>
          {feed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center">
              <Activity className="w-5 h-5 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs text-slate-400 leading-relaxed">
                Cuando registres ventas, lotes o descuentos aparecerán aquí al instante y Savi te lo comentará.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {feed.map((m, i) => {
                const { Icon, cls } = KIND_ICON[m.kind];
                return (
                  <li key={m.id} className={`flex items-start gap-2.5 bg-white border border-slate-100 rounded-2xl p-2.5 ${i === 0 ? 'animate-in fade-in slide-in-from-top-1' : ''}`}>
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${cls}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-700 leading-snug">{describeMovement(m)}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{timeAgo(m.timestamp, now)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
};

const Kpi: React.FC<{ icon: React.ReactNode; tone: string; label: string; value: string; sub: string }> = ({ icon, tone, label, value, sub }) => (
  <div className="bg-white/80 border border-slate-100 rounded-2xl p-3.5">
    <div className="flex items-center gap-2 mb-1.5">
      <span className={`w-6 h-6 rounded-lg flex items-center justify-center ${tone}`}>{icon}</span>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
    </div>
    <p className="text-base font-bold font-heading text-slate-900 leading-tight">{value}</p>
    <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>
  </div>
);
