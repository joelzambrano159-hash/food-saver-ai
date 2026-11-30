import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Clock,
  PackageX,
  TrendingUp,
  Store,
  PartyPopper,
  AlertTriangle,
  ChevronDown,
  MessageCircle,
  BellOff,
  Check,
  Undo2,
  Zap,
  CircleCheck,
} from 'lucide-react';
import {
  DismissState,
  Insight,
  InsightAction,
  InsightKind,
  InsightSeverity,
  isUrgent,
  loadDismissed,
  saveDismissed,
} from '../Utils/aiInsights';
import { fmtMoney } from '../Utils/inventoryMovements';

interface AiInsightsPanelProps {
  insights: Insight[];
  onAction: (action: InsightAction, insight: Insight) => void;
  onAsk: (insight: Insight) => void;
}

const KIND_ICON: Record<InsightKind, React.ComponentType<{ className?: string }>> = {
  expiry: Clock,
  stockout: PackageX,
  lowstock: TrendingUp,
  coverage: Store,
  peak: Zap,
  slow: AlertTriangle,
  win: PartyPopper,
};

const SEVERITY_STYLE: Record<
  InsightSeverity,
  { bar: string; icon: string; chip: string; label: string }
> = {
  critical: { bar: 'bg-red-500', icon: 'bg-red-50 text-red-600', chip: 'bg-red-50 text-red-700 border-red-100', label: 'Urgente' },
  warning: { bar: 'bg-orange-400', icon: 'bg-orange-50 text-orange-600', chip: 'bg-orange-50 text-orange-700 border-orange-100', label: 'Atención' },
  opportunity: { bar: 'bg-emerald-500', icon: 'bg-emerald-50 text-emerald-600', chip: 'bg-emerald-50 text-emerald-700 border-emerald-100', label: 'Oportunidad' },
  info: { bar: 'bg-sky-400', icon: 'bg-sky-50 text-sky-600', chip: 'bg-sky-50 text-sky-700 border-sky-100', label: 'En seguimiento' },
  success: { bar: 'bg-green-500', icon: 'bg-green-50 text-green-600', chip: 'bg-green-50 text-green-700 border-green-100', label: 'Buena noticia' },
};

type Filter = 'all' | 'urgent' | 'opportunity';
const VISIBLE_DEFAULT = 5;

// Centro de alertas del Consultor IA: avisos proactivos generados con el inventario
// en vivo, cada uno con acciones de un clic, explicación y opción de preguntarle a la IA.
export const AiInsightsPanel: React.FC<AiInsightsPanelProps> = ({ insights, onAction, onAsk }) => {
  const [dismissed, setDismissed] = useState<DismissState>(loadDismissed);
  const [filter, setFilter] = useState<Filter>('all');
  const [openWhy, setOpenWhy] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [showSnoozed, setShowSnoozed] = useState(false);

  const update = (next: DismissState) => {
    setDismissed(next);
    saveDismissed(next);
  };
  const snooze = (id: string) => update({ ...dismissed, snoozed: [...new Set([...dismissed.snoozed, id])] });
  const markDone = (id: string) => update({ ...dismissed, done: [...new Set([...dismissed.done, id])] });
  const restore = (id: string) =>
    update({ snoozed: dismissed.snoozed.filter((x) => x !== id), done: dismissed.done.filter((x) => x !== id) });

  const pending = useMemo(
    () => insights.filter((i) => !dismissed.snoozed.includes(i.id) && !dismissed.done.includes(i.id)),
    [insights, dismissed]
  );
  const snoozedList = insights.filter((i) => dismissed.snoozed.includes(i.id));

  const urgentCount = pending.filter(isUrgent).length;
  const oppCount = pending.filter((i) => i.severity === 'opportunity').length;
  const atRisk = pending.reduce((s, i) => s + (i.kind === 'expiry' || i.kind === 'slow' ? i.valueAtRisk ?? 0 : 0), 0);
  const upside = pending.reduce((s, i) => s + (i.severity === 'opportunity' || i.kind === 'stockout' ? i.opportunity ?? 0 : 0), 0);

  const filtered = pending.filter((i) =>
    filter === 'all' ? true : filter === 'urgent' ? isUrgent(i) : i.severity === 'opportunity'
  );
  const visible = showAll ? filtered : filtered.slice(0, VISIBLE_DEFAULT);

  const greeting = urgentCount
    ? `Tengo ${urgentCount} ${urgentCount === 1 ? 'aviso que necesita' : 'avisos que necesitan'} tu atención hoy.`
    : oppCount
    ? `Todo bajo control, y encontré ${oppCount} ${oppCount === 1 ? 'oportunidad' : 'oportunidades'} para vender más.`
    : 'Todo en orden por ahora. Te aviso apenas algo cambie.';

  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
      {/* Banner */}
      <div
        className="relative px-6 sm:px-8 py-6 text-white overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #04170f 0%, #0A2E1C 55%, #14532d 100%)' }}
      >
        <div aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-700 flex items-center justify-center shadow-lg ring-1 ring-white/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-heading tracking-tight">Centro de Alertas Inteligentes</h2>
              <p className="text-sm text-emerald-100/80 mt-0.5">Hola, revisé tu inventario ahora mismo. {greeting}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            {[
              { label: 'Urgentes', value: String(urgentCount), cls: urgentCount ? 'text-orange-300' : 'text-white' },
              { label: 'En juego', value: fmtMoney(atRisk), cls: 'text-white' },
              { label: 'Potencial', value: fmtMoney(upside), cls: 'text-emerald-300' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/10 ring-1 ring-white/10 px-3.5 py-2.5 min-w-[5.5rem]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/55">{s.label}</p>
                <p className={`text-base sm:text-lg font-extrabold font-heading tabular-nums ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-4">
        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Todas', n: pending.length },
              { id: 'urgent', label: 'Urgentes', n: urgentCount },
              { id: 'opportunity', label: 'Oportunidades', n: oppCount },
            ] as { id: Filter; label: string; n: number }[]
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFilter(f.id);
                setShowAll(false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[#0C3620] text-white border-[#0C3620]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.label} <span className={filter === f.id ? 'text-emerald-200' : 'text-slate-400'}>{f.n}</span>
            </button>
          ))}
        </div>

        {/* Lista */}
        {visible.length === 0 ? (
          <div className="flex flex-col items-center text-center py-10">
            <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mb-3">
              <CircleCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900">Nada pendiente por aquí</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Cuando un lote se acerque al vencimiento o un producto con demanda se esté acabando, te lo aviso en este panel.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((ins) => {
              const st = SEVERITY_STYLE[ins.severity];
              const Icon = KIND_ICON[ins.kind];
              const open = openWhy === ins.id;
              return (
                <div key={ins.id} className="relative rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm transition-all overflow-hidden">
                  <span className={`absolute left-0 top-0 bottom-0 w-1 ${st.bar}`} />
                  <div className="p-4 sm:p-5 pl-5 sm:pl-6">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${st.icon}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 leading-snug">{ins.title}</h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${st.chip}`}>{st.label}</span>
                          {ins.chip && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">
                              {ins.chip}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed mt-1">{ins.message}</p>

                        <div className="flex flex-wrap items-center gap-2 mt-3.5">
                          {ins.actions.map((a) => (
                            <button
                              key={a.type + a.label}
                              onClick={() => onAction(a, ins)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                a.primary
                                  ? 'bg-green-600 hover:bg-green-700 text-white shadow-xs shadow-green-500/20'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              {a.label}
                            </button>
                          ))}
                          <button
                            onClick={() => onAsk(ins)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 border border-green-100 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> Preguntar a la IA
                          </button>
                          <span className="flex-1" />
                          <button
                            onClick={() => setOpenWhy(open ? null : ins.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            ¿Por qué?
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                          </button>
                          <button
                            onClick={() => snooze(ins.id)}
                            title="Recordármelo después"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <BellOff className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => markDone(ins.id)}
                            title="Marcar como resuelto"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-green-600 hover:bg-green-50 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {open && (
                          <ul className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                            {ins.why.map((w, idx) => (
                              <li key={idx} className="flex gap-2 text-[11px] text-slate-500 leading-relaxed">
                                <span className="mt-1.5 w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                                {w}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filtered.length > VISIBLE_DEFAULT && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            {showAll ? 'Ver menos' : `Ver las ${filtered.length - VISIBLE_DEFAULT} restantes`}
          </button>
        )}

        {(snoozedList.length > 0 || dismissed.done.length > 0) && (
          <div className="pt-3 border-t border-slate-100">
            <button
              onClick={() => setShowSnoozed(!showSnoozed)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {snoozedList.length} pospuestas · {dismissed.done.length} resueltas {showSnoozed ? '▲' : '▼'}
            </button>
            {showSnoozed && (
              <div className="mt-2 space-y-1.5">
                {insights
                  .filter((i) => dismissed.snoozed.includes(i.id) || dismissed.done.includes(i.id))
                  .map((i) => (
                    <div key={i.id} className="flex items-center justify-between gap-3 text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2">
                      <span className="truncate">
                        {dismissed.done.includes(i.id) ? 'Resuelta' : 'Pospuesta'} · {i.title}
                      </span>
                      <button onClick={() => restore(i.id)} className="inline-flex items-center gap-1 font-semibold text-green-700 hover:underline shrink-0 cursor-pointer">
                        <Undo2 className="w-3 h-3" /> Reactivar
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
