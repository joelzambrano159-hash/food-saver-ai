import React, { useState } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  Leaf, 
  DollarSign, 
  RefreshCw, 
  Send,
  HeartHandshake
} from 'lucide-react';
import { AiRecommendation, FoodItem } from '../types';

interface AiConsultantProps {
  items: FoodItem[];
  recommendations: AiRecommendation[];
  onApplyRecommendation: (rec: AiRecommendation) => void;
}

export const AiConsultant: React.FC<AiConsultantProps> = ({
  items,
  recommendations,
  onApplyRecommendation,
}) => {
  const [selectedScenario, setSelectedScenario] = useState<'discount' | 'donation' | 'kitchen' | 'biogas'>('discount');
  const [customSurplusKg, setCustomSurplusKg] = useState<number>(150);
  const [customCategory, setCustomCategory] = useState<string>('Frutas y Verduras');
  const [customCostPerKg, setCustomCostPerKg] = useState<number>(3.5);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [consultantPrompt, setConsultantPrompt] = useState<string>('');
  const [aiChatLog, setAiChatLog] = useState<Array<{ sender: 'user' | 'ai'; text: string; time: string }>>([
    {
      sender: 'ai',
      text: '¡Hola! Soy tu Consultor Senior de Sostenibilidad y Economía Circular. He analizado el flujo de inventario de tus sucursales. Te sugiero revisar la sobreoferta de panadería y activar la venta preventiva de salmón.',
      time: '10:00',
    },
  ]);

  // Simulation calculations based on inputs
  const simulatedTotalValue = customSurplusKg * customCostPerKg;
  
  // Scenario metrics
  const scenarioResults = {
    discount: {
      name: 'Venta Flash con Descuento Dinámico (40%)',
      recoveredEuros: simulatedTotalValue * 0.60,
      co2SavedKg: customSurplusKg * 2.1,
      recoveryRate: 92,
      strategy: 'Etiquetado en góndola y notificación automática a usuarios de la app de fidelización.',
    },
    donation: {
      name: 'Donación Directa a Banco de Alimentos',
      recoveredEuros: simulatedTotalValue * 0.35, // Deducción fiscal
      co2SavedKg: customSurplusKg * 2.4,
      recoveryRate: 100,
      strategy: 'Deducción fiscal directa en el Impuesto de Sociedades + certificado de impacto social ODS 12.3.',
    },
    kitchen: {
      name: 'Revalorización en Cocina Central / Bistro',
      recoveredEuros: simulatedTotalValue * 1.80, // Margen de transformación
      co2SavedKg: customSurplusKg * 1.9,
      recoveryRate: 85,
      strategy: 'Procesamiento en ensaladas preparadas, mermeladas artesanales y caldos concentrados.',
    },
    biogas: {
      name: 'Valorización Energética & Biogás',
      recoveredEuros: simulatedTotalValue * 0.15,
      co2SavedKg: customSurplusKg * 1.2,
      recoveryRate: 100,
      strategy: 'Conversión de mermas orgánicas no aptas para consumo en biometano y biofertilizante.',
    },
  };

  const handleAskConsultant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultantPrompt.trim()) return;

    const userMsg = consultantPrompt;
    setConsultantPrompt('');
    setAiChatLog((prev) => [
      ...prev,
      { sender: 'user', text: userMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ]);

    setIsSimulating(true);
    setTimeout(() => {
      let aiResponse = `Para optimizar ${userMsg.toLowerCase()}, recomiendo aplicar una jerarquía circular: 1º Venta preventiva al 40% en las primeras 12h, 2º Si restan menos de 8h, donar al Banco de Alimentos con deducción fiscal certificada. Esto maximiza el retorno financiero y minimiza la huella de carbono.`;
      if (userMsg.toLowerCase().includes('pan') || userMsg.toLowerCase().includes('panaderia')) {
        aiResponse = `En panadería el desperdicio suele concentrarse a última hora. Sugiero packs sorpresa "Rescate Verde" de 19:30 a 21:00h con 60% de descuento. Tasa de conversión estimada: 95%.`;
      } else if (userMsg.toLowerCase().includes('pescado') || userMsg.toLowerCase().includes('carne')) {
        aiResponse = `Para carnes y pescados frescos, el impacto de CO2 es crítico (hasta 13.5 kg CO2e/kg). Recomiendo congelación controlada certificada antes de las 18h o cocina central para menús ejecutivos.`;
      }

      setAiChatLog((prev) => [
        ...prev,
        { sender: 'ai', text: aiResponse, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ]);
      setIsSimulating(false);
    }, 600);
  };

  const activeResult = scenarioResults[selectedScenario];

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      
      {/* Title & Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Consultor Predictivo de Mermas
            </h1>
            <span className="bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-blue-100">
              <Sparkles className="w-3.5 h-3.5" /> Modelo IA v4.2
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Simulador de decisiones circulares, cálculo de valor de rescate y optimización de compras.
          </p>
        </div>
      </div>

      {/* Grid: AI Simulator & Decision Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 cols: Scenario Simulator */}
        <div className="lg:col-span-7 bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                  Simulador de Estrategias Circulares
                </h2>
                <p className="text-xs text-slate-400">
                  Compara el retorno financiero, beneficio fiscal y huella de carbono de cada vía de rescate.
                </p>
              </div>
            </div>
          </div>

          {/* Input Parameters for Simulation */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Volumen (kg)
              </label>
              <input
                type="number"
                value={customSurplusKg}
                onChange={(e) => setCustomSurplusKg(Number(e.target.value) || 0)}
                className="w-full bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Categoría
              </label>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="w-full bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="Frutas y Verduras">Frutas y Verduras</option>
                <option value="Carnes y Pescados">Carnes y Pescados</option>
                <option value="Lácteos y Derivados">Lácteos y Derivados</option>
                <option value="Panadería">Panadería y Pastelería</option>
                <option value="Platos Preparados">Platos Preparados</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Costo Base (S/ / kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={customCostPerKg}
                onChange={(e) => setCustomCostPerKg(Number(e.target.value) || 0)}
                className="w-full bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Scenario Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'discount', label: 'Venta Flash 40%', icon: DollarSign },
              { id: 'donation', label: 'Donación Social', icon: HeartHandshake },
              { id: 'kitchen', label: 'Cocina Circular', icon: Sparkles },
              { id: 'biogas', label: 'Biogás / Compost', icon: Leaf },
            ].map((scen) => {
              const Icon = scen.icon;
              const active = selectedScenario === scen.id;
              return (
                <button
                  key={scen.id}
                  onClick={() => setSelectedScenario(scen.id as any)}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-white text-slate-700 border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-blue-600'}`} />
                  <p className="text-xs font-bold mt-1.5 leading-tight">{scen.label}</p>
                </button>
              );
            })}
          </div>

          {/* Simulated Impact Output Card */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                Resultado Proyectado • {activeResult.name}
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                {activeResult.recoveryRate}% Éxito
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[11px] text-slate-400 block font-medium">Valor Recuperado</span>
                <span className="text-lg font-bold font-heading text-slate-900 mt-0.5 block">
                  S/ {activeResult.recoveredEuros.toFixed(2)}
                </span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[11px] text-slate-400 block font-medium">CO2e Evitado</span>
                <span className="text-lg font-bold font-heading text-emerald-600 flex items-center gap-1 mt-0.5">
                  <Leaf className="w-4 h-4 text-emerald-500" /> {activeResult.co2SavedKg.toFixed(1)} kg
                </span>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[11px] text-slate-400 block font-medium">Valor Base</span>
                <span className="text-lg font-bold font-heading text-slate-500 mt-0.5 block">
                  S/ {simulatedTotalValue.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              <strong className="text-slate-900">Estrategia Óptima:</strong> {activeResult.strategy}
            </p>
          </div>

          {/* Active AI Recommendations List */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold font-heading text-slate-900">
              Recomendaciones Automáticas del Sistema
            </h3>
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                    <span className="text-[10px] font-bold bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full border border-orange-100">
                      Impacto {rec.impact}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{rec.description}</p>
                </div>

                <button
                  onClick={() => onApplyRecommendation(rec)}
                  className="shrink-0 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs shadow-blue-500/20"
                >
                  {rec.actionLabel}
                </button>
              </div>
            ))}
          </div>

        </div>

        {/* Right 5 cols: AI Interactive Chat & Diagnostics Advisor */}
        <div className="lg:col-span-5 bg-white rounded-[2rem] p-6 sm:p-7 border border-slate-100 shadow-sm flex flex-col justify-between h-[640px]">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-4 h-4 text-blue-100" />
                </div>
                <div>
                  <h3 className="font-bold font-heading text-sm text-slate-900">
                    Asistente de Consulta ESG & Mermas
                  </h3>
                  <p className="text-[11px] text-slate-400">Especialista en normativa ODS 12.3</p>
                </div>
              </div>
            </div>

            {/* Chat message bubbles */}
            <div className="py-4 space-y-3 overflow-y-auto max-h-[460px] pr-1">
              {aiChatLog.map((msg, index) => (
                <div
                  key={index}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-xs shadow-xs'
                        : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
                </div>
              ))}

              {isSimulating && (
                <div className="flex items-center gap-2 text-xs text-blue-600 py-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Analizando matriz de rentabilidad y normativas...</span>
                </div>
              )}
            </div>
          </div>

          {/* Chat input box */}
          <form onSubmit={handleAskConsultant} className="pt-3 border-t border-slate-100">
            <div className="relative flex items-center">
              <input
                type="text"
                value={consultantPrompt}
                onChange={(e) => setConsultantPrompt(e.target.value)}
                placeholder="Pregunta sobre mermas, deducciones, ODS..."
                className="w-full bg-slate-50 text-xs text-slate-900 placeholder-slate-400 pl-4 pr-11 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-2 p-1.5 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-400">
              <span>Sugerencias:</span>
              <button
                type="button"
                onClick={() => setConsultantPrompt('¿Cómo deducir fiscalmente la donación de lácteos?')}
                className="hover:text-blue-600 underline cursor-pointer"
              >
                Deducciones
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => setConsultantPrompt('¿Qué hacer con pan sobrante del día?')}
                className="hover:text-blue-600 underline cursor-pointer"
              >
                Panadería
              </button>
            </div>
          </form>
        </div>

      </div>

    </div>
  );
};

