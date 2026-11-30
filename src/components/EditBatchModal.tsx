import React, { useEffect, useState } from 'react';
import { X, PencilLine, Check, PackagePlus, Info } from 'lucide-react';
import { FoodItem, ProductCategory } from '../types';

interface EditBatchModalProps {
  // Lote que se está editando. null cuando el modal está cerrado.
  item: FoodItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: FoodItem) => void;
  // Registra un lote ADICIONAL del mismo producto (mismo nombre/SKU, otra fecha de
  // caducidad) sin tocar el lote que se está viendo — para el escenario de "ya casi
  // se acaba este lote, pero llegó stock nuevo". No sobreescribe currentStock: crea
  // un nuevo registro aparte, y FoodSaver prioriza solo por FEFO entre ambos.
  onAddStock: (baseItem: FoodItem, quantity: number, expirationDate: string) => void;
}

interface FormState {
  name: string;
  category: ProductCategory;
  currentStock: number;
  unit: string;
  originalPrice: number;
  expirationDate: string;
  imageUrl: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  category: 'Frutas y Verduras',
  currentStock: 0,
  unit: 'kg',
  originalPrice: 0,
  expirationDate: '',
  imageUrl: '',
};

type ModalMode = 'edit' | 'addStock';

// Para lotes YA registrados: editar lo existente (corregir stock, precio, fecha,
// etc.) o registrar un ingreso de stock nuevo del mismo producto, sin tener que
// retirarlo y volver a registrarlo desde cero. id, SKU, número de lote, fecha de
// ingreso y stock inicial NO se tocan en modo edición — eso mantiene la
// trazabilidad del lote; lo demás sí es editable.
export const EditBatchModal: React.FC<EditBatchModalProps> = ({ item, isOpen, onClose, onSave, onAddStock }) => {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [mode, setMode] = useState<ModalMode>('edit');
  const [addQty, setAddQty] = useState<number>(0);
  const [addExpiration, setAddExpiration] = useState('');

  // Cada vez que se abre el modal con un lote distinto, recargamos el formulario con
  // sus valores actuales y arrancamos siempre en modo "editar".
  useEffect(() => {
    if (item) {
      setForm({
        name: item.name,
        category: item.category,
        currentStock: item.currentStock,
        unit: item.unit,
        originalPrice: item.originalPrice,
        expirationDate: item.expirationDate,
        imageUrl: item.imageUrl,
      });
      setMode('edit');
      setAddQty(0);
      setAddExpiration('');
    }
  }, [item]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !form.name.trim()) return;

    const updated: FoodItem = {
      ...item,
      name: form.name.trim(),
      category: form.category,
      currentStock: form.currentStock,
      unit: form.unit,
      originalPrice: form.originalPrice,
      expirationDate: form.expirationDate,
      imageUrl: form.imageUrl || item.imageUrl,
      co2EquivalentKg: Number((form.currentStock * 0.8).toFixed(1)),
      waterFootprintLiters: Math.round(form.currentStock * 120),
    };

    onSave(updated);
    onClose();
  };

  const handleAddStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || addQty <= 0 || !addExpiration) return;
    onAddStock(item, addQty, addExpiration);
    onClose();
  };

  return (
    <>
      {isOpen && item && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-lg w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                    mode === 'edit' ? 'bg-blue-50 text-blue-600' : 'bg-indigo-50 text-indigo-600'
                  }`}
                >
                  {mode === 'edit' ? <PencilLine className="w-5 h-5" /> : <PackagePlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold font-heading text-base text-slate-900">
                    {mode === 'edit' ? 'Editar Lote Registrado' : 'Agregar Nuevo Stock'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">{item.batchNumber} · SKU {item.sku}</p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selector: editar este lote vs. registrar stock nuevo del mismo producto */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'edit' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Editar Datos
              </button>
              <button
                type="button"
                onClick={() => setMode('addStock')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'addStock' ? 'bg-white shadow-xs text-indigo-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Agregar Nuevo Stock
              </button>
            </div>

            {mode === 'edit' ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Nombre del Producto / Alimento *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Categoría *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ProductCategory }))}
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
                      value={form.expirationDate}
                      onChange={(e) => setForm((f) => ({ ...f, expirationDate: e.target.value }))}
                      className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Stock disponible *
                    </label>
                    <input
                      type="number"
                      required
                      value={form.currentStock}
                      onChange={(e) => setForm((f) => ({ ...f, currentStock: Number(e.target.value) || 0 }))}
                      className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Unidad
                    </label>
                    <select
                      value={form.unit}
                      onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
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
                      value={form.originalPrice}
                      onChange={(e) => setForm((f) => ({ ...f, originalPrice: Number(e.target.value) || 0 }))}
                      className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    URL de Imagen
                  </label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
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
                    <span>Guardar Cambios</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAddStockSubmit} className="space-y-4">
                <div className="flex items-start gap-2.5 bg-indigo-50 border border-indigo-100 rounded-2xl px-4 py-3">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-indigo-800 leading-relaxed">
                    Esto no modifica el lote que estás viendo (<strong>{item.currentStock} {item.unit}</strong>, vence
                    el {item.expirationDate}). Se registrará como un <strong>lote adicional de "{item.name}"</strong>,
                    con su propia fecha de caducidad. FoodSaver AI prioriza automáticamente el que vence primero para
                    la rotación — cuando este lote llegue a 0 de stock, la prioridad pasará sola al nuevo.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Cantidad que ingresa *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={addQty || ''}
                    onChange={(e) => setAddQty(Number(e.target.value) || 0)}
                    placeholder={`Ej: 50 ${item.unit}`}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Fecha de Caducidad del Nuevo Stock *
                  </label>
                  <input
                    type="date"
                    required
                    value={addExpiration}
                    onChange={(e) => setAddExpiration(e.target.value)}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-500/20 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <PackagePlus className="w-4 h-4" />
                    <span>Confirmar Ingreso</span>
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
};
