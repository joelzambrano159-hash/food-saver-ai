import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Scale,
  Droplet,
  Landmark,
  Target,
  DollarSign,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Gauge,
  Waves,
  FileSpreadsheet,
  Sparkles,
  Upload,
  Download,
  Loader2,
  CircleCheck,
  ChevronDown,
} from 'lucide-react';
import { calculateAllRatios, FinancialData } from '../Utils/ratioCalculations';
import { interpretRatios, RatioInterpretation } from '../Utils/ratioInterpretation';
import { parseFinancialExcel, downloadFinancialTemplate } from '../Utils/excelImport';

type EstadoType = 'Bueno' | 'Neutral' | 'Malo';

interface RatioMeta {
  icon: typeof Scale;
  suffix: 'x' | '%' | '%raw';
  // Explicación en una línea de qué mide el indicador (contenido didáctico fijo).
  queMide: string;
  // Escala y zonas usadas solo para dibujar el gauge visual; los umbrales calzan
  // exactamente con los que ya definen "Bueno/Neutral/Malo" en ratioInterpretation.ts.
  scaleMax: number;
  zones: { estado: EstadoType; min: number; max: number }[];
}

const RATIO_META: Record<string, RatioMeta> = {
  'Razón Corriente': {
    icon: Scale,
    suffix: 'x',
    queMide: 'Activos líquidos disponibles por cada sol de deuda a corto plazo.',
    scaleMax: 2.5,
    zones: [
      { estado: 'Malo', min: 0, max: 1 },
      { estado: 'Neutral', min: 1, max: 1.5 },
      { estado: 'Bueno', min: 1.5, max: 2.5 },
    ],
  },
  'Prueba Ácida': {
    icon: Droplet,
    suffix: 'x',
    queMide: 'Igual que la Razón Corriente, pero sin contar el inventario: la prueba más exigente.',
    scaleMax: 1.5,
    zones: [
      { estado: 'Malo', min: 0, max: 0.7 },
      { estado: 'Neutral', min: 0.7, max: 1 },
      { estado: 'Bueno', min: 1, max: 1.5 },
    ],
  },
  'Endeudamiento': {
    icon: Landmark,
    suffix: '%raw',
    queMide: 'Qué porción de tus activos está financiada con deuda en vez de capital propio.',
    scaleMax: 1,
    zones: [
      { estado: 'Bueno', min: 0, max: 0.6 },
      { estado: 'Neutral', min: 0.6, max: 0.75 },
      { estado: 'Malo', min: 0.75, max: 1 },
    ],
  },
  'ROE (Retorno sobre Patrimonio)': {
    icon: TrendingUp,
    suffix: '%',
    queMide: 'Cuánta utilidad genera cada sol que invirtieron los accionistas.',
    scaleMax: 30,
    zones: [
      { estado: 'Malo', min: 0, max: 8 },
      { estado: 'Neutral', min: 8, max: 15 },
      { estado: 'Bueno', min: 15, max: 30 },
    ],
  },
  'ROA (Retorno sobre Activos)': {
    icon: BarChart3,
    suffix: '%',
    queMide: 'Qué tan bien usas el total de tus activos para generar utilidad.',
    scaleMax: 16,
    zones: [
      { estado: 'Malo', min: 0, max: 4 },
      { estado: 'Neutral', min: 4, max: 8 },
      { estado: 'Bueno', min: 8, max: 16 },
    ],
  },
  'ROI (Retorno sobre Inversión)': {
    icon: Target,
    suffix: '%',
    queMide: 'Cuánto retorno obtienes por cada sol invertido en el negocio.',
    scaleMax: 40,
    zones: [
      { estado: 'Malo', min: 0, max: 10 },
      { estado: 'Neutral', min: 10, max: 20 },
      { estado: 'Bueno', min: 20, max: 40 },
    ],
  },
  'Margen Neto': {
    icon: DollarSign,
    suffix: '%',
    queMide: 'Qué porcentaje de cada venta se convierte en ganancia real.',
    scaleMax: 20,
    zones: [
      { estado: 'Malo', min: 0, max: 5 },
      { estado: 'Neutral', min: 5, max: 10 },
      { estado: 'Bueno', min: 10, max: 20 },
    ],
  },
  'Rotación de Activos': {
    icon: RotateCw,
    suffix: 'x',
    queMide: 'Cuántas veces "giran" tus activos para generar ingresos en el período.',
    scaleMax: 3,
    zones: [
      { estado: 'Malo', min: 0, max: 1 },
      { estado: 'Neutral', min: 1, max: 2 },
      { estado: 'Bueno', min: 2, max: 3 },
    ],
  },
};

interface CategoryMeta {
  key: string;
  nombre: string;
  descripcion: string;
  icon: typeof Waves;
  ratios: string[];
  colors: { bg: string; text: string; ring: string; iconBg: string; iconText: string };
}

// Agrupación por tipo de análisis financiero (liquidez / endeudamiento / rentabilidad /
// eficiencia), tal como se enseña en los cursos de finanzas y auditoría: cada categoría
// tiene su propio color para que el panel se lea de un vistazo en vez de como una tabla plana.
const CATEGORIES: CategoryMeta[] = [
  {
    key: 'liquidez',
    nombre: 'Liquidez',
    descripcion: 'Qué tan preparada está la empresa para cubrir sus deudas de corto plazo con lo que tiene a la mano.',
    icon: Waves,
    ratios: ['Razón Corriente', 'Prueba Ácida'],
    colors: {
      bg: 'bg-blue-50/70',
      text: 'text-blue-700',
      ring: 'border-blue-100',
      iconBg: 'bg-blue-50',
      iconText: 'text-blue-600',
    },
  },
  {
    key: 'endeudamiento',
    nombre: 'Endeudamiento',
    descripcion: 'Qué parte de los activos de la empresa está financiada con deuda en vez de capital propio.',
    icon: Landmark,
    ratios: ['Endeudamiento'],
    colors: {
      bg: 'bg-amber-50/70',
      text: 'text-amber-700',
      ring: 'border-amber-100',
      iconBg: 'bg-amber-50',
      iconText: 'text-amber-600',
    },
  },
  {
    key: 'rentabilidad',
    nombre: 'Rentabilidad',
    descripcion: 'Cuánta utilidad genera el negocio frente a lo que invierte, posee y vende.',
    icon: TrendingUp,
    ratios: ['ROE (Retorno sobre Patrimonio)', 'ROA (Retorno sobre Activos)', 'ROI (Retorno sobre Inversión)', 'Margen Neto'],
    colors: {
      bg: 'bg-green-50/70',
      text: 'text-green-700',
      ring: 'border-green-100',
      iconBg: 'bg-green-50',
      iconText: 'text-green-600',
    },
  },
  {
    key: 'eficiencia',
    nombre: 'Eficiencia',
    descripcion: 'Qué tan bien se están usando los recursos de la empresa para generar ingresos.',
    icon: Gauge,
    ratios: ['Rotación de Activos'],
    colors: {
      bg: 'bg-violet-50/70',
      text: 'text-violet-700',
      ring: 'border-violet-100',
      iconBg: 'bg-violet-50',
      iconText: 'text-violet-600',
    },
  },
];

const formatRatioValue = (nombre: string, valor: number) => {
  const meta = RATIO_META[nombre];
  if (!meta) return valor.toFixed(2);
  if (meta.suffix === '%raw') return `${(valor * 100).toFixed(2)}%`;
  if (meta.suffix === '%') return `${valor.toFixed(2)}%`;
  return `${valor.toFixed(2)}x`;
};

const ESTADO_STYLES: Record<EstadoType, { dot: string; badge: string; icon: typeof CheckCircle2; zone: string }> = {
  Bueno: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, zone: 'bg-emerald-200' },
  Neutral: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertCircle, zone: 'bg-amber-200' },
  Malo: { dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle, zone: 'bg-rose-200' },
};

// Gauge visual: tres zonas de color (según los umbrales reales del indicador) más un
// marcador en el valor exacto. Es la pieza más "didáctica" del panel: convierte un
// número aislado en "dónde estoy parado" dentro de un rango saludable.
const RatioGauge: React.FC<{ meta: RatioMeta; valor: number; estado: EstadoType }> = ({ meta, valor, estado }) => {
  const markerPos = Math.min(100, Math.max(0, (valor / meta.scaleMax) * 100));
  return (
    <div className="relative h-2 rounded-full overflow-hidden bg-slate-100 flex">
      {meta.zones.map((zone, idx) => (
        <div
          key={idx}
          className={ESTADO_STYLES[zone.estado].zone}
          style={{ width: `${((zone.max - zone.min) / meta.scaleMax) * 100}%` }}
        />
      ))}
      <div
        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow ${ESTADO_STYLES[estado].dot}`}
        style={{ left: `${markerPos}%` }}
      />
    </div>
  );
};

const RatioTile: React.FC<{ interp: RatioInterpretation }> = ({ interp }) => {
  const meta = RATIO_META[interp.nombre];
  if (!meta) return null;
  const RatioIcon = meta.icon;
  const estado = ESTADO_STYLES[interp.estado];
  const EstadoIcon = estado.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
            <RatioIcon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 leading-tight">{interp.nombre}</p>
            <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{meta.queMide}</p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${estado.badge}`}>
          <EstadoIcon className="w-3 h-3" />
          {interp.estado}
        </span>
      </div>

      <span className="text-2xl font-bold font-heading text-slate-900 tabular-nums block">
        {formatRatioValue(interp.nombre, interp.valor)}
      </span>

      <RatioGauge meta={meta} valor={interp.valor} estado={interp.estado} />

      <div className="pt-1 border-t border-slate-50 space-y-1.5">
        <p className="text-[11px] text-slate-500 leading-relaxed">{interp.interpretacion}</p>
        <p className="text-[11px] font-semibold text-slate-700">→ {interp.recomendacion}</p>
      </div>
    </div>
  );
};

// Campos del formulario: cada uno mapea 1 a 1 a una línea real del Balance General o
// del Estado de Resultados. Los valores por defecto son solo un ejemplo ilustrativo
// (se nota con el texto "valor de ejemplo" bajo el formulario) — todo es editable.
const FORM_FIELDS: { key: keyof FinancialData; label: string; group: 'balance' | 'er'; hint?: string }[] = [
  { key: 'activosCorrientes', label: 'Activos Corrientes', group: 'balance' },
  { key: 'activosNoCorrientes', label: 'Activos No Corrientes', group: 'balance' },
  { key: 'inventarios', label: 'Inventarios', group: 'balance' },
  { key: 'activosTotales', label: 'Activos Totales', group: 'balance' },
  { key: 'pasivosCorrientes', label: 'Pasivos Corrientes', group: 'balance' },
  { key: 'pasivosNoCorrientes', label: 'Pasivos No Corrientes', group: 'balance' },
  { key: 'pasivosTotales', label: 'Pasivos Totales', group: 'balance' },
  { key: 'patrimonio', label: 'Patrimonio', group: 'balance' },
  { key: 'inversion', label: 'Inversión (capital invertido)', group: 'balance' },
  { key: 'ingresosTotales', label: 'Ingresos Totales (anual)', group: 'er' },
  { key: 'utilidadNeta', label: 'Utilidad Neta (anual)', group: 'er' },
  {
    key: 'costoVentasAnual',
    label: 'Costo de Ventas / Compras (anual)',
    group: 'er',
    hint: 'Usado por el Simulador de ROI como tu gasto real en insumos.',
  },
];

const DEFAULT_DATA: FinancialData = {
  activosCorrientes: 50000,
  activosNoCorrientes: 150000,
  inventarios: 30000,
  activosTotales: 200000,
  pasivosCorrientes: 40000,
  pasivosNoCorrientes: 60000,
  pasivosTotales: 100000,
  patrimonio: 100000,
  ingresosTotales: 500000,
  utilidadNeta: 50000,
  inversion: 100000,
  costoVentasAnual: 180000,
};

interface FinancialAnalysisProps {
  // Se dispara cada vez que el usuario calcula ratios con datos nuevos, para que
  // App.tsx pueda compartir ese mismo Estado de Resultados con el Simulador de ROI.
  onDataChange?: (data: FinancialData) => void;
}

export const FinancialAnalysis: React.FC<FinancialAnalysisProps> = ({ onDataChange }) => {
  const [formData, setFormData] = useState<FinancialData>(DEFAULT_DATA);
  const [ratios, setRatios] = useState<any>(null);
  const [interpretations, setInterpretations] = useState<RatioInterpretation[]>([]);
  const [hasRealData, setHasRealData] = useState(false);
  const [skippedCount, setSkippedCount] = useState(0);

  // Campos que llegaron de un Excel importado (vs. los que el usuario tipeó o dejó
  // en su valor de ejemplo) — solo para mostrar la etiqueta "✓ detectado".
  const [detectedFields, setDetectedFields] = useState<Set<keyof FinancialData>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // El formulario con los 12 campos crudos queda oculto por defecto — igual que los
  // ratios no muestran la fórmula de cada indicador, no hace falta exponer esto para
  // calcular. Se abre solo o a pedido, para revisar/editar antes de calcular.
  const [showManualForm, setShowManualForm] = useState(false);

  const handleFieldChange = (key: keyof FinancialData, value: string) => {
    const num = value === '' ? 0 : Number(value);
    setFormData((prev) => ({ ...prev, [key]: num }));
    // Si el usuario corrige el valor a mano, ya no es "detectado automáticamente".
    setDetectedFields((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite volver a subir el mismo archivo si hace falta
    if (!file) return;

    setIsImporting(true);
    setImportStatus(null);
    try {
      const { data, detectedFields: found } = await parseFinancialExcel(file);
      if (found.length === 0) {
        setImportStatus({
          ok: false,
          message: 'No reconocí ninguna cuenta en ese archivo. Revisa que las etiquetas sean similares a las del formulario, o descarga la plantilla y complétala.',
        });
      } else {
        setFormData((prev) => ({ ...prev, ...data }));
        setDetectedFields(new Set(found));
        setShowManualForm(true); // se abre para que revises lo detectado antes de calcular
        setImportStatus({
          ok: true,
          message: `Se detectaron ${found.length} de ${FORM_FIELDS.length} campos desde "${file.name}". Revisa los valores marcados con ✓ antes de calcular, y completa a mano lo que falte.`,
        });
      }
    } catch (err) {
      setImportStatus({
        ok: false,
        message: 'No se pudo leer el archivo (puede ser un problema de conexión al abrir el lector de Excel). Inténtalo de nuevo o completa el formulario a mano.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleCalculateRatios = () => {
    const calculatedRatios = calculateAllRatios(formData);
    const interpretedRatios = interpretRatios(calculatedRatios);

    // Un negocio chico puede no tener, por ejemplo, Pasivos Corrientes registrados
    // (quedan en 0) — eso produce una división entre cero (Infinity/NaN) en ese
    // ratio puntual. En vez de mostrar "Infinity%", ese indicador se omite con una
    // nota, en lugar de fingir una cifra.
    const validInterpretations = interpretedRatios.filter((i) => Number.isFinite(i.valor));
    setSkippedCount(interpretedRatios.length - validInterpretations.length);

    setRatios(calculatedRatios);
    setInterpretations(validInterpretations);
    setHasRealData(true);
    onDataChange?.(formData);
  };

  const buenoCount = interpretations.filter((i) => i.estado === 'Bueno').length;
  const neutralCount = interpretations.filter((i) => i.estado === 'Neutral').length;
  const maloCount = interpretations.filter((i) => i.estado === 'Malo').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">

      {/* Title & Badge */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 tracking-tight">
              Análisis Financiero
            </h1>
            <span className="bg-green-50 text-green-600 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-green-100">
              <BarChart3 className="w-3.5 h-3.5" /> 8 Indicadores
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Ingresa tu Balance General y Estado de Resultados para calcular los indicadores — y alimentar el Simulador de ROI con tus cifras reales.
          </p>
        </div>
      </div>

      {/* Import / Template actions */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">Importar desde Excel</h2>
            <p className="text-xs text-slate-400">
              Sube tu propio Estado de Situación Financiera / Estado de Resultados, o usa nuestra plantilla si recién estás ordenando tus cifras.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <label className="flex-1 flex items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-2xl p-4 text-sm font-semibold text-slate-600 hover:border-green-300 hover:bg-green-50/40 cursor-pointer transition-colors">
            {isImporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-green-600" />
            ) : (
              <Upload className="w-4 h-4 text-green-600" />
            )}
            <span>{isImporting ? 'Leyendo archivo…' : 'Subir mi Excel (.xlsx / .xls)'}</span>
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImportFile} disabled={isImporting} />
          </label>

          <button
            onClick={() => downloadFinancialTemplate()}
            className="flex items-center justify-center gap-2 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Descargar plantilla Excel</span>
          </button>
        </div>

        {importStatus && (
          <div
            className={`mt-3 flex items-start gap-2 text-xs rounded-xl px-4 py-2.5 ${
              importStatus.ok ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
            }`}
          >
            {importStatus.ok ? <CircleCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
            <span>{importStatus.message}</span>
          </div>
        )}

        <p className="text-[11px] text-slate-400 mt-3">
          ¿Negocio chico y con las justas llevas tu registro de compra-venta? No hace falta un Balance completo: con
          llenar <strong>Ingresos Totales</strong> y <strong>Costo de Ventas / Compras</strong> en el formulario de
          abajo ya alcanza para usar el Simulador de ROI con tus cifras reales — deja el resto en 0.
        </p>
      </div>

      {/* Data entry form — colapsado por defecto, igual que los ratios no muestran
          su fórmula: no hace falta ver los 12 campos crudos para poder calcular. */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 sm:p-8">
        <button
          onClick={() => setShowManualForm((v) => !v)}
          className="w-full flex items-center justify-between gap-3 cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">Tus Estados Financieros</h2>
              <p className="text-xs text-slate-400">
                {hasRealData || detectedFields.size > 0
                  ? `${Object.values(formData).filter((v) => v && v !== 0).length} de ${FORM_FIELDS.length} campos con datos — toca para ${showManualForm ? 'ocultar' : 'revisar o editar'}.`
                  : 'Toca para escribir tus cifras a mano (o usa Importar / Plantilla arriba).'}
              </p>
            </div>
          </div>
          <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${showManualForm ? 'rotate-180' : ''}`} />
        </button>

        {showManualForm && (
        <div className="space-y-5 mt-5 pt-5 border-t border-slate-100">
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Balance General</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FORM_FIELDS.filter((f) => f.group === 'balance').map((f) => (
                <label key={f.key} className="block">
                  <span className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                    {f.label}
                    {detectedFields.has(f.key) && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-green-600 bg-green-50 border border-green-100 rounded-full px-1.5 py-0.5">
                        <CircleCheck className="w-2.5 h-2.5" /> detectado
                      </span>
                    )}
                  </span>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">S/</span>
                    <input
                      type="number"
                      value={formData[f.key] ?? 0}
                      onChange={(e) => handleFieldChange(f.key, e.target.value)}
                      className={`w-full pl-8 pr-3 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100 ${
                        detectedFields.has(f.key) ? 'border-green-300 bg-green-50/30' : 'border-slate-200'
                      }`}
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Estado de Resultados</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FORM_FIELDS.filter((f) => f.group === 'er').map((f) => (
                <label key={f.key} className="block">
                  <span className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                    {f.label}
                    {detectedFields.has(f.key) && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-green-600 bg-green-50 border border-green-100 rounded-full px-1.5 py-0.5">
                        <CircleCheck className="w-2.5 h-2.5" /> detectado
                      </span>
                    )}
                  </span>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">S/</span>
                    <input
                      type="number"
                      value={formData[f.key] ?? 0}
                      onChange={(e) => handleFieldChange(f.key, e.target.value)}
                      className={`w-full pl-8 pr-3 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100 ${
                        detectedFields.has(f.key) ? 'border-green-300 bg-green-50/30' : 'border-slate-200'
                      }`}
                    />
                  </div>
                  {f.hint && <span className="text-[10px] text-green-600 font-medium mt-1 block">{f.hint}</span>}
                </label>
              ))}
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Calculate Button */}
      <button
        onClick={handleCalculateRatios}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 px-6 rounded-2xl transition-colors cursor-pointer shadow-xs shadow-green-500/20 flex items-center justify-center gap-2"
      >
        <TrendingUp className="w-4 h-4" />
        Calcular Ratios Financieros
      </button>

      {hasRealData && (
        <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-100 rounded-xl px-4 py-2.5">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Estos datos ya están disponibles para el <strong>Simulador de ROI</strong>, para que calcule tu ahorro con cifras reales en vez de estimaciones.</span>
        </div>
      )}

      {hasRealData && skippedCount > 0 && (
        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-2.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {skippedCount} indicador{skippedCount > 1 ? 'es' : ''} no se pudo calcular por falta de datos en el Balance
            — normal si tu negocio recién está ordenando esas cifras. Los demás se calcularon igual.
          </span>
        </div>
      )}

      {hasRealData && ratios && interpretations.length === 0 && (
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6 text-center">
          <p className="text-sm text-slate-500">
            No se pudo calcular ningún ratio con los datos del Balance General — probablemente porque aún no lo llevas.
            Eso no es un problema para el <strong className="text-slate-700">Simulador de ROI</strong>: con tus{' '}
            <strong className="text-slate-700">Ingresos</strong> y <strong className="text-slate-700">Costo de Ventas / Compras</strong> ya es suficiente.
          </p>
        </div>
      )}

      {/* Ratios Display */}
      {ratios && interpretations.length > 0 && (
        <div className="space-y-6">
          {/* Salud Financiera General */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900">Salud Financiera General</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Evaluación de {interpretations.length} indicadores, agrupados por tipo de análisis.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 shrink-0">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> {buenoCount} Bueno
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> {neutralCount} Neutral
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> {maloCount} Malo
                </span>
              </div>
            </div>
            <div className="mt-4 h-2.5 rounded-full overflow-hidden bg-slate-100 flex">
              {buenoCount > 0 && (
                <div className="bg-emerald-500 h-full" style={{ width: `${(buenoCount / interpretations.length) * 100}%` }} />
              )}
              {neutralCount > 0 && (
                <div className="bg-amber-500 h-full" style={{ width: `${(neutralCount / interpretations.length) * 100}%` }} />
              )}
              {maloCount > 0 && (
                <div className="bg-rose-500 h-full" style={{ width: `${(maloCount / interpretations.length) * 100}%` }} />
              )}
            </div>
          </div>

          {/* Category groups */}
          {CATEGORIES.map((cat) => {
            const catRatios = interpretations.filter((i) => cat.ratios.includes(i.nombre));
            if (catRatios.length === 0) return null;
            const CatIcon = cat.icon;

            return (
              <div key={cat.key} className={`bg-white rounded-[2rem] border ${cat.colors.ring} shadow-sm overflow-hidden`}>
                <div className={`flex items-start gap-3 p-5 sm:p-6 ${cat.colors.bg} border-b ${cat.colors.ring}`}>
                  <div className={`w-10 h-10 rounded-2xl ${cat.colors.iconBg} ${cat.colors.iconText} flex items-center justify-center shrink-0`}>
                    <CatIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-sm font-bold font-heading ${cat.colors.text}`}>{cat.nombre}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.descripcion}</p>
                  </div>
                </div>
                <div className={`p-5 sm:p-6 grid grid-cols-1 ${catRatios.length > 1 ? 'sm:grid-cols-2' : ''} gap-4`}>
                  {catRatios.map((interp) => (
                    <RatioTile key={interp.nombre} interp={interp} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* History Section */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6">
            <h3 className="text-base font-bold font-heading text-slate-900 mb-1">Historial Comparativo</h3>
            <p className="text-sm text-slate-400">La comparación mes a mes y año a año aparecerá aquí...</p>
          </div>
        </div>
      )}
    </div>
  );
};
