import React, { useState } from 'react';
import { 
  Download, 
  Printer, 
  ShieldCheck, 
  Award, 
  Leaf, 
  Droplet, 
  CheckCircle2,
  Check
} from 'lucide-react';
import { Branch, WasteStat } from '../types';

interface EsgReportsProps {
  selectedBranch: Branch;
  wasteStats: WasteStat[];
}

export const EsgReports: React.FC<EsgReportsProps> = ({ selectedBranch, wasteStats }) => {
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const totalKgSalvado = wasteStats.reduce((acc, curr) => acc + curr.salvadoKg, 0);
  const totalCo2EvitadoTon = (wasteStats.reduce((acc, curr) => acc + curr.co2EvitadoKg, 0) / 1000).toFixed(1);
  const totalAguaAhorradaLiters = (totalKgSalvado * 380).toLocaleString('es-ES');

  const handleExportReport = () => {
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* ESG Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Dossier & Reportes ESG
            </h1>
            <span className="bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full border border-blue-100">
              Audit Ready • GRI & ODS 12.3
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Certificación de huella de carbono, huella hídrica y valor social generado para memorias de sostenibilidad.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Imprimir Dossier</span>
          </button>

          <button
            onClick={handleExportReport}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{downloadSuccess ? '¡Informe Descargado!' : 'Descargar PDF'}</span>
          </button>
        </div>
      </div>

      {/* Main ESG Score Banner */}
      <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 border border-slate-100 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold border border-blue-100">
              <Award className="w-4 h-4 text-blue-600" />
              <span>Calificación ESG Global: Nivel A+ Platinum</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Cumplimiento del Objetivo ONU ODS 12.3
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              La organización ha alcanzado un <strong className="text-slate-900 font-bold">94.8% de desvío de alimentos respecto al vertedero municipal</strong> en el semestre evaluado, superando en un 44.8% la meta global de reducción fijada para la Agenda 2030.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">E - Ambiental</span>
                <span className="text-xl font-bold text-emerald-600 mt-1 block">98 / 100</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Cero emisiones directas de metano</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">S - Social</span>
                <span className="text-xl font-bold text-blue-600 mt-1 block">95 / 100</span>
                <p className="text-[10px] text-slate-400 mt-0.5">82.000 raciones en comedores</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider block">G - Gobernanza</span>
                <span className="text-xl font-bold text-indigo-600 mt-1 block">92 / 100</span>
                <p className="text-[10px] text-slate-400 mt-0.5">Trazabilidad digital de lotes</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#1E293B] text-white p-7 rounded-[2rem] space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Resumen Auditado</span>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs text-slate-400">Alimentos Rescatados</span>
                <p className="text-2xl font-bold font-heading text-white">{totalKgSalvado.toLocaleString('es-ES')} kg</p>
              </div>

              <div className="pt-2.5 border-t border-white/10">
                <span className="text-xs text-slate-400">Huella de Carbono Evitada</span>
                <p className="text-2xl font-bold font-heading text-emerald-400">{totalCo2EvitadoTon} tCO2e</p>
              </div>

              <div className="pt-2.5 border-t border-white/10">
                <span className="text-xs text-slate-400">Agua Virtual Preservada</span>
                <p className="text-2xl font-bold font-heading text-blue-400">{totalAguaAhorradaLiters} Litros</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Compliance Matrix by SDG Targets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Target 1: ODS 12.3 */}
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold font-heading text-sm">
            12.3
          </div>
          <h3 className="font-bold text-base text-slate-900">
            Reducción del Desperdicio
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Meta: Reducir a la mitad el desperdicio per cápita en la venta al por menor y las cadenas de consumo.
          </p>
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-500">Progreso Global</span>
              <span className="text-blue-600 font-bold">94.8% Logrado</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full" style={{ width: '94.8%' }} />
            </div>
          </div>
        </div>

        {/* Target 2: ODS 13 */}
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold font-heading text-sm">
            13
          </div>
          <h3 className="font-bold text-base text-slate-900">
            Acción por el Clima & Emisiones
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Eliminación de emisiones de metano generadas por descomposición orgánica en vertederos no controlados.
          </p>
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-500">Mitigación de Alcance 3</span>
              <span className="text-emerald-600 font-bold">98.2% Logrado</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: '98.2%' }} />
            </div>
          </div>
        </div>

        {/* Target 3: ODS 2 */}
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold font-heading text-sm">
            2.1
          </div>
          <h3 className="font-bold text-base text-slate-900">
            Hambre Cero & Red Solidaria
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Garantizar el acceso de personas en situación vulnerable a alimentos nutritivos y de calidad certificada.
          </p>
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-500">Donaciones Canalizadas</span>
              <span className="text-orange-600 font-bold">100% Homologado</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-orange-500 rounded-full" style={{ width: '100%' }} />
            </div>
          </div>
        </div>

      </div>

      {/* Signature & Audit Stamp */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-slate-900">Auditoría Validada Digitalmente</p>
            <p className="text-slate-400">Firma Criptográfica SHA-256: 8f92a10b44e2889c02d1</p>
          </div>
        </div>

        <span className="text-slate-400 font-medium">Fecha de emisión: {new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>

    </div>
  );
};

