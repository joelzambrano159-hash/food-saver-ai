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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1c30]/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-[#eff4ff] ambient-shadow-lg space-y-5 text-center">
        
        <div className="flex items-center justify-between pb-2 border-b border-[#eff4ff]">
          <span className="font-heading font-bold text-xs text-[#003527] uppercase tracking-wider">
            Etiqueta Inteligente de Góndola
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#707974] hover:bg-[#eff4ff] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Label Box */}
        <div className="p-5 rounded-xl border-2 border-dashed border-[#064e3b] bg-[#f8f9ff] space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-[#064e3b] font-bold text-xs">
            <Sparkles className="w-4 h-4" />
            <span>OPORTUNIDAD VERDE • RESCATE</span>
          </div>

          <h3 className="font-bold text-sm text-[#0b1c30] leading-snug">
            {item.name}
          </h3>

          <div className="bg-white p-3 rounded-lg border border-[#eff4ff] inline-block shadow-xs">
            <QrCode className="w-28 h-28 mx-auto text-[#003527]" />
            <span className="block font-mono text-[10px] text-[#707974] mt-1">{item.sku}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-bold text-[#064e3b]">S/{finalPrice.toFixed(2)}</span>
              {item.currentDiscount > 0 && (
                <span className="text-xs text-[#707974] line-through">S/{item.originalPrice.toFixed(2)}</span>
              )}
            </div>
            {item.currentDiscount > 0 && (
              <span className="inline-block bg-[#064e3b] text-white text-[11px] font-bold px-2 py-0.5 rounded">
                -{item.currentDiscount}% Descuento Aplicado
              </span>
            )}
          </div>

          <p className="text-[10px] text-[#707974]">
            Consumir preferentemente antes de: <strong>{item.expirationDate}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => window.print()}
            className="flex-1 py-2.5 bg-[#064e3b] hover:bg-[#003527] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Etiqueta</span>
          </button>
        </div>

      </div>
    </div>
  );
};
