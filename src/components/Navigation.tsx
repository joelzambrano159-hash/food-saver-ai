import React from 'react';
import { LayoutDashboard, Boxes, Sparkles, HeartHandshake, FileText, ShieldCheck, Zap } from 'lucide-react';

export type TabType = 'overview' | 'inventory' | 'ai-consultant' | 'donations' | 'esg-reports';

interface NavigationProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  urgentCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onChangeTab, urgentCount }) => {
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
      id: 'ai-consultant' as TabType,
      label: 'Consultor Predictivo',
      icon: Sparkles,
      badge: 'AI v4.2',
      badgeColor: 'bg-blue-500/20 text-blue-300 border border-blue-400/30',
    },
    {
      id: 'donations' as TabType,
      label: 'Red Circular & Donación',
      icon: HeartHandshake,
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
    <aside className="w-64 bg-[#0F172A] flex flex-col shrink-0 text-slate-400 border-r border-slate-800 select-none">
      {/* Brand logo & name */}
      <div className="p-6 pb-2">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center text-white font-bold text-lg">
            V
          </div>
          <div>
            <span className="text-white text-lg font-bold tracking-tight block leading-none font-heading">
              Verdant<span className="text-blue-400">.esg</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">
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
                    ? 'text-white bg-white/10 border border-white/10 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full transition-all ${
                      isActive ? 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]' : 'bg-slate-600'
                    }`}
                  />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.badgeColor || 'bg-slate-700 text-slate-200'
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
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-5 shadow-xl text-white relative overflow-hidden">
          <div className="text-blue-100 text-[10px] uppercase font-bold tracking-widest mb-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-200" />
            <span>Objetivo ODS 12.3</span>
          </div>
          <div className="text-white text-sm font-medium mb-3">
            94.8% Reducción Desperdicio
          </div>
          <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
            <div className="w-[94.8%] h-full bg-white rounded-full transition-all duration-700" />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-blue-200 font-medium">
            <span>Meta ONU 2030</span>
            <span className="font-bold text-white">Superada (+44%)</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

