import { RatioResults } from './ratioCalculations';

export interface RatioInterpretation {
  nombre: string;
  valor: number;
  estado: 'Bueno' | 'Neutral' | 'Malo';
  interpretacion: string;
  recomendacion: string;
}

export const interpretRatios = (ratios: RatioResults): RatioInterpretation[] => {
  return [
    {
      nombre: 'Razón Corriente',
      valor: Number(ratios.razonCorriente.toFixed(2)),
      estado: ratios.razonCorriente >= 1.5 ? 'Bueno' : ratios.razonCorriente >= 1 ? 'Neutral' : 'Malo',
      interpretacion: `La empresa tiene S/${ratios.razonCorriente.toFixed(2)} de activos corrientes por cada sol de pasivo corriente`,
      recomendacion: ratios.razonCorriente >= 1.5 ? 'Liquidez saludable' : 'Mejorar liquidez'
    },
    {
      nombre: 'Prueba Ácida',
      valor: Number(ratios.pruebaAcida.toFixed(2)),
      estado: ratios.pruebaAcida >= 1 ? 'Bueno' : ratios.pruebaAcida >= 0.7 ? 'Neutral' : 'Malo',
      interpretacion: `Sin inventarios, puede cubrir ${(ratios.pruebaAcida * 100).toFixed(0)}% de deudas corto plazo`,
      recomendacion: ratios.pruebaAcida >= 1 ? 'Solvencia inmediata adecuada' : 'Riesgo de iliquidez'
    },
    {
      nombre: 'Endeudamiento',
      valor: Number(ratios.endeudamiento.toFixed(2)),
      estado: ratios.endeudamiento <= 0.6 ? 'Bueno' : ratios.endeudamiento <= 0.75 ? 'Neutral' : 'Malo',
      interpretacion: `El ${(ratios.endeudamiento * 100).toFixed(0)}% del activo está financiado por deudas`,
      recomendacion: ratios.endeudamiento <= 0.6 ? 'Estructura de deuda saludable' : 'Reducir endeudamiento'
    },
    {
      nombre: 'ROE (Retorno sobre Patrimonio)',
      valor: Number((ratios.roe * 100).toFixed(2)),
      estado: ratios.roe >= 0.15 ? 'Bueno' : ratios.roe >= 0.08 ? 'Neutral' : 'Malo',
      interpretacion: `Por cada sol invertido por accionistas, genera S/${ratios.roe.toFixed(2)} de utilidad`,
      recomendacion: ratios.roe >= 0.15 ? 'Rentabilidad excelente para accionistas' : 'Mejorar rentabilidad'
    },
    {
      nombre: 'ROA (Retorno sobre Activos)',
      valor: Number((ratios.roa * 100).toFixed(2)),
      estado: ratios.roa >= 0.08 ? 'Bueno' : ratios.roa >= 0.04 ? 'Neutral' : 'Malo',
      interpretacion: `Genera ${(ratios.roa * 100).toFixed(2)}% de utilidad por cada sol de activos`,
      recomendacion: ratios.roa >= 0.08 ? 'Uso eficiente de activos' : 'Optimizar uso de activos'
    },
    {
      nombre: 'ROI (Retorno sobre Inversión)',
      valor: Number((ratios.roi * 100).toFixed(2)),
      estado: ratios.roi >= 0.2 ? 'Bueno' : ratios.roi >= 0.1 ? 'Neutral' : 'Malo',
      interpretacion: `La inversión genera ${(ratios.roi * 100).toFixed(2)}% de retorno`,
      recomendacion: ratios.roi >= 0.2 ? 'Inversión muy rentable' : 'Revisar inversión'
    },
    {
      nombre: 'Margen Neto',
      valor: Number((ratios.margenNeto * 100).toFixed(2)),
      estado: ratios.margenNeto >= 0.1 ? 'Bueno' : ratios.margenNeto >= 0.05 ? 'Neutral' : 'Malo',
      interpretacion: `De cada S/100 en ventas, ${(ratios.margenNeto * 100).toFixed(2)} son ganancia neta`,
      recomendacion: ratios.margenNeto >= 0.1 ? 'Margen de ganancia sano' : 'Reducir gastos operativos'
    },
    {
      nombre: 'Rotación de Activos',
      valor: Number(ratios.rotacionActivos.toFixed(2)),
      estado: ratios.rotacionActivos >= 2 ? 'Bueno' : ratios.rotacionActivos >= 1 ? 'Neutral' : 'Malo',
      interpretacion: `Los activos generan ${ratios.rotacionActivos.toFixed(2)}x sus ingresos`,
      recomendacion: ratios.rotacionActivos >= 2 ? 'Eficiencia operativa excelente' : 'Mejorar productividad'
    }
  ];
};