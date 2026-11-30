import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  BrainCircuit,
  TrendingUp,
  TrendingDown,
  Minus,
  Package,
  ClipboardList,
  CheckCircle2,
  CalendarRange,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AiRecommendation, FoodItem, InventoryMovement } from '../types';
import { AiInsightsPanel } from './AiInsightsPanel';
import { AiBriefing } from './AiBriefing';
import { buildInsights, Insight, InsightAction } from '../Utils/aiInsights';
import { AiChatHandle, AiChatPanel } from './AiChatPanel';
import { checkServer, ServerStatus } from '../Utils/aiClient';
import { ReplyAction } from '../Utils/aiAssistant';

// Datos simulados de estacionalidad para la Predicción de Demanda (función 2 del producto:
// algoritmos que analizan estacionalidad e historial de ventas para proyectar el stock semanal).
const DEMAND_FORECAST = [
  { day: 'Lun', historico: 420, proyeccion: 410 },
  { day: 'Mar', historico: 380, proyeccion: 395 },
  { day: 'Mié', historico: 450, proyeccion: 470 },
  { day: 'Jue', historico: 510, proyeccion: 540 },
  { day: 'Vie', historico: 680, proyeccion: 750 },
  { day: 'Sáb', historico: 720, proyeccion: 790 },
  { day: 'Dom', historico: 390, proyeccion: 410 },
];

// Plan de pedidos sugerido (función 3 del producto: "qué comprar, en qué cantidad y a qué
// precio liquidar excedentes"), derivado del stock actual por categoría y del pico de demanda
// del sábado detectado en la Predicción de Demanda Semanal.
const PURCHASE_PLAN: Array<{
  category: string;
  stockLabel: string;
  action: 'increase' | 'decrease' | 'hold';
  changePercent: number;
  reason: string;
}> = [
  {
    category: 'Lácteos y Derivados',
    stockLabel: '48 uds. en stock',
    action: 'increase',
    changePercent: 15,
    reason: 'Stock óptimo y alta rotación: refuerza este rubro ante el pico de demanda del sábado (+46%).',
  },
  {
    category: 'Frutas y Verduras',
    stockLabel: '82 uds. en stock',
    action: 'decrease',
    changePercent: 20,
    reason: '2 lotes próximos a vencer: reduce el pedido para evitar sobreabastecimiento esta semana.',
  },
  {
    category: 'Carnes y Pescados',
    stockLabel: '18 kg en stock',
    action: 'decrease',
    changePercent: 25,
    reason: 'Descuentos dinámicos activos: prioriza vender el stock actual antes de reabastecer.',
  },
  {
    category: 'Panadería y Pastelería',
    stockLabel: '22 uds. en stock',
    action: 'decrease',
    changePercent: 22,
    reason: 'Sobreoferta recurrente los martes y jueves detectada por el algoritmo predictivo.',
  },
  {
    category: 'Platos Preparados',
    stockLabel: '9 uds. en stock',
    action: 'hold',
    changePercent: 0,
    reason: 'Producción just-in-time: mantén el ritmo actual de preparación diaria.',
  },
];

interface AiConsultantProps {
  items: FoodItem[];
  recommendations: AiRecommendation[];
  onApplyRecommendation: (rec: AiRecommendation) => void;
  // Acciones de un clic de los avisos inteligentes (todas opcionales).
  onApplyDiscount?: (item: FoodItem) => void;
  onRegisterSale?: (item: FoodItem) => void;
  onEditItem?: (item: FoodItem) => void;
  onOpenNewBatchModal?: () => void;
  onNavigate?: (tab: 'alerts' | 'inventory') => void;
  onOpenReport?: () => void;
  // Movimientos de inventario registrados en la sesión (para responder sobre el reporte).
  movementCount?: number;
  // Movimientos completos: Savi (el avatar) cuenta las novedades y reacciona a lo que haces.
  movements?: InventoryMovement[];
}

export const AiConsultant: React.FC<AiConsultantProps> = ({
  items,
  recommendations,
  onApplyRecommendation,
  onApplyDiscount,
  onRegisterSale,
  onEditItem,
  onOpenNewBatchModal,
  onNavigate,
  onOpenReport,
  movementCount = 0,
  movements = [],
}) => {
  const [planConfirmed, setPlanConfirmed] = useState<boolean>(false);

  // Estado real del servidor de IA para no afirmar una conexión que no existe.
  const [aiStatus, setAiStatus] = useState<ServerStatus>('checking');
  useEffect(() => {
    let alive = true;
    checkServer().then((s) => alive && setAiStatus(s));
    return () => {
      alive = false;
    };
  }, []);

  // Avisos inteligentes calculados con el inventario en vivo.
  const insights = useMemo(() => buildInsights(items), [items]);

  const chatRef = useRef<AiChatHandle>(null);
  const planRef = useRef<HTMLDivElement>(null);


  // Acciones de un clic (desde los avisos y desde el chat): abren el flujo de la app con el lote ya elegido.
  const runAction = (type: ReplyAction['type'], itemId?: string) => {
    const item = itemId ? items.find((i) => i.id === itemId) : undefined;
    switch (type) {
      case 'discount':
        if (item) onApplyDiscount?.(item);
        break;
      case 'sale':
        if (item) onRegisterSale?.(item);
        break;
      case 'restock':
        if (item) onEditItem?.(item);
        break;
      case 'newBatch':
        onOpenNewBatchModal?.();
        break;
      case 'viewAlerts':
        onNavigate?.('alerts');
        break;
      case 'report':
        onOpenReport?.();
        break;
      case 'viewPlan':
        planRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
    }
  };

  const handleInsightAction = (action: InsightAction, insight: Insight) => runAction(action.type, insight.itemId);

  // "Preguntar a la IA" sobre un aviso: el chat responde al instante con los datos del aviso.
  const handleAskAbout = (insight: Insight) => chatRef.current?.askAbout(insight);

  // Contexto en vivo que recibe Claude cuando el servidor de IA está conectado.
  const buildChatContext = () => ({
    fechaHora: new Date().toLocaleString('es-PE'),
    sucursal: 'Supermercado Central Gourmet',
    inventario: items.map((i) => ({
      producto: i.name,
      categoria: i.category,
      sucursal: i.branch,
      stock: `${i.currentStock} ${i.unit}`,
      stockInicial: i.initialStock,
      precioLista: i.originalPrice,
      descuentoActual: `${i.currentDiscount}%`,
      estado: i.status,
      horasParaVencer: i.hoursUntilExpiry,
    })),
    avisosActuales: insights.slice(0, 10).map((i) => ({ titulo: i.title, detalle: i.message, severidad: i.severity })),
    prediccionDemandaSemanal: DEMAND_FORECAST,
    planDePedidosSugerido: PURCHASE_PLAN,
  });

  const handleConfirmPlan = () => {
    setPlanConfirmed(true);
    setTimeout(() => setPlanConfirmed(false), 3500);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* Title & Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Consultor Predictivo de Mermas
            </h1>
            <span className="bg-green-50 text-green-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-green-100">
              <Sparkles className="w-3.5 h-3.5" />{' '}
              {aiStatus === 'online' ? 'Claude conectado' : aiStatus === 'checking' ? 'Conectando…' : 'IA en modo local'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Predicción de demanda y asesor virtual con IA: qué comprar, en qué cantidad y a qué precio liquidar excedentes.
          </p>
        </div>
      </div>

      {/* Savi: avatar del asistente con la situación del negocio y las novedades en vivo */}
      <AiBriefing items={items} movements={movements} insights={insights} onAction={runAction} />

      {/* Centro de alertas inteligentes: avisos proactivos con acciones de un clic */}
      <AiInsightsPanel insights={insights} onAction={handleInsightAction} onAsk={handleAskAbout} />

      {/* Predicción de Demanda Semanal */}
      <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                Predicción de Demanda Semanal
              </h2>
              <p className="text-xs text-slate-400">
                Algoritmos de IA que analizan estacionalidad e historial de ventas para proyectar el stock de la semana.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 bg-orange-50 text-orange-600 text-xs font-bold px-3 py-1.5 rounded-full border border-orange-100 self-start sm:self-auto">
            <CalendarRange className="w-3.5 h-3.5" />
            Peak de demanda: Sábado (+46% vs promedio)
          </span>
        </div>

        <div className="h-[260px] w-full pt-6">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={DEMAND_FORECAST} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={{ stroke: '#E2E8F0' }} />
              <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}u`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  color: '#1E293B',
                  borderRadius: '1rem',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                  fontSize: '12px',
                }}
                formatter={(value: any, name: any) => {
                  if (name === 'historico') return [`${value} u`, 'Ventas Históricas'];
                  if (name === 'proyeccion') return [`${value} u`, 'Demanda Proyectada (IA)'];
                  return [value, name];
                }}
              />
              <Area type="monotone" dataKey="historico" fill="#DCFCE7" stroke="none" />
              <Line type="monotone" dataKey="historico" stroke="#94A3B8" strokeWidth={2} strokeDasharray="4 4" dot={false} name="historico" />
              <Line type="monotone" dataKey="proyeccion" stroke="#16A34A" strokeWidth={2.5} dot={{ fill: '#16A34A', r: 4 }} name="proyeccion" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center gap-5 pt-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400" style={{ borderTop: '2px dashed #94A3B8', background: 'transparent' }} />
            Ventas Históricas
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-green-600 rounded-full" />
            Demanda Proyectada (IA)
          </span>
        </div>
      </div>

      {/* Plan de Pedidos Sugerido */}
      <div ref={planRef} className="scroll-mt-4 bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                Plan de Pedidos Sugerido — Próxima Semana
              </h2>
              <p className="text-xs text-slate-400">
                Qué comprar y en qué cantidad, según la demanda proyectada y el stock actual de cada categoría.
              </p>
            </div>
          </div>
          <button
            onClick={handleConfirmPlan}
            className={`inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer self-start sm:self-auto ${
              planConfirmed
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-green-600 hover:bg-green-700 text-white shadow-xs shadow-green-500/20'
            }`}
          >
            {planConfirmed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Plan Confirmado
              </>
            ) : (
              'Confirmar Plan de Pedidos'
            )}
          </button>
        </div>

        <div className="divide-y divide-slate-100 pt-1">
          {PURCHASE_PLAN.map((plan) => {
            const isUp = plan.action === 'increase';
            const isDown = plan.action === 'decrease';
            const ActionIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
            const actionStyle = isUp
              ? 'bg-green-50 text-green-700 border-green-100'
              : isDown
              ? 'bg-orange-50 text-orange-600 border-orange-100'
              : 'bg-slate-100 text-slate-500 border-slate-200';
            const actionLabel = isUp
              ? `Aumentar +${plan.changePercent}%`
              : isDown
              ? `Reducir -${plan.changePercent}%`
              : 'Mantener';

            return (
              <div
                key={plan.category}
                className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
              >
                <div className="flex items-center gap-3 sm:w-56 shrink-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{plan.category}</p>
                    <p className="text-[11px] text-slate-400">{plan.stockLabel}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-500 flex-1 leading-relaxed">{plan.reason}</p>

                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 self-start sm:self-auto ${actionStyle}`}
                >
                  <ActionIcon className="w-3.5 h-3.5" />
                  {actionLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid: recomendaciones automáticas + asistente */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 cols: recomendaciones automáticas */}
        <div className="lg:col-span-7 bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                  Recomendaciones Automáticas del Sistema
                </h2>
                <p className="text-xs text-slate-400">
                  Acciones estratégicas sugeridas por la IA a partir de la demanda y el inventario.
                </p>
              </div>
            </div>
          </div>

          {/* Active AI Recommendations List */}
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                    <span className="text-[10px] font-bold bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full border border-orange-100">
                      Impacto {rec.impact}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{rec.description}</p>
                </div>

                <button
                  onClick={() => onApplyRecommendation(rec)}
                  className="shrink-0 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs shadow-green-500/20"
                >
                  {rec.actionLabel}
                </button>
              </div>
            ))}
          </div>

        </div>

        {/* Right 5 cols: asistente conversacional */}
        <AiChatPanel
          ref={chatRef}
          items={items}
          insights={insights}
          movementCount={movementCount}
          buildContext={buildChatContext}
          onAction={(a) => runAction(a.type, a.itemId)}
        />

      </div>

    </div>
  );
};
// refresh

