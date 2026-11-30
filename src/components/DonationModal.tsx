import React, { useState } from 'react';
import { X, HeartHandshake, Truck, ShieldCheck, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { FoodItem, CircularPartner } from '../types';

interface DonationModalProps {
  item: FoodItem | null;
  partner: CircularPartner | null;
  partners: CircularPartner[];
  isOpen: boolean;
  onClose: () => void;
  onConfirmDonation: (item: FoodItem | null, partner: CircularPartner, quantityKg: number) => void;
}

export const DonationModal: React.FC<DonationModalProps> = ({
  item,
  partner,
  partners,
  isOpen,
  onClose,
  onConfirmDonation,
}) => {
  if (!isOpen) return null;

  const [selectedPartner, setSelectedPartner] = useState<CircularPartner>(partner || partners[0]);
  const [quantity, setQuantity] = useState<number>(item ? item.currentStock : 50);

  const handleConfirm = () => {
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#2563eb', '#4f46e5', '#10b981']
    });
    onConfirmDonation(item, selectedPartner, quantity);
    onClose();
  };

  const estimatedMeals = (quantity * 2.5).toFixed(0);
  const estimatedTaxDeduction = (quantity * 3.20).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-lg w-full p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-heading text-base text-slate-900">
                Programar Entrega a Red Circular
              </h3>
              <p className="text-xs text-slate-400">Canalización solidaria con certificado ODS</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected food item preview if applicable */}
        {item && (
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
        )}

        {/* Select Destination Partner */}
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Organización Receptora
          </label>
          <select
            value={selectedPartner.id}
            onChange={(e) => {
              const found = partners.find((p) => p.id === e.target.value);
              if (found) setSelectedPartner(found);
            }}
            className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:border-green-500 focus:outline-none cursor-pointer"
          >
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type} - {p.distanceKm} km)
              </option>
            ))}
          </select>
        </div>

        {/* Quantity to dispatch */}
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Cantidad a Despachar (kg / unidades)
          </label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value) || 0)}
            className="w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-green-500 focus:outline-none"
          />
        </div>

        {/* Social and Environmental Impact Summary */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Impacto social estimado:</span>
            <span className="font-bold text-green-600">~{estimatedMeals} raciones de alimento</span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Deducción fiscal certificada:</span>
            <span className="font-bold text-emerald-600">S/ {estimatedTaxDeduction}</span>
          </div>

          <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-200 text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-green-500" />
              Emisión de comprobante legal automático
            </span>
            <span className="font-semibold text-slate-700">Retiro en 2h</span>
          </div>
        </div>

        {/* Actions */}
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
            onClick={handleConfirm}
            className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-all shadow-md shadow-green-500/20 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Truck className="w-4 h-4" />
            <span>Confirmar Despacho</span>
          </button>
        </div>

      </div>
    </div>
  );
};

