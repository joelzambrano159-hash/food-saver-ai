import React, { useState } from 'react';
import { BarChart3, Upload, TrendingUp } from 'lucide-react';
import { calculateAllRatios, FinancialData, RatioResults } from '../utils/Calculos/ratioCalculations';
import { interpretRatios } from '../utils/Calculos/ratioInterpretation';

export const FinancialAnalysis: React.FC = () => {
  const [financialData, setFinancialData] = useState<FinancialData | null>(null);
  const [ratios, setRatios] = useState<RatioResults | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        // Aquí iría la lógica de lectura de Excel
        // Por ahora usamos datos de ejemplo
        alert('Sistema de carga de Excel en desarrollo');
      } catch (error) {
        console.error('Error al procesar archivo:', error);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCalculate = () => {
    // Datos de ejemplo para prueba
    const sampleData: FinancialData = {
      activosCorrientes: 50000,
      activosNoCorrientes: 100000,
      inventarios: 15000,
      activosTotales: 150000,
      pasivosCorrientes: 30000,
      pasivosNoCorrientes: 40000,
      pasivosTotales: 70000,
      patrimonio: 80000,
      ingresosTotales: 200000,
      utilidadNeta: 20000,
      inversion: 50000,
    };

    setFinancialData(sampleData);
    const calculatedRatios = calculateAllRatios(sampleData);
    setRatios(calculatedRatios);

    // Guardar en historial
    setHistory([
      ...history,
      { date: new Date().toLocaleDateString(), ratios: calculatedRatios }
    ]);
  };

  const interpretations = ratios ? interpretRatios(ratios) : [];

  return (
    <div className="p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <BarChart3 className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-slate-900">Análisis Financiero</h1>
        </div>
        <p className="text-slate-600">Calcula e interpreta tus ratios financieros</p>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm mb-8 border border-slate-200">
        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-blue-300 rounded-xl cursor-pointer hover:bg-blue-50 transition-colors">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <Upload className="w-8 h-8 text-blue-600 mb-2" />
            <p className="text-sm text-slate-600">Sube tu archivo Excel con EE.FF</p>
            <p className="text-xs text-slate-500">o haz click para seleccionar</p>
          </div>
          <input type="file" className="hidden" accept=".xlsx,.xls" onChange={handleFileUpload} />
        </label>

        <button
          onClick={handleCalculate}
          className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          <TrendingUp className="w-5 h-5" />
          Calcular Ratios
        </button>
      </div>

      {/* Ratios Display */}
      {ratios && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {interpretations.map((interp, idx) => (
            <div key={idx} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-bold text-slate-900">{interp.nombre}</h3>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  interp.estado === 'Bueno' ? 'bg-green-100 text-green-700' :
                  interp.estado === 'Neutral' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {interp.estado}
                </span>
              </div>
              <p className="text-2xl font-bold text-blue-600 mb-2">{interp.valor}%</p>
              <p className="text-sm text-slate-600 mb-3">{interp.interpretacion}</p>
              <p className="text-xs bg-slate-50 p-2 rounded text-slate-700">💡 {interp.recomendacion}</p>
            </div>
          ))}
        </div>
      )}

      {/* Historial */}
      {history.length > 0 && (
        <div className="mt-8 bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Historial</h2>
          <div className="space-y-2">
            {history.map((item, idx) => (
              <div key={idx} className="flex justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-600">{item.date}</span>
                <button className="text-blue-600 hover:text-blue-700 font-medium text-sm">Ver detalles</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};