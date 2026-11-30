import React from 'react';
import { X, Printer, QrCode, Sparkles, CheckCircle2 } from 'lucide-react';
import { FoodItem } from '../types';

interface QrModalProps {
  item: FoodItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QrModal: React.FC<QrModalProps> = ({ item, isOpen, onClose }) => {
  if (!isOpen || !item) return null;

  const finalPrice = item.currentDiscount > 0
    ? item.originalPrice * (1 - item.currentDiscount / 100)
    : item.originalPrice;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-100 shadow-2xl space-y-5 text-center">

        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <span className="font-heading font-bold text-xs text-slate-900 uppercase tracking-wider">
            Etiqueta Inteligente de Góndola
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Label Box */}
        <div className="p-5 rounded-xl border-2 border-dashed border-green-600 bg-slate-50 space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-green-600 font-bold text-xs">
            <Sparkles className="w-4 h-4" />
            <span>OPORTUNIDAD VERDE • RESCATE</span>
          </div>

          <h3 className="font-bold text-sm text-slate-900 leading-snug">
            {item.name}
          </h3>

          <div className="bg-white p-3 rounded-lg border border-slate-100 inline-block shadow-xs">
            <QrCode className="w-28 h-28 mx-auto text-slate-900" />
            <span className="block font-mono text-[10px] text-slate-400 mt-1">{item.sku}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-bold text-green-600">S/{finalPrice.toFixed(2)}</span>
              {item.currentDiscount > 0 && (
                <span className="text-xs text-slate-400 line-through">S/{item.originalPrice.toFixed(2)}</span>
              )}
            </div>
            {item.currentDiscount > 0 && (
              <span className="inline-block bg-green-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">
                -{item.currentDiscount}% Descuento Aplicado
              </span>
            )}
          </div>

          <p className="text-[10px] text-slate-400">
            Consumir preferentemente antes de: <strong>{item.expirationDate}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => window.print()}
            className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Etiqueta</span>
          </button>
        </div>

      </div>
    </div>
  );
};
