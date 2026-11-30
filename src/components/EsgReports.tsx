import React, { useMemo, useState } from 'react';
import { Download, Loader2, Utensils, Leaf, Droplet, Wallet, Target, TrendingDown, Info, ChevronDown } from 'lucide-react';
import { Branch, WasteStat } from '../types';
import { ASSUMPTIONS, buildImpact, downloadImpactPdf, n0, n1 } from '../Utils/impactReport';

interface EsgReportsProps {
  selectedBranch: Branch;
  wasteStats: WasteStat[];
}

// Informe de Impacto (ESG & ODS 12.3) en lenguaje simple: qué se logró, qué significa
// en cosas cotidianas y cómo evolucionó. Todo sale de los datos mensuales de la app.
export const EsgReports: React.FC<EsgReportsProps> = ({ selectedBranch, wasteStats }) => {
  const impact = useMemo(() => buildImpact(wasteStats), [wasteStats]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showCalc, setShowCalc] = useState(false);

  const handleDownload = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const file = await downloadImpactPdf(impact, selectedBranch.name);
      setMsg({ ok: true, text: `Listo: se descargó ${file}` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo generar el PDF.' });
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(null), 5000);
    }
  };

  const maxKg = Math.max(...impact.months.map((m) => m.salvadoKg), 1);
  const circ = 2 * Math.PI * 52;

  const cards = [
    {
      Icon: Utensils,
      tone: 'bg-orange-50 text-orange-600',
      label: 'Comida',
      big: `${n0(impact.servings)}`,
      unit: 'raciones',
      text: 'Comida buena que llegó a un plato en vez de terminar en la basura.',
    },
    {
      Icon: Leaf,
      tone: 'bg-emerald-50 text-emerald-600',
      label: 'Clima',
      big: `${n1(impact.co2Tons)}`,
      unit: 'toneladas de CO₂ evitadas',
      text: `Es lo que absorberían unos ${n0(impact.trees)} árboles durante un año.`,
    },
    {
      Icon: Droplet,
      tone: 'bg-blue-50 text-blue-600',
      label: 'Agua',
      big: `${n1(impact.waterLiters / 1_000_000)}`,
      unit: 'millones de litros',
      text: `Producir esa comida costó agua. Equivale a ${n1(impact.pools)} piscinas olímpicas.`,
    },
    {
      Icon: Wallet,
      tone: 'bg-green-50 text-green-700',
      label: 'Dinero',
      big: `S/ ${n0(impact.moneySaved)}`,
      unit: 'recuperados',
      text: 'Lo que se ganó vendiendo a tiempo, con descuento o donando en lugar de botar.',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">Informe de Impacto</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Lo que lograste evitando el desperdicio de comida, explicado en simple · {selectedBranch.name} · {impact.periodLabel}
          </p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <button
            onClick={handleDownload}
            disabled={busy}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-70 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-green-500/20 cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{busy ? 'Generando…' : 'Descargar PDF'}</span>
          </button>
          {msg && <p className={`text-[11px] ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </div>
      </div>

      {/* Resultado principal */}
      <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
        <div className="relative shrink-0">
          <svg width="150" height="150" viewBox="0 0 120 120" role="img" aria-label={`${n0(impact.usedPct)} por ciento de la comida se aprovechó`}>
            <circle cx="60" cy="60" r="52" fill="none" stroke="#E2E8F0" strokeWidth="12" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#1D7A45"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${(impact.usedPct / 100) * circ} ${circ}`}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold font-heading text-slate-900">{n0(impact.usedPct)}%</span>
            <span className="text-[11px] text-slate-400 -mt-0.5">aprovechado</span>
          </div>
        </div>
        <div className="text-center sm:text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-green-700">Resultado del periodo</p>
          <h2 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 mt-1 leading-snug">
            Rescatamos <span className="text-green-700">{n0(impact.rescuedKg)} kg</span> de comida que se iba a desperdiciar.
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            De cada 100 kg de comida, <strong className="text-slate-800">{n0(impact.usedPct)} se aprovecharon</strong> y solo{' '}
            <strong className="text-slate-800">{n0(100 - impact.usedPct)} se perdieron</strong>.
          </p>
        </div>
      </div>

      {/* Qué significa */}
      <div>
        <h2 className="text-base font-bold font-heading text-slate-900 mb-3">¿Qué significa en la vida real?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map(({ Icon, tone, label, big, unit, text }) => (
            <div key={label} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex gap-4">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="text-2xl font-bold font-heading text-slate-900 leading-tight">
                  {big} <span className="text-sm font-semibold text-slate-500">{unit}</span>
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mes a mes */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
        <h2 className="text-base font-bold font-heading text-slate-900">Mes a mes</h2>
        <p className="text-xs text-slate-400 mb-4">Cada mes se rescata más comida y se pierde menos.</p>
        <div className="space-y-2.5">
          {impact.months.map((m) => (
            <div key={m.month} className="flex items-center gap-3">
              <span className="w-9 text-xs font-bold text-slate-600">{m.month}</span>
              <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-600 rounded-full flex items-center justify-end pr-2.5" style={{ width: `${Math.max(14, (m.salvadoKg / maxKg) * 100)}%` }}>
                  <span className="text-[11px] font-bold text-white">{n0(m.salvadoKg)} kg</span>
                </div>
              </div>
              <span className="w-24 text-right text-[11px] text-slate-400">{n0(m.desperdicioKg)} kg perdidos</span>
            </div>
          ))}
        </div>
      </div>

      {/* Meta de la ONU */}
      <div className="bg-gradient-to-br from-green-800 to-green-900 text-white rounded-3xl p-6 sm:p-7">
        <div className="flex items-center gap-2 text-green-200 text-xs font-bold uppercase tracking-wider">
          <Target className="w-4 h-4" /> Meta de la ONU · ODS 12.3
        </div>
        <p className="text-lg sm:text-xl font-bold font-heading mt-2 leading-snug">Reducir a la mitad el desperdicio de comida para 2030.</p>
        <p className="text-sm text-green-100 mt-2 leading-relaxed flex items-start gap-2">
          <TrendingDown className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            Tu desperdicio mensual bajó de <strong>{n0(impact.firstWaste)} kg</strong> a <strong>{n0(impact.lastWaste)} kg</strong>: una reducción de{' '}
            <strong>{n0(impact.wasteReductionPct)}%</strong>. {impact.goalMet ? '¡La meta del 50% ya está superada!' : 'Aún falta para llegar al 50%.'}
          </span>
        </p>
        <div className="mt-4">
          <div className="relative h-3 bg-white/15 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-300 rounded-full" style={{ width: `${Math.min(100, impact.wasteReductionPct)}%` }} />
          </div>
          <div className="relative h-4 mt-1">
            <span className="absolute text-[10px] text-green-200 -translate-x-1/2" style={{ left: `${impact.goalPct}%` }}>
              ▲ Meta {impact.goalPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Cómo se calculó */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl">
        <button
          type="button"
          onClick={() => setShowCalc((s) => !s)}
          className="w-full flex items-center justify-between gap-2 px-5 py-3.5 text-xs font-semibold text-slate-600 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-400" /> ¿Cómo se calcularon estas cifras?
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${showCalc ? 'rotate-180' : ''}`} />
        </button>
        {showCalc && (
          <div className="px-5 pb-4 text-xs text-slate-500 leading-relaxed space-y-1.5">
            <p>
              Los kg rescatados, el desperdicio, el CO₂ y el dinero salen de los registros mensuales de la plataforma (en este prototipo son datos de ejemplo).
            </p>
            <p>
              Las equivalencias usan promedios: 1 ración ≈ {ASSUMPTIONS.kgPerServing * 1000} g · {ASSUMPTIONS.litersPerKg} litros de agua por kg de alimento · 1 árbol
              absorbe ≈ {ASSUMPTIONS.kgCo2PerTree} kg de CO₂ al año · 1 piscina olímpica ≈ {n0(ASSUMPTIONS.litersPerPool)} litros.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
