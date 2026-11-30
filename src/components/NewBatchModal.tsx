import React, { useEffect, useMemo, useState } from 'react';
import { X, Package, Check, Info } from 'lucide-react';
import { FoodItem, ProductCategory } from '../types';
import { findMatchingProduct } from '../Utils/productGrouping';
import { suggestImage } from '../Utils/productImage';
import { ProductImagePicker } from './ProductImagePicker';

interface NewBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBatch: (newItem: FoodItem) => void;
  selectedBranchName: string;
  // Inventario actual: sirve para detectar si el producto que se está registrando ya
  // existe (por nombre), avisar al usuario y prellenar sus datos — así un segundo
  // lote del mismo producto (con otra fecha de caducidad) no se siente como
  // "registrar todo de cero" ni se confunde con un producto distinto.
  items: FoodItem[];
}

// Fecha de caducidad sugerida por defecto: una semana desde hoy (formato AAAA-MM-DD, hora local).
const defaultExpiry = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const NewBatchModal: React.FC<NewBatchModalProps> = ({
  isOpen,
  onClose,
  onAddBatch,
  selectedBranchName,
  items,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Frutas y Verduras');
  const [stock, setStock] = useState<number>(50);
  const [unit, setUnit] = useState('kg');
  const [originalPrice, setOriginalPrice] = useState<number>(4.5);
  const [expirationDate, setExpirationDate] = useState(defaultExpiry);
  // Foto propia (URL o archivo). Si es null, la imagen sale sola del nombre y la categoría.
  const [customImage, setCustomImage] = useState<string | null>(null);
  // Foto encontrada en internet por el nombre del producto (null = usar el ícono).
  const [foundImage, setFoundImage] = useState<string | null>(null);

  // Producto existente que calza con el nombre tipeado (si lo hay). La búsqueda es
  // sobre un arreglo chico en memoria, así que no hace falta debounce.
  const matchedProduct = useMemo(() => findMatchingProduct(items, name), [items, name]);

  const suggestion = useMemo(() => suggestImage(name, category), [name, category]);

  // Solo prellenamos UNA VEZ al detectar el calce (no en cada letra que se tipea),
  // para no pelear con lo que el usuario ya haya tocado a mano.
  const [appliedMatchId, setAppliedMatchId] = useState<string | null>(null);
  useEffect(() => {
    if (matchedProduct && matchedProduct.id !== appliedMatchId) {
      setCategory(matchedProduct.category);
      setUnit(matchedProduct.unit);
      setAppliedMatchId(matchedProduct.id);
    }
  }, [matchedProduct, appliedMatchId]);

  const resetForm = () => {
    setName('');
    setCategory('Frutas y Verduras');
    setStock(50);
    setUnit('kg');
    setOriginalPrice(4.5);
    setExpirationDate(defaultExpiry());
    setCustomImage(null);
    setFoundImage(null);
    setAppliedMatchId(null);
  };

  const handleClose = () => {
    onClose();
    resetForm();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const skuPrefix = category.slice(0, 3).toUpperCase();

    const newItem: FoodItem = {
      id: `item-${Date.now()}`,
      name: name.trim(),
      category,
      // Mismo SKU que el producto existente, si lo hay — refuerza que es el MISMO
      // producto, solo que con otro lote y otra fecha de caducidad.
      sku: matchedProduct ? matchedProduct.sku : `${skuPrefix}-${randomSuffix}`,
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
      imageUrl: customImage ?? matchedProduct?.imageUrl ?? foundImage ?? suggestion.src,
      co2EquivalentKg: Number((stock * 0.8).toFixed(1)),
      waterFootprintLiters: Math.round(stock * 120),
      suggestedAction: matchedProduct
        ? 'Lote adicional del mismo producto — FoodSaver prioriza automáticamente el que vence primero'
        : 'Monitoreo preventivo estándar',
      batchNumber: `LOTE-${new Date().getDate()}${new Date().getMonth() + 1}-${skuPrefix}`,
    };

    onAddBatch(newItem);
    handleClose();
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-lg w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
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
                onClick={handleClose}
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
                  className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:border-green-500 focus:outline-none"
                />
              </div>

              {matchedProduct && (
                <div className="flex items-start gap-2.5 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Ya tienes <strong>{matchedProduct.currentStock} {matchedProduct.unit}</strong> de este producto
                    registrados (lote {matchedProduct.batchNumber}, vence el {matchedProduct.expirationDate}). Este
                    registro se guardará como un <strong>lote adicional del mismo producto</strong> — no lo duplica.
                    Si las fechas de caducidad son distintas, FoodSaver AI priorizará automáticamente el que venza
                    primero para la rotación.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Categoría *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-green-500 focus:outline-none cursor-pointer"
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
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-green-500 focus:outline-none"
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
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-green-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Unidad
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-green-500 focus:outline-none cursor-pointer"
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
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-green-500 focus:outline-none"
                  />
                </div>
              </div>

              <ProductImagePicker
                name={name}
                onAutoChange={setFoundImage}
                suggestion={suggestion}
                inheritedSrc={matchedProduct?.imageUrl ?? null}
                custom={customImage}
                onChange={setCustomImage}
              />

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-all shadow-md shadow-green-500/20 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{matchedProduct ? 'Guardar como Nuevo Lote' : 'Guardar Lote'}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </>
  );
};
