import React from 'react';
import { LayoutDashboard, Boxes, BellRing, Sparkles, FileText, ShieldCheck, Leaf, BarChart3 } from 'lucide-react';

export type TabType = 'overview' | 'inventory' | 'alerts' | 'ai-consultant' | 'finanzas' | 'esg-reports';

interface NavigationProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  urgentCount: number;
  /** % que bajó el desperdicio mensual (sale de los datos del Informe de Impacto). */
  reductionPct?: number;
  /** Meta de la ONU (ODS 12.3), en %. */
  goalPct?: number;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onChangeTab, urgentCount, reductionPct = 0, goalPct = 50 }) => {
  const navItems = [
    {
      id: 'overview' as TabType,
      label: 'Analytics & Resumen',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'inventory' as TabType,
      label: 'Inventario & Lotes',
      icon: Boxes,
      badge: urgentCount > 0 ? `${urgentCount}` : null,
      badgeColor: 'bg-amber-500 text-white',
    },
    {
      id: 'alerts' as TabType,
      label: 'Alertas de Vencimiento',
      icon: BellRing,
      badge: urgentCount > 0 ? `${urgentCount}` : null,
      badgeColor: 'bg-amber-500 text-white',
    },
    {
      id: 'ai-consultant' as TabType,
      label: 'Consultor Predictivo',
      icon: Sparkles,
      badge: 'Claude AI',
      badgeColor: 'bg-amber-400/15 text-amber-200 border border-amber-300/25',
    },
    {
      id: 'finanzas' as TabType,
      label: 'Finanzas',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'esg-reports' as TabType,
      label: 'Informes ESG & ODS',
      icon: FileText,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 bg-[#0C3620] flex flex-col shrink-0 text-green-200/60 border-r border-black/20 select-none">
      {/* Brand logo & name */}
      <div className="p-6 pb-2">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-gradient-to-tr from-green-500 to-green-700 rounded-xl shadow-lg shadow-black/30 flex items-center justify-center text-white">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <span className="text-white text-lg font-bold tracking-tight block leading-none font-heading">
              Food Saver<span className="text-green-300">.ai</span>
            </span>
            <span className="text-[10px] text-green-200/50 font-medium tracking-wide uppercase">
              Circular OS
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all cursor-pointer ${
                  isActive
                    ? 'text-white bg-green-800/80 border border-green-600/40 shadow-sm'
                    : 'text-green-200/60 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-green-300' : 'text-green-200/40'}`} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      item.badgeColor || 'bg-white/10 text-green-100'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pro / Target Card at bottom of sidebar */}
      <div className="p-6 mt-auto">
        <div className="bg-gradient-to-br from-green-600 to-emerald-800 rounded-2xl p-5 shadow-xl text-white relative overflow-hidden">
          <div className="text-green-100 text-[10px] uppercase font-bold tracking-widest mb-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-green-200" />
            <span>Objetivo ODS 12.3</span>
          </div>
          <div className="text-white text-sm font-medium mb-3">
            {Math.round(reductionPct)}% menos desperdicio
          </div>
          <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, reductionPct))}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-green-200 font-medium">
            <span>Meta ONU 2030: {goalPct}%</span>
            <span className="font-bold text-white">{reductionPct >= goalPct ? 'Superada' : 'En camino'}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

