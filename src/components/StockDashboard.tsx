import { AlertTriangle, Package } from 'lucide-react';
import { StockActual } from '../types/inventory';

export function StockDashboard({ stock }: { stock: StockActual[] }) {
  const totalDeposito = stock.reduce((acc, s) => acc + s.stock_deposito, 0);
  const totalC1 = stock.reduce((acc, s) => acc + s.total_cantina_1, 0);
  const totalC2 = stock.reduce((acc, s) => acc + s.total_cantina_2, 0);
  const criticos = stock.filter((s) => s.stock_deposito <= s.stock_minimo).length;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">En Depósito</p>
          <p className="mt-1 text-2xl font-bold text-white">{totalDeposito}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Enviado Cantina 1</p>
          <p className="mt-1 text-2xl font-bold text-amber-400">{totalC1}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Enviado Cantina 2</p>
          <p className="mt-1 text-2xl font-bold text-cyan-400">{totalC2}</p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Stock Bajo</p>
          <p className={`mt-1 text-2xl font-bold ${criticos > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {criticos}
          </p>
        </div>
      </div>

      {/* Tabla de Stock */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
          <Package className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Estado actual por producto</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950/60 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-center">Depósito</th>
                <th className="px-4 py-3 text-center">Cantina 1</th>
                <th className="px-4 py-3 text-center">Cantina 2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {stock.map((item) => {
                const bajo = item.stock_deposito <= item.stock_minimo;
                return (
                  <tr key={item.producto_id} className="hover:bg-zinc-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-medium text-zinc-100">
                        {item.nombre}
                        {bajo && <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />}
                      </div>
                      <span className="text-xs text-zinc-500">{item.unidad}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          bajo
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {item.stock_deposito}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-amber-300">
                      {item.total_cantina_1}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-cyan-300">
                      {item.total_cantina_2}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}