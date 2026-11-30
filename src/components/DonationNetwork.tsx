import React, { useState } from 'react';
import { 
  HeartHandshake, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  FileText, 
  Truck,
  Leaf
} from 'lucide-react';
import { CircularPartner, DonationRecord, FoodItem } from '../types';

interface DonationNetworkProps {
  partners: CircularPartner[];
  donations: DonationRecord[];
  items: FoodItem[];
  onScheduleDispatch: (partner: CircularPartner) => void;
  onViewCertificate: (donation: DonationRecord) => void;
}

export const DonationNetwork: React.FC<DonationNetworkProps> = ({
  partners,
  donations,
  items,
  onScheduleDispatch,
  onViewCertificate,
}) => {
  const [partnerFilter, setPartnerFilter] = useState<'Todos' | 'Banco de Alimentos' | 'Comedor Social' | 'Planta de Biogás'>('Todos');

  const filteredPartners = partners.filter((p) => {
    if (partnerFilter === 'Todos') return true;
    return p.type === partnerFilter;
  });

  const totalKgDonated = donations.reduce((acc, curr) => acc + curr.totalKg, 0);
  const totalTaxDeduction = donations.reduce((acc, curr) => acc + curr.taxDeductionValue, 0);
  const totalCo2Saved = donations.reduce((acc, curr) => acc + curr.co2SavedKg, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* Top Banner: Circular Network Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Alertas de Vencimiento & Red de Donaciones
            </h1>
            <span className="bg-emerald-50 text-emerald-600 text-xs font-bold px-3 py-1 rounded-full border border-emerald-100 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Red Verificada
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Canalización solidaria a bancos de alimentos, comedores comunitarios y plantas de biogás con trazabilidad fiscal.
          </p>
        </div>

        <button
          onClick={() => onScheduleDispatch(partners[0])}
          className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-green-500/20 cursor-pointer self-start md:self-auto"
        >
          <Truck className="w-4 h-4" />
          <span>Programar Retiro</span>
        </button>
      </div>

      {/* Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Donado Acumulado</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-slate-900">
            {totalKgDonated.toLocaleString('es-ES')} <span className="text-sm font-normal text-slate-400">kg de alimentos</span>
          </div>
          <span className="text-xs text-green-600 font-semibold mt-2 block">
            Equivalente a más de {(totalKgDonated * 2.4).toFixed(0)} raciones servidas
          </span>
        </div>

        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Deducción Fiscal Obtenida</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-slate-900">
            S/ {totalTaxDeduction.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-400 font-medium mt-2 block">
            Certificados oficiales para el Impuesto sobre Sociedades
          </span>
        </div>

        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">CO2e Evitado por Donación</span>
          <div className="mt-2 text-2xl sm:text-3xl font-bold font-heading text-emerald-600 flex items-center gap-1.5">
            <Leaf className="w-6 h-6 text-emerald-500" /> {totalCo2Saved.toFixed(1)} <span className="text-sm font-normal text-slate-400">kg CO2e</span>
          </div>
          <span className="text-xs text-slate-400 font-medium mt-2 block">
            100% desvío de vertedero municipal
          </span>
        </div>
      </div>

      {/* Directory of Verified Partners */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-heading text-slate-900">
              Organizaciones y Aliados Circulares
            </h2>
            <p className="text-xs text-slate-400">
              Entidades homologadas para recepción de excedentes y trazabilidad sanitaria.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {(['Todos', 'Banco de Alimentos', 'Comedor Social', 'Planta de Biogás'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setPartnerFilter(type)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  partnerFilter === type
                    ? 'bg-green-600 text-white font-semibold shadow-xs shadow-green-500/30'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredPartners.map((partner) => (
            <div
              key={partner.id}
              className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <img
                    src={partner.avatarUrl}
                    alt={partner.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-100"
                  />
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    partner.status === 'Disponible'
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      : 'bg-orange-50 text-orange-600 border border-orange-200'
                  }`}>
                    {partner.status}
                  </span>
                </div>

                <h3 className="font-bold font-heading text-sm sm:text-base text-slate-900 mt-3 leading-snug">
                  {partner.name}
                </h3>
                <span className="text-xs font-semibold text-green-600 block mt-0.5">
                  {partner.type}
                </span>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-green-500" />
                    <span>A {partner.distanceKm} km de distancia</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Phone className="w-3.5 h-3.5 text-green-500" />
                    <span>{partner.phone} ({partner.contactPerson})</span>
                  </div>
                </div>

                {/* Accepted categories tags */}
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Acepta categorías:</span>
                  <div className="flex flex-wrap gap-1">
                    {partner.acceptedCategories.slice(0, 3).map((cat) => (
                      <span key={cat} className="text-[10px] bg-slate-50 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => onScheduleDispatch(partner)}
                  className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs shadow-green-500/20"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Programar Entrega</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Historic Donations Log & Certified Receipts */}
      <div className="bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold font-heading text-base text-slate-900">
              Registro Oficial de Despachos & Certificados Fiscales
            </h3>
            <p className="text-xs text-slate-400">
              Historial de transferencias solidarias con código único de verificación ambiental.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Código & Certificado</th>
                <th className="px-6 py-4">Destinatario</th>
                <th className="px-6 py-4">Detalle Alimentos</th>
                <th className="px-6 py-4">Volumen</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Deducción Fiscal</th>
                <th className="px-6 py-4 text-right">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.map((don) => (
                <tr key={don.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-green-600">{don.id}</span>
                    <span className="block text-[11px] font-mono text-slate-400">{don.certificateId}</span>
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{don.partnerName}</p>
                    <p className="text-[11px] text-slate-400">{don.partnerType}</p>
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {don.itemsSummary}
                  </td>

                  <td className="px-6 py-4 font-bold text-slate-900">
                    {don.totalKg} kg
                  </td>

                  <td className="px-6 py-4 text-slate-500">
                    {don.date}
                  </td>

                  <td className="px-6 py-4">
                    <span className="font-semibold text-emerald-600">
                      S/{don.taxDeductionValue.toFixed(2)}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onViewCertificate(don)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-green-600" />
                      <span>Ver Certificado</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

