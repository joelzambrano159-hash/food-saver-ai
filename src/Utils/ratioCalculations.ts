// Interfaz para los datos del EE.FF
export interface FinancialData {
  activosCorrientes: number;
  activosNoCorrientes: number;
  inventarios: number;
  activosTotales: number;
  pasivosCorrientes: number;
  pasivosNoCorrientes: number;
  pasivosTotales: number;
  patrimonio: number;
  ingresosTotales: number;
  utilidadNeta: number;
  inversion: number;
  // Costo de Ventas / Compras anuales (del Estado de Resultados). Es opcional porque
  // no interviene en ningún ratio de este archivo; se conserva como dato del estado financiero.
  costoVentasAnual?: number;
}

// Interfaz para los resultados de ratios
export interface RatioResults {
  razonCorriente: number;
  pruebaAcida: number;
  endeudamiento: number;
  roe: number;
  roa: number;
  roi: number;
  margenNeto: number;
  rotacionActivos: number;
}

// Función para calcular todos los ratios
export const calculateAllRatios = (data: FinancialData): RatioResults => {
  return {
    razonCorriente: data.activosCorrientes / data.pasivosCorrientes,
    pruebaAcida: (data.activosCorrientes - data.inventarios) / data.pasivosCorrientes,
    endeudamiento: data.pasivosTotales / data.activosTotales,
    roe: data.utilidadNeta / data.patrimonio,
    roa: data.utilidadNeta / data.activosTotales,
    roi: data.utilidadNeta / data.inversion,
    margenNeto: data.utilidadNeta / data.ingresosTotales,
    rotacionActivos: data.ingresosTotales / data.activosTotales,
  };
};
