import React, { useState } from 'react';
import { X, Percent, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { FoodItem } from '../types';

interface DiscountModalProps {
  item: FoodItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (item: FoodItem, discountPercent: number) => void;
}

export const DiscountModal: React.FC<DiscountModalProps> = ({
  item,
  isOpen,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !item) return null;

  const [discount, setDiscount] = useState<number>(item.currentDiscount || 35);

  const finalPrice = item.originalPrice * (1 - discount / 100);
  const totalStockValue = finalPrice * item.currentStock;

  const handleSave = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#16a34a', '#059669', '#34d399']
    });
    onConfirm(item, discount);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-md w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-heading text-base text-slate-900">
                Aplicar Descuento Dinámico
              </h3>
              <p className="text-xs text-slate-400">Venta preventiva antes de la caducidad</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Product preview */}
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
          <img
            src={item.imageUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200"
          />
          <div>
            <p className="font-semibold text-xs sm:text-sm text-slate-900">{item.name}</p>
            <p className="text-[11px] text-slate-400">Lote: {item.batchNumber} • Stock: {item.currentStock} {item.unit}</p>
          </div>
        </div>

        {/* Preset percentage pills */}
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Seleccionar Descuento
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[20, 35, 50, 60].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDiscount(pct)}
                className={`py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                  discount === pct
                    ? 'bg-green-600 text-white shadow-md shadow-green-500/20'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                -{pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Price projection */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Precio original unitario:</span>
            <span className="line-through text-slate-400">S/{item.originalPrice.toFixed(2)}</span>
          </div>

          <div className="flex items-center justify-between text-sm font-bold text-slate-900">
            <span>Nuevo precio en góndola / app:</span>
            <span className="text-lg text-emerald-600 font-heading font-bold">S/{finalPrice.toFixed(2)}</span>
          </div>

          <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-200 text-slate-500">
            <span>Valor recuperado proyectado:</span>
            <span className="font-bold text-slate-900">S/{totalStockValue.toFixed(2)}</span>
          </div>
        </div>

        {/* Modal Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-all shadow-md shadow-green-500/20 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Publicar Oferta</span>
          </button>
        </div>

      </div>
    </div>
  );
};

