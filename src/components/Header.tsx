import React from 'react';
import { Building2, Bell, Search, ChevronDown, Sparkles, Menu, ShieldCheck } from 'lucide-react';
import { Branch } from '../types';

interface HeaderProps {
  branches: Branch[];
  selectedBranch: Branch;
  onSelectBranch: (branch: Branch) => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  onOpenAiConsultant: () => void;
  urgentCount: number;
  onViewUrgent: () => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  branches,
  selectedBranch,
  onSelectBranch,
  searchTerm,
  onSearchChange,
  onOpenAiConsultant,
  urgentCount,
  onViewUrgent,
  onToggleMobileMenu,
}) => {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [notificationOpen, setNotificationOpen] = React.useState(false);

  return (
    <header className="h-20 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      
      {/* Left Title & Status */}
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight font-heading">
            Gestión Circular de Alimentos
          </h1>
          <p className="text-xs text-slate-500 font-medium hidden sm:block">
            {selectedBranch.name} • Eficiencia operativa {selectedBranch.efficiencyRate}%
          </p>
        </div>
      </div>

      {/* Center: Search bar */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar lote, SKU, producto o código..."
            className="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:border-green-500 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        
        {/* Branch Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-800 transition-colors cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-green-600" />
            <div className="text-left max-w-[120px] sm:max-w-[160px] truncate">
              <span className="block truncate font-semibold text-slate-900">{selectedBranch.name}</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Plantas & Sucursales
                </p>
              </div>
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    onSelectBranch(b);
                    setDropdownOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                    selectedBranch.id === b.id ? 'bg-green-50/70 text-green-700 font-semibold' : 'text-slate-700'
                  }`}
                >
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-[11px] text-slate-400">{b.address}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold border border-slate-200">
                    {b.efficiencyRate}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* AI Trigger */}
        <button
          onClick={onOpenAiConsultant}
          className="hidden sm:flex items-center gap-1.5 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-500 hover:to-emerald-600 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md shadow-green-900/20 transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-green-200" />
          <span>Consultor AI</span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(!notificationOpen)}
            className="relative p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors cursor-pointer"
            title="Alertas de Vencimiento"
          >
            <Bell className="w-4 h-4 text-slate-600" />
            {urgentCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                {urgentCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <span className="font-semibold text-xs text-slate-900">Alertas de Desperdicio ({urgentCount})</span>
                <span className="text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded-full">
                  Próximo a Vencer
                </span>
              </div>
              <div className="py-2.5 space-y-2 max-h-60 overflow-y-auto">
                {urgentCount > 0 ? (
                  <div className="text-xs text-slate-600 space-y-2">
                    <p className="font-medium text-slate-800">
                      Hay {urgentCount} lotes con menos de 48h de vida útil en almacén.
                    </p>
                    <button
                      onClick={() => {
                        onViewUrgent();
                        setNotificationOpen(false);
                      }}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      Ver Lotes Críticos & Descuentos
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-2 text-center">No hay alertas críticas registradas.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar with Emerald Active Dot */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
          <div className="relative">
            <div className="w-10 h-10 bg-slate-100 rounded-full border border-slate-200 flex items-center justify-center overflow-hidden">
              <div className="w-full h-full bg-gradient-to-b from-slate-200 to-slate-400" />
            </div>
            <div className="absolute top-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
          </div>
        </div>

      </div>
    </header>
  );
};

