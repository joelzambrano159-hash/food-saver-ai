import React, { useEffect, useState } from 'react';
import { X, ShoppingCart, Check } from 'lucide-react';
import { FoodItem } from '../types';

interface SaleModalProps {
  item: FoodItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmSale: (item: FoodItem, quantity: number) => void;
}

// Registra una venta real: resta del stock del lote directamente, sin que el
// usuario tenga que entrar a "Editar Datos" y reescribir el número final a mano.
// Así el stock baja "de forma normal", venta por venta — y cuando llega a 0, el
// lote queda marcado como Agotado y la prioridad de rotación (FEFO) pasa sola al
// siguiente lote del mismo producto.
export const SaleModal: React.FC<SaleModalProps> = ({ item, isOpen, onClose, onConfirmSale }) => {
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (item && isOpen) {
      setQuantity(item.currentStock > 0 ? 1 : 0);
    }
  }, [item, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || quantity <= 0 || quantity > item.currentStock) return;
    onConfirmSale(item, quantity);
    onClose();
  };

  const remaining = item ? Math.max(0, item.currentStock - quantity) : 0;
  const quickOptions = item ? [1, 5, 10].filter((q) => q < item.currentStock) : [];

  return (
    <>
      {isOpen && item && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] max-w-md w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5">

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold font-heading text-base text-slate-900">Registrar Venta</h3>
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

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <p className="text-sm font-semibold text-slate-900">{item.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Stock disponible: <span className="font-bold text-slate-800">{item.currentStock} {item.unit}</span>
              </p>
            </div>

            {item.currentStock === 0 ? (
              <p className="text-xs text-slate-500 text-center py-2">
                Este lote ya no tiene stock disponible para vender.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Cantidad vendida *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={item.currentStock}
                    value={quantity || ''}
                    onChange={(e) => setQuantity(Math.min(item.currentStock, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    Quedarían <span className="font-semibold text-slate-600">{remaining} {item.unit}</span> en este lote.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {quickOptions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuantity(q)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {q} {item.unit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setQuantity(item.currentStock)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    Todo ({item.currentStock})
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirmar Venta</span>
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
