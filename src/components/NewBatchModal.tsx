import React, { useState } from 'react';
import { X, Package, Check } from 'lucide-react';
import { FoodItem, ProductCategory } from '../types';

interface NewBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBatch: (newItem: FoodItem) => void;
  selectedBranchName: string;
}

export const NewBatchModal: React.FC<NewBatchModalProps> = ({
  isOpen,
  onClose,
  onAddBatch,
  selectedBranchName,
}) => {
  if (!isOpen) return null;

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Frutas y Verduras');
  const [stock, setStock] = useState<number>(50);
  const [unit, setUnit] = useState('kg');
  const [originalPrice, setOriginalPrice] = useState<number>(4.50);
  const [expirationDate, setExpirationDate] = useState('2026-09-03');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const skuPrefix = category.slice(0, 3).toUpperCase();

    const newItem: FoodItem = {
      id: `item-${Date.now()}`,
      name: name.trim(),
      category,
      sku: `${skuPrefix}-${randomSuffix}`,
      branch: selectedBranchName,
      initialStock: stock,
      currentStock: stock,
      unit,
      entryDate: new Date().toISOString().split('T')[0],
      expirationDate,
      hoursUntilExpiry: 72,
      originalPrice,
      currentDiscount: 0,
      status: 'optimo',
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
      co2EquivalentKg: Number((stock * 0.8).toFixed(1)),
      waterFootprintLiters: Math.round(stock * 120),
      suggestedAction: 'Monitoreo preventivo estándar',
      batchNumber: `LOTE-${new Date().getDate()}${new Date().getMonth() + 1}-${skuPrefix}`,
    };

    onAddBatch(newItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-lg w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-heading text-base text-slate-900">
                Registrar Nuevo Lote de Alimentos
              </h3>
              <p className="text-xs text-slate-400">Ingreso al sistema de trazabilidad y prevención</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Nombre del Producto / Alimento *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Manzanas Fuji Ecológicas (Bolsa 1.5kg)"
              className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Categoría *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="Frutas y Verduras">Frutas y Verduras</option>
                <option value="Carnes y Pescados">Carnes y Pescados</option>
                <option value="Lácteos y Derivados">Lácteos y Derivados</option>
                <option value="Panadería y Pastelería">Panadería y Pastelería</option>
                <option value="Platos Preparados">Platos Preparados</option>
                <option value="Despensa y Granos">Despensa y Granos</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Fecha de Caducidad *
              </label>
              <input
                type="date"
                required
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Cantidad *
              </label>
              <input
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value) || 0)}
                className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Unidad
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="kg">kg</option>
                <option value="unidades">unidades</option>
                <option value="bandejas">bandejas</option>
                <option value="packs">packs</option>
                <option value="mallas">mallas</option>
                <option value="piezas">piezas</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Precio (S/) *
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(Number(e.target.value) || 0)}
                className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
              URL de Imagen (Opcional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Lote</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

