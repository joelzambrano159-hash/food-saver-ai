import React, { useState } from 'react';
import {
  BellRing,
  Clock,
  AlertTriangle,
  Percent,
  QrCode,
  TrendingDown,
  Leaf,
  ChevronRight,
} from 'lucide-react';
import { FoodItem } from '../types';

interface ExpirationAlertsProps {
  items: FoodItem[];
  onApplyDiscount: (item: FoodItem) => void;
  onPrintQr: (item: FoodItem) => void;
  onNavigateToInventory: () => void;
}

export const ExpirationAlerts: React.FC<ExpirationAlertsProps> = ({
  items,
  onApplyDiscount,
  onPrintQr,
  onNavigateToInventory,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critico' | 'proximo_vencer'>('all');

  const alertItems = items.filter(
    (i) => i.status === 'proximo_vencer' || i.status === 'critico'
  );

  const filteredItems = alertItems
    .filter((i) => (severityFilter === 'all' ? true : i.status === severityFilter))
    .sort((a, b) => a.hoursUntilExpiry - b.hoursUntilExpiry);

  const criticalCount = alertItems.filter((i) => i.status === 'critico').length;
  const upcomingCount = alertItems.filter((i) => i.status === 'proximo_vencer').length;
  const atRiskValue = alertItems.reduce(
    (acc, i) => acc + i.originalPrice * i.currentStock,
    0
  );
  const atRiskKg = alertItems.reduce((acc, i) => acc + i.currentStock, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Alertas de Vencimiento
            </h1>
            <span className="bg-orange-50 text-orange-600 text-xs font-bold px-3 py-1 rounded-full border border-orange-100 flex items-center gap-1">
              <BellRing className="w-3.5 h-3.5" /> {alertItems.length} activas
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Notificaciones automáticas antes de que un insumo se convierta en merma o pérdida económica.
          </p>
        </div>

        <button
          onClick={onNavigateToInventory}
          className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-green-500/20 cursor-pointer self-start md:self-auto"
        >
          <span>Ir a Inventario</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Lotes en Estado Crítico</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-500" /> {criticalCount}
          </div>
          <span className="text-xs text-red-500 font-semibold mt-2 block">
            Vencen en menos de 12 horas
          </span>
        </div>

        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Próximos a Vencer</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-slate-900 flex items-center gap-2">
            <Clock className="w-6 h-6 text-orange-500" /> {upcomingCount}
          </div>
          <span className="text-xs text-orange-500 font-semibold mt-2 block">
            Ventana de 12 a 72 horas
          </span>
        </div>

        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Valor en Riesgo</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-emerald-600 flex items-center gap-1.5">
            <TrendingDown className="w-6 h-6 text-emerald-500" /> S/ {atRiskValue.toLocaleString('es-PE', { maximumFractionDigits: 0 })}
          </div>
          <span className="text-xs text-slate-400 font-medium mt-2 block">
            {atRiskKg.toLocaleString('es-PE')} kg/unidades pendientes de acción
          </span>
        </div>
      </div>

      {/* Severity Filters + List */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold font-heading text-slate-900">
              Lotes que Requieren Acción
            </h2>
            <p className="text-xs text-slate-400">
              Ordenados por urgencia, de menor a mayor tiempo restante.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {([
              { id: 'all', label: `Todas (${alertItems.length})` },
              { id: 'critico', label: `Críticas (${criticalCount})` },
              { id: 'proximo_vencer', label: `Próximas (${upcomingCount})` },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSeverityFilter(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  severityFilter === opt.id
                    ? 'bg-green-600 text-white font-semibold shadow-xs shadow-green-500/30'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredItems.map((item) => {
            const isCritical = item.status === 'critico';
            return (
              <div key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                        isCritical
                          ? 'bg-red-50 text-red-600 border-red-200'
                          : 'bg-orange-50 text-orange-600 border-orange-200'
                      }`}>
                        <Clock className="w-3 h-3" /> {item.hoursUntilExpiry}h restantes
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lote: <span className="font-mono text-slate-700 font-medium">{item.batchNumber}</span> • {item.currentStock} {item.unit} • {item.category}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <Leaf className="w-3 h-3 text-emerald-500" /> {item.suggestedAction}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => onPrintQr(item)}
                    className="p-2 text-slate-500 hover:text-green-600 hover:bg-green-50 rounded-xl transition-colors cursor-pointer border border-slate-200"
                    title="Ver / Imprimir etiqueta QR"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onApplyDiscount(item)}
                    className="px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs shadow-green-500/20"
                  >
                    <Percent className="w-3.5 h-3.5" />
                    <span>Aplicar Descuento</span>
                  </button>
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-500 text-sm">No hay lotes con alertas activas en este filtro.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
