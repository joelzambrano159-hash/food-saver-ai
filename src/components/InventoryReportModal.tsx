import React, { useEffect, useMemo, useState } from 'react';
import { X, FileDown, FileSpreadsheet, FileText, Loader2, Info, AlertTriangle } from 'lucide-react';
import { Branch, FoodItem, InventoryMovement } from '../types';
import { buildReport, fmtMoney, ReportFilters, ReportPeriod } from '../Utils/inventoryMovements';
import { downloadReportPdf, downloadReportXlsx } from '../Utils/inventoryReport';

interface InventoryReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  openingItems: FoodItem[];
  currentItems: FoodItem[];
  movements: InventoryMovement[];
  branches: Branch[];
}

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 'all', label: 'Todo el historial' },
  { value: 'today', label: 'Hoy' },
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: 'custom', label: 'Rango de fechas…' },
];

// Ventana para generar el reporte de movimientos de inventario (entradas y salidas
// con fecha y hora) y descargarlo en PDF o Excel.
export const InventoryReportModal: React.FC<InventoryReportModalProps> = ({
  isOpen,
  onClose,
  openingItems,
  currentItems,
  movements,
  branches,
}) => {
  const [period, setPeriod] = useState<ReportPeriod>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [branch, setBranch] = useState('all');
  const [busy, setBusy] = useState<null | 'pdf' | 'xlsx'>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setDone(null);
      setBusy(null);
    }
  }, [isOpen]);

  const filters: ReportFilters = { period, from, to, branch };

  // Vista previa: se recalcula con los filtros (y con cada movimiento nuevo).
  const preview = useMemo(
    () => (isOpen ? buildReport({ openingItems, currentItems, movements, filters: { period, from, to, branch } }) : null),
    [isOpen, openingItems, currentItems, movements, period, from, to, branch]
  );

  const sessionMovements = movements.length;
  const rangeInvalid = period === 'custom' && !!from && !!to && from > to;

  const download = async (kind: 'pdf' | 'xlsx') => {
    if (busy || rangeInvalid) return;
    setBusy(kind);
    setError(null);
    setDone(null);
    try {
      // Se rearma al momento de descargar para que fecha/hora de emisión sean exactas.
      const data = buildReport({ openingItems, currentItems, movements, filters });
      const file = kind === 'pdf' ? await downloadReportPdf(data) : await downloadReportXlsx(data);
      setDone(file);
    } catch (e: any) {
      setError(e?.message || 'No se pudo generar el reporte. Inténtalo de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  if (!isOpen || !preview) return null;
  const k = preview.kpis;

  const fieldCls =
    'w-full bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none';
  const labelCls = 'text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 border border-slate-100 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-heading text-base text-slate-900">Reporte de Movimientos</h3>
              <p className="text-xs text-slate-400">Entradas y salidas de inventario con fecha y hora</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Período</label>
            <select value={period} onChange={(e) => setPeriod(e.target.value as ReportPeriod)} className={fieldCls}>
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Sucursal</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className={fieldCls}>
              <option value="all">Todas las sucursales</option>
              {branches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          {period === 'custom' && (
            <>
              <div>
                <label className={labelCls}>Desde</label>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label className={labelCls}>Hasta</label>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={fieldCls} />
              </div>
            </>
          )}
        </div>

        {rangeInvalid && (
          <p className="flex items-center gap-2 text-xs font-semibold text-red-600">
            <AlertTriangle className="w-4 h-4 shrink-0" /> La fecha "Desde" no puede ser posterior a "Hasta".
          </p>
        )}

        {/* Vista previa */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Vista previa · {preview.periodLabel}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Movimientos', value: String(k.movementCount), cls: 'text-slate-900' },
              { label: 'Entradas', value: String(k.entryCount), cls: 'text-emerald-700' },
              { label: 'Salidas', value: String(k.exitCount), cls: 'text-red-600' },
              { label: 'Lotes activos', value: String(k.activeLots), cls: 'text-slate-900' },
            ].map((c) => (
              <div key={c.label}>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{c.label}</p>
                <p className={`text-xl font-extrabold font-heading ${c.cls}`}>{c.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
            <span>
              Valor de entradas: <b className="text-slate-800">{fmtMoney(k.entriesAmount)}</b>
            </span>
            <span>
              Valor de salidas: <b className="text-slate-800">{fmtMoney(k.exitsAmount)}</b>
            </span>
            <span>
              Inventario actual: <b className="text-slate-800">{fmtMoney(k.inventoryValue)}</b>
            </span>
          </div>
        </div>

        <div className="flex gap-2.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
          <p>
            Cada venta, ingreso de lote, reposición, ajuste, retiro y cambio de precio queda registrado con su fecha y hora exactas
            ({sessionMovements} {sessionMovements === 1 ? 'movimiento' : 'movimientos'} desde que se abrió la aplicación). Los lotes
            cargados inicialmente aparecen como histórico, con su fecha de ingreso pero sin hora.
          </p>
        </div>

        {error && (
          <p className="flex items-start gap-2 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
          </p>
        )}
        {done && !error && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl p-3 break-all">
            Reporte generado: {done}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="sm:flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={!!busy || rangeInvalid}
            onClick={() => download('xlsx')}
            className="sm:flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy === 'xlsx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            Descargar Excel
          </button>
          <button
            type="button"
            disabled={!!busy || rangeInvalid}
            onClick={() => download('pdf')}
            className="sm:flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0C3620] text-xs font-bold text-white hover:bg-[#0f4528] transition-colors shadow-md shadow-emerald-900/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Descargar PDF
          </button>
        </div>
      </div>
    </div>
  );
};
