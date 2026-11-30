import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Wallet,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Info,
  Clock,
  CheckCircle2,
  FileSpreadsheet,
  PencilLine,
  ArrowRight,
} from 'lucide-react';
import { FinancialData } from '../Utils/ratioCalculations';

const PLANS = [
  { id: 'basico', label: 'Básico', priceMonth: 99 },
  { id: 'profesional', label: 'Profesional', priceMonth: 199 },
  { id: 'empresarial', label: 'Empresarial', priceMonth: 399 },
] as const;

type PlanId = (typeof PLANS)[number]['id'];

// Supuestos del modelo, validados con el caso de negocio del pitch
// (Compra S/15,000 + Merma S/2,000 sin IA → Compra S/13,500 + Merma S/900 con IA)
const COMPRA_REDUCTION = 0.10; // -10%: mejores decisiones de compra
const MERMA_REDUCTION = 0.55; // -55%: menos desperdicio gracias a las alertas y la IA

const formatSoles = (n: number) =>
  `S/ ${n.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`;

interface RoiSimulatorProps {
  // Estado de Resultados ya calculado en la pestaña "Finanzas" (o null si el usuario
  // todavía no lo ha ingresado ahí). Cuando existe, se usa para prellenar "¿cuánto
  // gastas al mes?" con una cifra real en vez de un supuesto genérico.
  financialData?: FinancialData | null;
  onNavigateToFinanzas?: () => void;
}

export const RoiSimulator: React.FC<RoiSimulatorProps> = ({ financialData, onNavigateToFinanzas }) => {
  const [compraMensual, setCompraMensual] = useState(15000);
  const [desperdicioPct, setDesperdicioPct] = useState(13.3);
  const [planId, setPlanId] = useState<PlanId>('profesional');

  // Si ya hay un Estado de Resultados real (pestaña Finanzas), lo convertimos a un
  // "gasto mensual en insumos" aproximado:
  //  1) Si cargaron "Costo de Ventas / Compras anual", lo usamos directo (es la cifra
  //     contable más cercana a "comprar alimentos/insumos").
  //  2) Si no, lo estimamos como (Ingresos Totales - Utilidad Neta) / 12, es decir,
  //     el gasto operativo total promedio por mes.
  // El % de desperdicio NO se deriva del ER: un Estado de Resultados estándar no
  // desagrega la merma como una cuenta aparte, así que ese valor sigue siendo una
  // estimación editable (con el promedio del sector como punto de partida).
  const gastoMensualDesdeER = useMemo(() => {
    if (!financialData) return null;
    const base = financialData.costoVentasAnual && financialData.costoVentasAnual > 0
      ? financialData.costoVentasAnual
      : Math.max(financialData.ingresosTotales - financialData.utilidadNeta, 0);
    return base / 12;
  }, [financialData]);

  const usandoDatosReales = gastoMensualDesdeER !== null && gastoMensualDesdeER > 0;

  // Cuando aparece (o cambia) un Estado de Resultados real, prellenamos el slider con
  // esa cifra — el usuario sigue pudiendo moverlo si quiere explorar otros escenarios.
  useEffect(() => {
    if (usandoDatosReales && gastoMensualDesdeER) {
      setCompraMensual(Math.round(gastoMensualDesdeER / 100) * 100);
    }
  }, [usandoDatosReales, gastoMensualDesdeER]);

  const plan = PLANS.find((p) => p.id === planId)!;

  const calc = useMemo(() => {
    const desperdicioActual = compraMensual * (desperdicioPct / 100);
    const totalSinIA = compraMensual + desperdicioActual;

    const compraConIA = compraMensual * (1 - COMPRA_REDUCTION);
    const desperdicioConIA = desperdicioActual * (1 - MERMA_REDUCTION);
    const totalConIA = compraConIA + desperdicioConIA;

    const ahorroMensual = totalSinIA - totalConIA;
    const ahorroAnual = ahorroMensual * 12;

    const costoPlanAnual = plan.priceMonth * 12;
    const beneficioNetoAnual = ahorroAnual - costoPlanAnual;

    const ahorroSemanal = (ahorroMensual * 12) / 52;
    const semanasRecuperacion = ahorroSemanal > 0 ? costoPlanAnual / ahorroSemanal : 0;

    const retornoPorSol = costoPlanAnual > 0 ? ahorroAnual / costoPlanAnual : 0;

    return {
      desperdicioActual,
      totalSinIA,
      desperdicioConIA,
      totalConIA,
      ahorroMensual,
      ahorroAnual,
      costoPlanAnual,
      beneficioNetoAnual,
      semanasRecuperacion,
      retornoPorSol,
    };
  }, [compraMensual, desperdicioPct, plan]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Simulador de ROI
            </h1>
            <span className="bg-green-50 text-green-700 text-xs font-bold px-3 py-1 rounded-full border border-green-100">
              Sin necesidad de ser cliente
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
            Mueve los valores a tu realidad y descubre, en menos de un minuto, cuánto ahorrarías usando Food Saver AI.
          </p>
        </div>
      </div>

      {/* Data source banner */}
      {usandoDatosReales ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-green-50 border border-green-100 rounded-2xl px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-green-800">
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold">
              Usando tu Estado de Resultados real de Finanzas: ~{formatSoles(gastoMensualDesdeER!)} / mes en insumos.
            </span>
          </div>
          <button
            onClick={onNavigateToFinanzas}
            className="text-xs font-semibold text-green-700 hover:text-green-800 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Editar en Finanzas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-amber-800">
            <PencilLine className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold">
              Estimación manual (todavía no ingresaste tu Estado de Resultados en Finanzas).
            </span>
          </div>
          <button
            onClick={onNavigateToFinanzas}
            className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Usar mis cifras reales</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left: Inputs — "Cuéntanos de tu negocio" */}
        <div className="lg:col-span-4 bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 sm:p-7 space-y-7">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <Calculator className="w-4.5 h-4.5" />
            </div>
            <h2 className="font-bold text-slate-900 text-sm">1. Cuéntanos de tu negocio</h2>
          </div>

          {/* Compra mensual */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-600">
                ¿Cuánto gastas al mes en comprar alimentos/insumos?
              </label>
            </div>
            <div className="text-2xl font-bold font-heading text-slate-900 mb-2">
              {formatSoles(compraMensual)}
            </div>
            <input
              type="range"
              min={3000}
              max={50000}
              step={500}
              value={compraMensual}
              onChange={(e) => setCompraMensual(Number(e.target.value))}
              className="w-full accent-green-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>S/ 3,000</span>
              <span>S/ 50,000</span>
            </div>
            {usandoDatosReales && (
              <p className="text-[10px] text-green-600 font-medium mt-1.5">
                Prellenado desde tu Estado de Resultados — puedes moverlo para explorar otros escenarios.
              </p>
            )}
          </div>

          {/* % desperdicio */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-600">
                ¿Qué porcentaje se pierde hoy por desperdicio?
              </label>
            </div>
            <div className="text-2xl font-bold font-heading text-slate-900 mb-2">
              {desperdicioPct.toFixed(1)}%
            </div>
            <input
              type="range"
              min={5}
              max={25}
              step={0.5}
              value={desperdicioPct}
              onChange={(e) => setDesperdicioPct(Number(e.target.value))}
              className="w-full accent-green-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>5%</span>
              <span>Promedio Perú: ~13%</span>
              <span>25%</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5">
              Tu Estado de Resultados no desagrega la merma como una cuenta aparte, así que esta cifra siempre es una estimación — ajústala si conoces tu % real.
            </p>
          </div>

          {/* Plan */}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-2">
              ¿Qué plan te interesa?
            </label>
            <div className="space-y-2">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPlanId(p.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left text-sm font-semibold transition-all cursor-pointer border ${
                    planId === p.id
                      ? 'bg-green-600 text-white border-green-600 shadow-xs shadow-green-900/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{p.label}</span>
                  <span className={planId === p.id ? 'text-green-100' : 'text-slate-400'}>
                    S/ {p.priceMonth}/mes
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Results */}
        <div className="lg:col-span-8 space-y-6">

          {/* Hero result */}
          <div className="bg-[#0C3620] rounded-[2.5rem] p-7 sm:p-9 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-green-200/60 text-xs font-bold uppercase tracking-widest mb-2">
                <Sparkles className="w-4 h-4" />
                <span>2. Esto es lo que ahorrarías</span>
              </div>
              <p className="text-green-200/70 text-sm mb-1">Beneficio neto estimado al año (ya descontado el costo del plan)</p>
              <div className="text-4xl sm:text-5xl font-bold font-heading tracking-tight">
                {formatSoles(calc.beneficioNetoAnual)}
                <span className="text-lg font-semibold text-green-200/60"> / año</span>
              </div>

              <div className="flex flex-wrap gap-3 mt-6">
                <div className="bg-white/10 rounded-2xl px-4 py-3">
                  <p className="text-[11px] text-green-200/60 font-semibold uppercase tracking-wide">Por cada S/1 invertido</p>
                  <p className="text-lg font-bold text-white">recuperas S/{calc.retornoPorSol.toFixed(1)}</p>
                </div>
                <div className="bg-white/10 rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-green-300" />
                  <div>
                    <p className="text-[11px] text-green-200/60 font-semibold uppercase tracking-wide">Recuperas la inversión en</p>
                    <p className="text-lg font-bold text-white">~{Math.max(1, Math.round(calc.semanasRecuperacion))} semanas</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-10 -right-10 w-56 h-56 bg-green-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Before / After comparison */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 sm:p-7">
            <h2 className="font-bold text-slate-900 text-sm mb-1">3. Así se compara tu gasto mensual</h2>
            <p className="text-xs text-slate-400 mb-5">Compra de insumos + desperdicio perdido, cada mes</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sin IA */}
              <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5">
                <div className="flex items-center gap-2 text-red-600 text-xs font-bold uppercase tracking-wide mb-3">
                  <TrendingDown className="w-4 h-4" />
                  <span>Hoy, sin Food Saver AI</span>
                </div>
                <p className="text-2xl font-bold font-heading text-slate-900">{formatSoles(calc.totalSinIA)}</p>
                <p className="text-xs text-slate-500 mt-1">por mes</p>
                <div className="mt-4 pt-4 border-t border-red-100 text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span>Compra de insumos</span>
                    <span className="font-semibold">{formatSoles(compraMensual)}</span>
                  </div>
                  <div className="flex justify-between text-red-600 font-semibold">
                    <span>Se pierde en desperdicio</span>
                    <span>{formatSoles(calc.desperdicioActual)}</span>
                  </div>
                </div>
              </div>

              {/* Con IA */}
              <div className="rounded-2xl border border-green-200 bg-green-50/50 p-5">
                <div className="flex items-center gap-2 text-green-700 text-xs font-bold uppercase tracking-wide mb-3">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Con Food Saver AI</span>
                </div>
                <p className="text-2xl font-bold font-heading text-slate-900">{formatSoles(calc.totalConIA)}</p>
                <p className="text-xs text-slate-500 mt-1">por mes</p>
                <div className="mt-4 pt-4 border-t border-green-200 text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span>Compra de insumos (más eficiente)</span>
                    <span className="font-semibold">{formatSoles(compraMensual * (1 - COMPRA_REDUCTION))}</span>
                  </div>
                  <div className="flex justify-between text-green-700 font-semibold">
                    <span>Se pierde en desperdicio</span>
                    <span>{formatSoles(calc.desperdicioConIA)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-700 bg-slate-50 rounded-xl py-3">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <span>Ahorras <strong className="text-green-700">{formatSoles(calc.ahorroMensual)}</strong> cada mes, antes de restar el plan ({formatSoles(plan.priceMonth)}/mes)</span>
            </div>
          </div>

          {/* How it's calculated — transparency */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 sm:p-7">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-slate-400" />
              <h2 className="font-bold text-slate-900 text-sm">¿Cómo se calcula esto?</h2>
            </div>
            <ul className="text-xs text-slate-500 leading-relaxed space-y-2">
              <li className="flex gap-2">
                <Wallet className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Partimos de lo que gastas hoy en insumos: si ya ingresaste tu Estado de Resultados en{' '}
                  <strong>Finanzas</strong>, usamos tu Costo de Ventas real (o Ingresos − Utilidad Neta, si no lo registraste);
                  si no, usas el deslizador como estimación.
                </span>
              </li>
              <li className="flex gap-2">
                <TrendingDown className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                <span>En clientes de Food Saver AI, las alertas y la predicción de demanda reducen el desperdicio en un <strong>55%</strong> y optimizan las compras en un <strong>10%</strong>, en promedio.</span>
              </li>
              <li className="flex gap-2">
                <Calculator className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>Al ahorro anual le restamos el costo del plan elegido, para mostrarte el beneficio neto real.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
