import React, { useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Clock,
  Percent,
  QrCode,
  Sparkles,
  Leaf,
  Droplet,
  AlertTriangle,
  CheckCircle,
  LayoutGrid,
  List,
  Trash,
  Layers,
  PencilLine,
  Hourglass,
  ShoppingCart,
  FileDown,
} from 'lucide-react';
import { FoodItem, ProductCategory } from '../types';
import { groupItemsByProduct, ProductGroup } from '../Utils/productGrouping';

interface InventoryManagerProps {
  items: FoodItem[];
  searchTerm: string;
  onSearchChange: (val: string) => void;
  onOpenNewBatchModal: () => void;
  onApplyDiscount: (item: FoodItem) => void;
  onPrintQr: (item: FoodItem) => void;
  onRemoveItem: (item: FoodItem) => void;
  // Editar un lote ya registrado (corregir stock, precio, fecha, etc.) en vez de
  // tener que retirarlo y registrarlo de nuevo desde cero.
  onEditItem: (item: FoodItem) => void;
  // Registrar una venta real: resta del stock del lote sin pasar por "Editar
  // Datos" — el stock baja solo, venta por venta.
  onRegisterSale: (item: FoodItem) => void;
  // Abre el reporte descargable (PDF / Excel) de entradas y salidas del inventario.
  onOpenReport: () => void;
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

// Fila de acciones que se repite en la tarjeta agrupada, la tarjeta suelta y la
// tabla — registrar venta, editar, aplicar descuento, imprimir QR y retirar.
const LoteActions: React.FC<{
  item: FoodItem;
  onEdit: () => void;
  onSale: () => void;
  onDiscount: () => void;
  onQr: () => void;
  onRemove: () => void;
  size?: 'sm' | 'md';
}> = ({ item, onEdit, onSale, onDiscount, onQr, onRemove, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const pad = size === 'sm' ? 'p-1.5' : 'p-2';
  const sinStock = item.currentStock === 0;
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={sinStock ? undefined : onSale}
        disabled={sinStock}
        className={`${pad} rounded-lg transition-colors ${
          sinStock
            ? 'text-slate-300 cursor-not-allowed'
            : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer'
        }`}
        title={sinStock ? 'Sin stock para vender' : 'Registrar venta'}
      >
        <ShoppingCart className={iconSize} />
      </button>
      <button onClick={onEdit} className={`${pad} text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer`} title="Editar lote">
        <PencilLine className={iconSize} />
      </button>
      <button onClick={onDiscount} className={`${pad} text-slate-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors cursor-pointer`} title="Descuento">
        <Percent className={iconSize} />
      </button>
      <button onClick={onQr} className={`${pad} text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer`} title="QR">
        <QrCode className={iconSize} />
      </button>
      <button onClick={onRemove} className={`${pad} text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer`} title="Retirar">
        <Trash className={iconSize} />
      </button>
    </div>
  );
};

// Tarjeta de PRODUCTO (no de lote): agrupa todos los lotes que comparten el mismo
// nombre, sin importar que tengan fechas de caducidad distintas. El lote que vence
// primero se marca "Pendiente · Vender primero" (prioridad de rotación FEFO); los
// demás quedan "En espera" — así un segundo lote del mismo producto nunca se
// confunde con un producto nuevo y distinto.
const ProductGroupCard: React.FC<{
  group: ProductGroup;
  onEditItem: (item: FoodItem) => void;
  onApplyDiscount: (item: FoodItem) => void;
  onPrintQr: (item: FoodItem) => void;
  onRemoveItem: (item: FoodItem) => void;
  onRegisterSale: (item: FoodItem) => void;
}> = ({ group, onEditItem, onApplyDiscount, onPrintQr, onRemoveItem, onRegisterSale }) => {
  return (
    <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col">
      <div className="relative h-32 w-full bg-slate-100 overflow-hidden shrink-0">
        <img
          src={group.imageUrl}
          alt={group.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 right-3">
          <span className="bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider">
            {group.category}
          </span>
        </div>
        {group.lotes.length > 1 && (
          <div className="absolute top-3 left-3">
            <span
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-600 text-white shadow cursor-help"
              title="Mismo producto, fechas de caducidad distintas. FoodSaver prioriza automáticamente el lote que vence primero para la rotación."
            >
              <Layers className="w-3.5 h-3.5" /> {group.lotes.length} lotes
            </span>
          </div>
        )}
      </div>

      <div className="p-5 pb-3">
        <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug font-heading">{group.name}</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Stock total: <span className="font-bold text-slate-800">{group.totalStock} {group.unit}</span>
        </p>
      </div>

      <div className="px-5 pb-5 space-y-2.5">
        {group.lotes.map((lote, idx) => {
          const isAgotado = lote.currentStock === 0;
          const isPriority = !isAgotado && group.priorityLoteId === lote.id;
          const finalPrice = lote.currentDiscount > 0
            ? lote.originalPrice * (1 - lote.currentDiscount / 100)
            : lote.originalPrice;
          return (
            <div
              key={lote.id}
              className={`rounded-2xl border p-3 space-y-2 ${
                isAgotado
                  ? 'border-slate-200 bg-slate-100/60 opacity-70'
                  : isPriority && group.lotes.length > 1
                    ? 'border-amber-300 bg-amber-50/60'
                    : 'border-slate-150 bg-slate-50/60'
              }`}
            >
              {group.lotes.length > 1 && (
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${
                      isAgotado
                        ? 'bg-slate-100 text-slate-500 border-slate-200'
                        : isPriority
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                    title={
                      isAgotado
                        ? 'Este lote ya no tiene stock disponible.'
                        : isPriority
                          ? 'Vence antes que los demás lotes — venderlo primero.'
                          : 'Hay otro lote de este producto que vence antes; se prioriza ese.'
                    }
                  >
                    {isAgotado ? <CheckCircle className="w-2.5 h-2.5" /> : isPriority ? <AlertTriangle className="w-2.5 h-2.5" /> : <Hourglass className="w-2.5 h-2.5" />}
                    {isAgotado ? 'Agotado' : isPriority ? 'Pendiente' : 'En espera'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{lote.batchNumber}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{lote.currentStock} {lote.unit}</span>
                <span className={isPriority && group.lotes.length > 1 ? 'text-amber-700 font-semibold' : ''}>
                  Vence: {lote.expirationDate}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold text-sm text-slate-900">S/{finalPrice.toFixed(2)}</span>
                  {lote.currentDiscount > 0 && (
                    <span className="text-[10px] text-slate-400 line-through">S/{lote.originalPrice.toFixed(2)}</span>
                  )}
                </div>
                <LoteActions
                  item={lote}
                  size="sm"
                  onEdit={() => onEditItem(lote)}
                  onSale={() => onRegisterSale(lote)}
                  onDiscount={() => onApplyDiscount(lote)}
                  onQr={() => onPrintQr(lote)}
                  onRemove={() => onRemoveItem(lote)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  items,
  searchTerm,
  onSearchChange,
  onOpenNewBatchModal,
  onApplyDiscount,
  onPrintQr,
  onRemoveItem,
  onEditItem,
  onRegisterSale,
  onOpenReport,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | ProductCategory>('Todas');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent' | 'optimal'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  // Agrupar varios lotes del mismo producto en una sola tarjeta — activado por
  // defecto, porque es lo que resuelve el escenario de "llegó un lote nuevo con otra
  // fecha de caducidad, pero es el mismo producto".
  const [agruparPorProducto, setAgruparPorProducto] = useState(true);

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

  // Agrupación por producto (sobre lo ya filtrado), y set de ids de lote que tienen
  // prioridad de rotación (el que vence primero dentro de cada producto con más de
  // un lote) — se usa también para marcar la vista de tabla.
  const productGroups = groupItemsByProduct(filteredItems);
  const priorityLoteIds = new Set(
    productGroups
      .filter((g) => g.lotes.length > 1 && g.priorityLoteId)
      .map((g) => g.priorityLoteId as string)
  );

  // En la tabla, si está activado el agrupamiento, ordenamos para que los lotes del
  // mismo producto queden uno junto al otro, del que vence primero al que vence después.
  const tableItems = agruparPorProducto
    ? [...filteredItems].sort((a, b) => {
        const nameCompare = a.name.localeCompare(b.name);
        if (nameCompare !== 0) return nameCompare;
        return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
      })
    : filteredItems;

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

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onOpenReport}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all border border-slate-200 shadow-sm cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-emerald-600" />
            <span>Reporte de Movimientos</span>
          </button>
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
          <div className="flex items-center gap-2 self-end lg:self-auto">
            <button
              onClick={() => setAgruparPorProducto((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                agruparPorProducto
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-500/30'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Agrupar varios lotes del mismo producto en una sola tarjeta"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Agrupar por Producto</span>
            </button>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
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
        agruparPorProducto ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {productGroups.map((group) => (
              <ProductGroupCard
                key={group.key}
                group={group}
                onEditItem={onEditItem}
                onApplyDiscount={onApplyDiscount}
                onPrintQr={onPrintQr}
                onRemoveItem={onRemoveItem}
                onRegisterSale={onRegisterSale}
              />
            ))}
          </div>
        ) : (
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
                      </div>
                    </div>
                  </div>

                    {/* Bottom Action Footer */}
                    <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                      <button
                        onClick={() => onApplyDiscount(item)}
                        className="flex-1 flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs shadow-green-900/20"
                     >
                       <Percent className="w-3.5 h-3.5" />
                       <span>Aplicar Descuento</span>
                     </button>

                     <button
                       onClick={() => item.currentStock > 0 && onRegisterSale(item)}
                       disabled={item.currentStock === 0}
                       className={`p-2 rounded-xl transition-colors border ${
                         item.currentStock === 0
                           ? 'text-slate-300 border-slate-150 cursor-not-allowed'
                           : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border-emerald-200 cursor-pointer'
                       }`}
                       title={item.currentStock === 0 ? 'Sin stock para vender' : 'Registrar venta'}
                     >
                      <ShoppingCart className="w-4 h-4" />
                    </button>

                     <button
                       onClick={() => onEditItem(item)}
                       className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer border border-blue-200"
                       title="Editar lote"
                     >
                      <PencilLine className="w-4 h-4" />
                    </button>

                     <button
                       onClick={() => onPrintQr(item)}
                       className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                       title="Ver / Imprimir etiqueta QR"
                     >
                       <QrCode className="w-4 h-4" />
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
        )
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
                {tableItems.map((item) => {
                  const isUrgent = item.status === 'proximo_vencer' || item.status === 'critico';
                  const finalPrice = item.currentDiscount > 0
                    ? item.originalPrice * (1 - item.currentDiscount / 100)
                    : item.originalPrice;
                  const isPriorityLote = agruparPorProducto && priorityLoteIds.has(item.id);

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
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-slate-900">{item.name}</p>
                              {item.currentStock === 0 ? (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-full px-1.5 py-0.5"
                                  title="Sin stock disponible"
                                >
                                  <CheckCircle className="w-2.5 h-2.5" /> Agotado
                                </span>
                              ) : isPriorityLote && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-1.5 py-0.5"
                                  title="Lote con prioridad de rotación: vence primero"
                                >
                                  <AlertTriangle className="w-2.5 h-2.5" /> Pendiente
                                </span>
                              )}
                            </div>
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
                        <div className="flex items-center justify-end">
                          <LoteActions
                            item={item}
                            onEdit={() => onEditItem(item)}
                            onSale={() => onRegisterSale(item)}
                            onDiscount={() => onApplyDiscount(item)}
                            onQr={() => onPrintQr(item)}
                            onRemove={() => onRemoveItem(item)}
                          />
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
