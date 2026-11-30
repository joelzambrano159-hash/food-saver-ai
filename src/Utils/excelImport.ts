import { FinancialData } from './ratioCalculations';

// Cargamos SheetJS (xlsx) desde un CDN en vez de instalarlo como dependencia de npm:
// así funciona sin tener que correr `npm install` ni tocar la terminal del proyecto.
// Se descarga una sola vez por sesión del navegador y se reutiliza.
let xlsxModulePromise: Promise<any> | null = null;
const loadXLSX = (): Promise<any> => {
  if (!xlsxModulePromise) {
    // @ts-ignore -- la librería se descarga desde internet en el navegador (no está en node_modules)
    xlsxModulePromise = import(/* @vite-ignore */ 'https://esm.sh/xlsx@0.18.5').catch((err) => {
      xlsxModulePromise = null; // permite reintentar si falló por conexión
      throw err;
    });
  }
  return xlsxModulePromise;
};

// Cada campo de FinancialData puede aparecer en el Excel real de una empresa con
// distintos nombres de cuenta. Están ordenados del más específico al más genérico
// porque, al leer una fila, usamos el alias MÁS LARGO que calce (evita que, por
// ejemplo, la fila "Total Activos Corrientes" se confunda con el campo "Activos
// Totales" solo porque contiene la palabra "activos").
const FIELD_ALIASES: Record<keyof FinancialData, string[]> = {
  activosCorrientes: ['total activos corrientes', 'total activo corriente', 'activos corrientes'],
  activosNoCorrientes: ['total activos no corrientes', 'total activo no corriente', 'activos no corrientes'],
  // 'total activo' (singular) se agrega aparte de 'total activos' (plural) porque
  // muchas empresas peruanas usan el singular ("Total Activo") en vez del plural —
  // como el alias más largo siempre gana, no hay riesgo de que calce antes que
  // "Total Activo Corriente" / "Total Activo No Corriente".
  activosTotales: ['total de activos', 'total del activo', 'total activos', 'total activo'],
  inventarios: ['inventarios', 'existencias', 'mercaderias'],
  pasivosCorrientes: ['total pasivos corrientes', 'total pasivo corriente', 'pasivos corrientes'],
  pasivosNoCorrientes: ['total pasivos no corrientes', 'total pasivo no corriente', 'pasivos no corrientes'],
  pasivosTotales: ['total de pasivos', 'total del pasivo', 'total pasivos', 'total pasivo'],
  // Sin el alias genérico "patrimonio": en un Estado de Situación Financiera real,
  // "Patrimonio" suele aparecer como encabezado de sección (con solo su número de
  // Nota al costado, sin el monto real) — solo "Total Patrimonio..." trae la cifra.
  patrimonio: ['total patrimonio neto', 'patrimonio neto total', 'total patrimonio'],
  // Igual aquí: sin alias "inversion" suelto, porque calzaría con líneas como
  // "Inversión en asociada" (otro concepto, casi siempre vacío/"-"). Si no se
  // detecta así, se usa el Patrimonio como proxy razonable (ver más abajo).
  inversion: ['capital invertido'],
  ingresosTotales: [
    'ingresos de actividades ordinarias',
    'ingresos por ventas',
    'ventas netas',
    'total ingresos',
    'ingresos totales',
    'ventas',
  ],
  utilidadNeta: ['resultado neto del ejercicio', 'utilidad neta del ejercicio', 'utilidad neta', 'resultado neto', 'ganancia neta'],
  costoVentasAnual: ['costo de ventas', 'costo de venta', 'compras'],
};

// Filas que NO deben capturarse aunque contengan palabras parecidas (p.ej.
// "Total pasivos y patrimonio" no es el patrimonio solo).
const IGNORE_PATTERNS = ['pasivos y patrimonio', 'notas a los estados'];

const normalize = (s: string) =>
  s
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita tildes
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// De los números presentes en una fila, elige cuál es "el valor real" (no la
// columna de Nota, que suele ser un entero chico 1–50, ni años de comparación
// adicionales). Se basa en el formato típico peruano: [Nota] | Año actual | Año anterior.
const pickRowValue = (numbers: number[]): number | null => {
  if (numbers.length === 0) return null;
  if (numbers.length === 1) return numbers[0];
  if (numbers.length === 2) return numbers[0]; // [AñoActual, AñoAnterior]
  return numbers[1]; // [Nota, AñoActual, AñoAnterior, ...]
};

export interface ExcelImportResult {
  data: Partial<FinancialData>;
  detectedFields: (keyof FinancialData)[];
}

// Lee cualquier Excel (una plantilla propia o un Estado de Situación Financiera /
// Estado de Resultados real de una empresa) y trata de reconocer las cuentas que
// necesitamos. Todo lo detectado queda editable después en el formulario — esto es
// una ayuda para no tipear todo a mano, no una fuente de verdad ciega.
export const parseFinancialExcel = async (file: File): Promise<ExcelImportResult> => {
  const XLSX = await loadXLSX();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  // Importante: guardamos el MEJOR candidato por campo (el de alias más específico/
  // largo) viendo TODAS las filas primero, en vez de quedarnos con la primera fila
  // que calce. Si no, una línea de detalle como "Otros activos no corrientes" (que
  // también contiene la palabra "activos no corrientes") podría ganarle a la fila
  // real "Total Activos No Corrientes" solo por aparecer antes en la hoja.
  const candidates: Partial<Record<keyof FinancialData, { value: number; aliasLen: number }>> = {};

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, blankrows: false });

    for (const row of rows) {
      if (!row || row.length === 0) continue;

      const labelCells = row.filter((c) => typeof c === 'string');
      if (labelCells.length === 0) continue;
      const label = normalize(labelCells.join(' '));
      if (!label) continue;
      if (IGNORE_PATTERNS.some((p) => label.includes(p))) continue;

      let bestField: keyof FinancialData | null = null;
      let bestAliasLen = 0;

      (Object.keys(FIELD_ALIASES) as (keyof FinancialData)[]).forEach((field) => {
        FIELD_ALIASES[field].forEach((alias) => {
          if (label === alias || label.includes(alias)) {
            if (alias.length > bestAliasLen) {
              bestAliasLen = alias.length;
              bestField = field;
            }
          }
        });
      });

      if (!bestField) continue;

      const numbers = row.filter((c) => typeof c === 'number') as number[];
      const value = pickRowValue(numbers);
      if (value === null) continue;

      // Varios Estados de Resultados muestran los costos y gastos en negativo
      // (restan de la ganancia bruta). Para nuestros cálculos todos los campos son
      // magnitudes positivas — EXCEPTO Utilidad Neta, que si es negativa representa
      // una pérdida real y hay que conservar el signo.
      const signedValue = bestField === 'utilidadNeta' ? value : Math.abs(value);

      const existing = candidates[bestField];
      if (!existing || bestAliasLen > existing.aliasLen) {
        candidates[bestField] = { value: signedValue, aliasLen: bestAliasLen };
      }
    }
  }

  const data: Partial<FinancialData> = {};
  const detectedFields = new Set<keyof FinancialData>();
  (Object.keys(candidates) as (keyof FinancialData)[]).forEach((field) => {
    data[field] = candidates[field]!.value;
    detectedFields.add(field);
  });

  // "Inversión" casi nunca aparece como una cuenta contable propia — si no se
  // detectó pero sí tenemos Patrimonio, lo usamos como proxy razonable (el capital
  // de los accionistas), igual que haría cualquier analista a falta de otro dato.
  if (!detectedFields.has('inversion') && data.patrimonio) {
    data.inversion = data.patrimonio;
  }

  return { data, detectedFields: Array.from(detectedFields) };
};

// Plantilla con el mismo formato/orden de cuenta que un Estado de Situación
// Financiera y un Estado de Resultados reales (columnas Cuenta | Nota | Monto,
// detalle + subtotales) — para que se sienta familiar a cualquiera que ya haya visto
// sus EE.FF. Solo las filas "Total ..." son las que el parser realmente lee (mismos
// alias que ya reconoce); las líneas de detalle son para que el usuario ordene sus
// cifras, igual que en el documento real. Sin fórmulas de Excel a propósito: así el
// archivo se lee igual lo abran o no en Excel antes de subirlo — menos piezas que
// puedan fallar.
const buildTemplateSheet = (
  XLSX: any,
  titulo: string,
  subtitulo: string,
  rows: (string | [string, number])[],
) => {
  const aoa: (string | number)[][] = [
    [titulo],
    [subtitulo],
    [],
    ['Cuenta', 'Nota', 'Monto (S/)'],
  ];
  for (const r of rows) {
    aoa.push(Array.isArray(r) ? [r[0], '', r[1]] : [r]);
  }
  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  sheet['!cols'] = [{ wch: 40 }, { wch: 8 }, { wch: 16 }];
  return sheet;
};

// Genera y descarga una plantilla .xlsx con la misma estructura que un Estado de
// Situación Financiera / Estado de Resultados reales. Solo hay que llenar los montos
// — el parser ya reconoce estas mismas etiquetas (ver FIELD_ALIASES arriba).
export const downloadFinancialTemplate = async () => {
  const XLSX = await loadXLSX();
  const year = new Date().getFullYear();

  const balanceSheet = buildTemplateSheet(
    XLSX,
    'Nombre de tu Negocio',
    `Estado de Situación Financiera — Al 31 de diciembre de ${year}`,
    [
      'ACTIVOS',
      'Activos Corrientes',
      ['Efectivo y equivalentes de efectivo', 0],
      ['Cuentas por cobrar comerciales', 0],
      ['Inventarios', 0],
      ['Otras cuentas por cobrar', 0],
      ['Total Activos Corrientes', 0],
      'Activos No Corrientes',
      ['Inmuebles, maquinaria y equipo', 0],
      ['Otros activos no corrientes', 0],
      ['Total Activos No Corrientes', 0],
      ['Total Activos', 0],
      '',
      'PASIVOS',
      'Pasivos Corrientes',
      ['Obligaciones financieras', 0],
      ['Cuentas por pagar comerciales', 0],
      ['Otras cuentas por pagar', 0],
      ['Total Pasivos Corrientes', 0],
      'Pasivos No Corrientes',
      ['Obligaciones financieras a largo plazo', 0],
      ['Total Pasivos No Corrientes', 0],
      ['Total Pasivos', 0],
      '',
      'PATRIMONIO',
      ['Capital emitido', 0],
      ['Resultados acumulados', 0],
      ['Total Patrimonio', 0],
    ],
  );

  const resultadosSheet = buildTemplateSheet(
    XLSX,
    'Nombre de tu Negocio',
    `Estado de Resultados — Por el año terminado el 31 de diciembre de ${year}`,
    [
      ['Ingresos de actividades ordinarias', 0],
      ['Costo de ventas', 0],
      ['Ganancia bruta', 0],
      ['Gastos de venta', 0],
      ['Gastos de administración', 0],
      ['Utilidad neta', 0],
    ],
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, balanceSheet, 'Estado de Situación');
  XLSX.utils.book_append_sheet(workbook, resultadosSheet, 'Estado de Resultados');
  XLSX.writeFile(workbook, 'FoodSaverAI_Plantilla_EstadoFinanciero.xlsx');
};
