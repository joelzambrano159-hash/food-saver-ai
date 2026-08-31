import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  Percent, 
  HeartHandshake, 
  QrCode, 
  Sparkles, 
  Leaf, 
  Droplet, 
  AlertTriangle, 
  CheckCircle, 
  LayoutGrid, 
  List,
  Trash
} from 'lucide-react';
import { FoodItem, ProductCategory } from '../types';

interface InventoryManagerProps {
  items: FoodItem[];
  searchTerm: string;
  onSearchChange: (val: string) => void;
  onOpenNewBatchModal: () => void;
  onApplyDiscount: (item: FoodItem) => void;
  onDonateItem: (item: FoodItem) => void;
  onPrintQr: (item: FoodItem) => void;
  onRemoveItem: (item: FoodItem) => void;
}

const CATEGORIES: ('Todas' | ProductCategory)[] = [
  'Todas',
  'Frutas y Verduras',
  'Lácteos y Derivados',
  'Carnes y Pescados',
  'Panadería y Pastelería',
  'Platos Preparados',
  'Despensa y Granos',
];

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  items,
  searchTerm,
  onSearchChange,
  onOpenNewBatchModal,
  onApplyDiscount,
  onDonateItem,
  onPrintQr,
  onRemoveItem,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ProductCategory>('Todas');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent' | 'optimal'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.batchNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = 
      selectedCategory === 'Todas' || item.category === selectedCategory;

    const matchesUrgency =
      urgencyFilter === 'all'
        ? true
        : urgencyFilter === 'urgent'
        ? item.status === 'proximo_vencer' || item.status === 'critico'
        : item.status === 'optimo' || item.status === 'salvado';

    return matchesSearch && matchesCategory && matchesUrgency;
  });

  const urgentCount = items.filter(
    (i) => i.status === 'proximo_vencer' || i.status === 'critico'
  ).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* Header with Title & Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Control de Inventario & Lotes
            </h1>
            <span className="bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full border border-blue-100">
              {items.length} Lotes activos
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Trazabilidad inteligente, alertas predictivas de vida útil y valorización preventiva.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenNewBatchModal}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Lote</span>
          </button>
        </div>
      </div>

      {/* Control Bar: Filters & Search */}
      <div className="bg-white rounded-[2rem] p-5 sm:p-6 border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          
          {/* Search input */}
          <div className="relative w-full lg:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filtrar por producto, lote o SKU..."
              className="w-full bg-slate-50 text-xs sm:text-sm text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-none transition-all"
            />
          </div>

          {/* Quick Urgency Segment Filters */}
          <div className="flex items-center gap-2 w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0">
            <button
              onClick={() => setUrgencyFilter('all')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                urgencyFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Todos ({items.length})
            </button>
            <button
              onClick={() => setUrgencyFilter('urgent')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                urgencyFilter === 'urgent'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Próximos a Vencer ({urgentCount})</span>
            </button>
            <button
              onClick={() => setUrgencyFilter('optimal')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                urgencyFilter === 'optimal'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              Estado Óptimo
            </button>
          </div>

          {/* View mode toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 self-end lg:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
              }`}
              title="Vista de cuadrícula"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
              }`}
              title="Vista de lista detallada"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-slate-100 no-scrollbar">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0 mr-1">
            <Filter className="w-3.5 h-3.5" /> Categoría:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white font-semibold shadow-xs shadow-blue-500/30'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredItems.map((item) => {
            const isUrgent = item.status === 'proximo_vencer' || item.status === 'critico';
            const finalPrice = item.currentDiscount > 0
              ? item.originalPrice * (1 - item.currentDiscount / 100)
              : item.originalPrice;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-[2rem] overflow-hidden border transition-all shadow-sm hover:shadow-md flex flex-col justify-between ${
                  isUrgent ? 'border-orange-200' : 'border-slate-100'
                }`}
              >
                <div>
                  {/* Image & Expiration badge */}
                  <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    
                    {/* Status Badge */}
                    <div className="absolute top-3 left-3">
                      {isUrgent ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-orange-500 text-white shadow">
                          <Clock className="w-3.5 h-3.5" />
                          {item.hoursUntilExpiry}h para vencer
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-900 text-white shadow">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                          Óptimo
                        </span>
                      )}
                    </div>

                    {/* Category tag */}
                    <div className="absolute top-3 right-3">
                      <span className="bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider">
                        {item.category}
                      </span>
                    </div>

                    {/* Active discount chip */}
                    {item.currentDiscount > 0 && (
                      <div className="absolute bottom-3 left-3 bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow flex items-center gap-1">
                        <Percent className="w-3 h-3" />
                        <span>-{item.currentDiscount}% Venta Flash</span>
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="p-5 space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono font-medium">Lote: {item.batchNumber}</span>
                        <span>SKU: {item.sku}</span>
                      </div>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-1 leading-snug font-heading">
                        {item.name}
                      </h3>
                    </div>

                    {/* Stock & Expiration details */}
                    <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 space-y-1.5 border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span>Stock disponible:</span>
                        <span className="font-bold text-slate-900">
                          {item.currentStock} {item.unit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Caducidad estimada:</span>
                        <span className="font-medium text-slate-800">
                          {item.expirationDate}
                        </span>
                      </div>
                    </div>

                    {/* Eco footprint specs */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1 font-medium">
                        <Leaf className="w-3.5 h-3.5 text-emerald-500" /> {item.co2EquivalentKg} kg CO2e
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Droplet className="w-3.5 h-3.5 text-blue-500" /> {item.waterFootprintLiters} L agua
                      </span>
                    </div>

                    {/* Price block */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Precio</span>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-lg text-slate-900">
                            S/{finalPrice.toFixed(2)}
                          </span>
                          {item.currentDiscount > 0 && (
                            <span className="text-xs text-slate-400 line-through">
                              S/{item.originalPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => onPrintQr(item)}
                        className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                        title="Ver / Imprimir etiqueta QR"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                  {/* Bottom Action Footer */}
                  <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                    <button
                      onClick={() => onApplyDiscount(item)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                   >
                     <Percent className="w-3.5 h-3.5 text-blue-600" />
                     <span>Descuento</span>
                   </button>

                   <button
                     onClick={() => onDonateItem(item)}
                     className="flex-1 flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs shadow-blue-500/20"
                   >
                     <HeartHandshake className="w-3.5 h-3.5" />
                     <span>Donar Lote</span>
                   </button>

                   <button
                     onClick={() => onRemoveItem(item)}
                     className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer border border-red-200"
                     title="Retirar producto"
                   >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Producto & Lote</th>
                  <th className="px-6 py-4">Categoría</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Vencimiento</th>
                  <th className="px-6 py-4">Precio / Oferta</th>
                  <th className="px-6 py-4">Huella Ambiental</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isUrgent = item.status === 'proximo_vencer' || item.status === 'critico';
                  const finalPrice = item.currentDiscount > 0
                    ? item.originalPrice * (1 - item.currentDiscount / 100)
                    : item.originalPrice;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-xl object-cover border border-slate-100"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{item.name}</p>
                            <p className="text-[11px] font-mono text-slate-400">{item.batchNumber}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {item.category}
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900">
                          {item.currentStock} {item.unit}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        {isUrgent ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" /> {item.hoursUntilExpiry}h restantes
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-medium">{item.expirationDate}</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-slate-900">S/{finalPrice.toFixed(2)}</span>
                          {item.currentDiscount > 0 && (
                            <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded-full">
                              -{item.currentDiscount}%
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-[11px] text-slate-500">
                        <span>{item.co2EquivalentKg} kg CO2e</span> • <span>{item.waterFootprintLiters}L</span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onApplyDiscount(item)}
                            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            title="Descuento dinámico"
                          >
                            <Percent className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDonateItem(item)}
                            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            title="Donar a red circular"
                          >
                            <HeartHandshake className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onPrintQr(item)}
                            className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            title="Imprimir QR"
                         >
                             <QrCode className="w-4 h-4" />
                           </button>
                          <button
                            onClick={() => onRemoveItem(item)}
                            className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                            title="Retirar producto"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filteredItems.length === 0 && (
        <div className="text-center py-12 bg-white rounded-[2rem] border border-slate-100 p-8 shadow-sm">
          <p className="text-slate-500 text-sm">No se encontraron productos coincidentes con los filtros seleccionados.</p>
        </div>
      )}

    </div>
  );
};

