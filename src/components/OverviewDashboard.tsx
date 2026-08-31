import React, { useState } from 'react';
import { 
  TrendingUp, 
  Sparkles, 
  AlertTriangle, 
  Leaf, 
  DollarSign, 
  ArrowUpRight, 
  Clock, 
  ChevronRight, 
  CheckCircle2, 
  Percent, 
  HeartHandshake, 
  Zap,
  Activity,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { FoodItem, WasteStat, AiRecommendation, Branch } from '../types';

interface OverviewDashboardProps {
  items: FoodItem[];
  wasteStats: WasteStat[];
  aiRecommendations: AiRecommendation[];
  selectedBranch: Branch;
  onNavigateToInventory: () => void;
  onApplyDiscount: (item: FoodItem) => void;
  onDonateItem: (item: FoodItem) => void;
  onExecuteAiAction: (rec: AiRecommendation) => void;
}

const CATEGORY_COLORS = {
  'Frutas y Verduras': '#2563EB',
  'Carnes y Pescados': '#4F46E5',
  'Lácteos y Derivados': '#059669',
  'Panadería y Pastelería': '#D97706',
  'Platos Preparados': '#0284C7',
  'Despensa y Granos': '#64748B',
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  items,
  wasteStats,
  aiRecommendations,
  selectedBranch,
  onNavigateToInventory,
  onApplyDiscount,
  onDonateItem,
  onExecuteAiAction,
}) => {
  const [timeRange, setTimeRange] = useState<'6m' | '3m' | '1m'>('6m');

  const urgentItems = items.filter(
    (i) => i.status === 'proximo_vencer' || i.status === 'critico'
  );

  const currentMonth = wasteStats[wasteStats.length - 1];

  // Category breakdown
  const categoryData = [
    { name: 'Frutas y Verduras', value: 3420 },
    { name: 'Carnes y Pescados', value: 1890 },
    { name: 'Lácteos y Derivados', value: 1450 },
    { name: 'Panadería y Pastelería', value: 1280 },
    { name: 'Platos Preparados', value: 890 },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* 4 Sleek KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Alimentos Salvados */}
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Alimentos Salvados</span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold font-heading text-slate-900 tracking-tight">
              {currentMonth.salvadoKg.toLocaleString('es-ES')} <span className="text-sm font-normal text-slate-400">kg</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +12.5%
              </span>
              <span className="text-slate-400 text-xs font-medium">vs mes anterior</span>
            </div>
          </div>
        </div>

        {/* Card 2: Valor Recuperado */}
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Valor Recuperado</span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold font-heading text-slate-900 tracking-tight">
              S/ {currentMonth.ahorroEuros.toLocaleString('es-ES')}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +S/4.650
              </span>
              <span className="text-slate-400 text-xs font-medium">ventas dinámicas</span>
            </div>
          </div>
        </div>

        {/* Card 3: CO2e Evitado */}
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">CO2e Evitado</span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold font-heading text-slate-900 tracking-tight">
              {(currentMonth.co2EvitadoKg / 1000).toFixed(1)} <span className="text-sm font-normal text-slate-400">tCO2e</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                -97.2%
              </span>
              <span className="text-slate-400 text-xs font-medium">desvío vertedero</span>
            </div>
          </div>
        </div>

        {/* Card 4: Eficiencia Circular */}
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Índice Circular</span>
            <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold font-heading text-slate-900 tracking-tight">
              {selectedBranch.efficiencyRate}%
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                Nivel A+
              </span>
              <span className="text-slate-400 text-xs font-medium">ODS 12.3 Cumplido</span>
            </div>
          </div>
        </div>

      </div>

      {/* Main Charts & Sleek Dark Banner Grid (12 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 8 cols: Analytics Composed Chart Card */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold font-heading text-slate-900">
                  Desperdicio vs. Alimentos Salvados
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Evolución en kilogramos mediante venta dinámica y canalización solidaria.
                </p>
              </div>

              {/* Time Range Tabs */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                {(['6m', '3m', '1m'] as const).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      timeRange === range
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {range === '6m' ? '6 meses' : range === '3m' ? 'Trimestre' : 'Mes'}
                  </button>
                ))}
              </div>
            </div>

            {/* Recharts Chart with Sleek Blues and Indigo */}
            <div className="h-[290px] w-full pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={wasteStats}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    stroke="#94A3B8" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={{ stroke: '#E2E8F0' }}
                  />
                  <YAxis 
                    stroke="#94A3B8" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => `${val}kg`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      color: '#ffffff',
                      borderRadius: '1rem',
                      border: '1px solid #1E293B',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: any) => {
                      if (name === 'Salvado (kg)') return [`${value} kg`, 'Salvado'];
                      if (name === 'Desperdicio Residual (kg)') return [`${value} kg`, 'Merma Residual'];
                      return [value, name];
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '16px', fontSize: '12px' }}
                    formatter={(val) => <span className="text-slate-600 font-medium">{val}</span>}
                  />
                  <Bar
                    dataKey="salvadoKg"
                    name="Salvado (kg)"
                    fill="#2563EB"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                  />
                  <Bar
                    dataKey="desperdicioKg"
                    name="Desperdicio Residual (kg)"
                    fill="#CBD5E1"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                  />
                  <Line
                    type="monotone"
                    dataKey="salvadoKg"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    dot={{ fill: '#4F46E5', r: 4 }}
                    name="Tendencia Circular"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
            <span className="flex items-center gap-1.5 font-medium text-emerald-600">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Reducción acumulada del 54.1% respecto al inicio de año
            </span>
            <span className="font-medium text-slate-400">Meta ONU 2030 superada con éxito</span>
          </div>
        </div>

        {/* Right 4 cols: Sleek Dark High-Impact Circular Control Card */}
        <div className="lg:col-span-4 bg-[#1E293B] p-8 rounded-[2.5rem] text-white flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Optimización IA</span>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>

            <div className="text-3xl font-bold font-heading mb-2 tracking-tight">
              Flujo Preventivo Activo
            </div>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              El motor algorítmico predice excedentes por factores climáticos y patrones de compra. 
            </p>

            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5">
                <div className="flex items-center gap-2 text-xs">
                  <Leaf className="w-4 h-4 text-emerald-400" />
                  <span>Raciones Recuperadas</span>
                </div>
                <span className="text-xs font-bold text-white">4.820 un</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5">
                <div className="flex items-center gap-2 text-xs">
                  <HeartHandshake className="w-4 h-4 text-blue-400" />
                  <span>Entregas a Banco Alimentos</span>
                </div>
                <span className="text-xs font-bold text-white">28 despachos</span>
              </div>
            </div>
          </div>

          <button 
            onClick={onNavigateToInventory}
            className="relative z-10 w-full py-3 bg-white text-[#0F172A] rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <span>Gestionar Inventario</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Sleek radial gradient flare */}
          <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        </div>

      </div>

      {/* Secondary Bottom Grid: Urgent Expirations & AI Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 cols: Urgent Expiry Items */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold font-heading text-base text-slate-900">
                  Lotes con Vencimiento Inminente ({urgentItems.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Acciones preventivas inmediatas para evitar mermas.
                </p>
              </div>
            </div>

            <button
              onClick={onNavigateToInventory}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              <span>Ver todos</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {urgentItems.slice(0, 4).map((item) => (
              <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-100 shadow-xs"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{item.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                        {item.hoursUntilExpiry}h restantes
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lote: <span className="font-mono text-slate-700 font-medium">{item.batchNumber}</span> • {item.currentStock} {item.unit}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => onApplyDiscount(item)}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Percent className="w-3.5 h-3.5 text-blue-600" />
                    <span>Descuento</span>
                  </button>

                  <button
                    onClick={() => onDonateItem(item)}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer shadow-xs shadow-blue-500/20"
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>Donar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 cols: AI Recommendations Feed */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold font-heading text-base text-slate-900">
                    Sugerencias Algorítmicas
                  </h3>
                  <p className="text-xs text-slate-400">Optimizaciones operativas y de cocina</p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5 mt-4">
              {aiRecommendations.slice(0, 2).map((rec) => (
                <div 
                  key={rec.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-200 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 uppercase tracking-wider">
                      {rec.category}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {rec.estimatedSavings}
                    </span>
                  </div>

                  <h4 className="font-semibold text-xs sm:text-sm text-slate-900 mt-2">
                    {rec.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {rec.description}
                  </p>

                  <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Leaf className="w-3 h-3 text-emerald-500" /> {rec.co2Reduction}
                    </span>
                    <button
                      onClick={() => onExecuteAiAction(rec)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{rec.actionLabel}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <button
              onClick={() => onExecuteAiAction(aiRecommendations[0])}
              className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center"
            >
              Abrir Consultor Predictivo IA
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};

