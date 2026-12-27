import { Download } from 'lucide-react';
import { Movimiento, StockActual } from '../types/inventory';
import { generarReportePDF } from '../utils/pdfReports';

interface Props {
  fecha: string;
  setFecha: (f: string) => void;
  movimientos: Movimiento[];
  stock: StockActual[];
}

export function DailyClosing({ fecha, setFecha, movimientos, stock }: Props) {
  const egresosDelDia = movimientos.filter(
    (m) => m.fecha_operativa === fecha && m.tipo === 'salida_cantina'
  );

  const resumenEncargados = Object.entries(
    egresosDelDia.reduce<Record<string, number>>((acc, m) => {
      const nombre = m.encargados?.nombre || 'Desconocido';
      acc[nombre] = (acc[nombre] || 0) + m.cantidad;
      return acc;
    }, {})
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:flex-row sm:items-center">
        <div>
          <label className="block text-xs text-zinc-400">Fecha operativa (Noche de Carnaval)</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="mt-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => generarReportePDF('dia', fecha, movimientos, stock)}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
          >
            <Download className="h-4 w-4" />
            PDF Cierre del Día
          </button>
          <button
            onClick={() => generarReportePDF('total', fecha, movimientos, stock)}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-700"
          >
            <Download className="h-4 w-4" />
            PDF Total Acumulado
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">Traslados por encargado ({fecha})</h3>
          {resumenEncargados.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin egresos registrados para esta fecha.</p>
          ) : (
            <div className="space-y-2">
              {resumenEncargados.map(([nombre, total]) => (
                <div
                  key={nombre}
                  className="flex items-center justify-between rounded-xl bg-zinc-950 px-3.5 py-2.5 text-sm"
                >
                  <span className="text-zinc-200">{nombre}</span>
                  <span className="font-bold text-amber-400">{total} unid.</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">Total de salidas del día</h3>
          <p className="text-4xl font-black text-amber-400">
            {egresosDelDia.reduce((acc, m) => acc + m.cantidad, 0)}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            unidades / bultos enviados hacia Cantina 1 y Cantina 2 en {egresosDelDia.length} viajes.
          </p>
        </div>
      </div>
    </div>
  );
}