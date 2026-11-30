import React from 'react';
import { X, Printer, ShieldCheck, Download, QrCode, CheckCircle2, Award } from 'lucide-react';
import { DonationRecord } from '../types';

interface CertificateModalProps {
  donation: DonationRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  donation,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !donation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1c30]/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 border border-[#eff4ff] ambient-shadow-lg space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Header with actions */}
        <div className="flex items-center justify-between pb-3 border-b border-[#eff4ff]">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#064e3b]" />
            <span className="font-heading font-bold text-sm text-[#003527]">
              Comprobante Oficial de Donación & Desvío Circular
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-lg text-[#064e3b] hover:bg-[#eff4ff] transition-colors cursor-pointer"
              title="Imprimir"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#707974] hover:bg-[#eff4ff] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Body (Clean & Document Styled) */}
        <div className="p-6 rounded-xl bg-[#f8f9ff] border border-[#eff4ff] space-y-5 text-[#0b1c30]">
          
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-bold text-lg text-[#003527]">Food Saver<span className="text-[#19775B]">.ai</span></span>
                <span className="text-[10px] bg-[#c8e6e2] text-[#003527] px-2 py-0.5 rounded font-bold">
                  ODS 12.3 HOMOLOGADO
                </span>
              </div>
              <p className="text-xs text-[#707974] mt-0.5">Certificado de Reducción de Desperdicio Alimentario</p>
            </div>

            <div className="text-right">
              <span className="text-xs font-mono font-bold text-[#064e3b] block">{donation.certificateId}</span>
              <span className="text-[11px] text-[#707974]">{donation.date}</span>
            </div>
          </div>

          <div className="border-t border-b border-[#eff4ff] py-4 space-y-3">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[#707974] block">Entidad Beneficiaria:</span>
                <p className="font-bold text-[#0b1c30] text-sm mt-0.5">{donation.partnerName}</p>
                <p className="text-[#707974]">{donation.partnerType}</p>
              </div>

              <div>
                <span className="text-[#707974] block">Valoración Fiscal Deducible:</span>
                <p className="font-bold text-[#064e3b] text-base mt-0.5">S/ {donation.taxDeductionValue.toFixed(2)}</p>
                <p className="text-[11px] text-[#707974]">Art. 17 Ley 49/2002 de Incentivos Fiscales</p>
              </div>
            </div>

            <div className="bg-white p-3 rounded-lg border border-[#eff4ff] text-xs">
              <span className="text-[#707974] block font-semibold mb-1">Detalle de Mercancía Transferida:</span>
              <p className="font-medium text-[#0b1c30]">{donation.itemsSummary}</p>
              <div className="flex items-center gap-4 mt-2 font-bold text-[#003527]">
                <span>Volumen: {donation.totalKg} kg</span>
                <span>•</span>
                <span className="text-[#064e3b]">CO2e Evitado: {donation.co2SavedKg} kg</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#404944] pt-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#064e3b]" />
              <div>
                <p className="font-bold text-[#003527]">Trazabilidad Sanitaria Verificada</p>
                <p className="text-[10px] text-[#707974]">Firma Digital: VERDANT-SHA-991823</p>
              </div>
            </div>

            <div className="w-12 h-12 bg-white p-1 rounded-md border border-[#eff4ff] flex items-center justify-center">
              <QrCode className="w-10 h-10 text-[#003527]" />
            </div>
          </div>

        </div>

        {/* Modal footer action */}
        <div className="flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#064e3b] hover:bg-[#003527] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Cerrar Comprobante
          </button>
        </div>

      </div>
    </div>
  );
};
