import { Trash2 } from 'lucide-react';
import { Movimiento } from '../types/inventory';

interface Props {
  movimientos: Movimiento[];
  onEliminar: (id: string) => Promise<void>;
}

export function HistoryTable({ movimientos, onEliminar }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-950/60 text-xs uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3 text-center">Cant.</th>
              <th className="px-4 py-3">Destino</th>
              <th className="px-4 py-3">Encargado</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {movimientos.map((m) => (
              <tr key={m.id} className="hover:bg-zinc-800/40">
                <td className="px-4 py-3 text-xs text-zinc-400">{m.fecha_operativa}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      m.tipo === 'ingreso_deposito'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {m.tipo === 'ingreso_deposito' ? 'Ingreso' : 'Salida'}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-zinc-100">{m.productos?.nombre}</td>
                <td className="px-4 py-3 text-center font-bold text-white">{m.cantidad}</td>
                <td className="px-4 py-3 text-zinc-300">{m.destino?.nombre}</td>
                <td className="px-4 py-3 text-zinc-300">{m.encargados?.nombre}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onEliminar(m.id)}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                    title="Anular movimiento"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}