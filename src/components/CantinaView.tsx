import { useState } from 'react';
import { Calendar, CheckCircle2, PackageCheck, PlusCircle, Trash2, Warehouse } from 'lucide-react';
import {
  CantinaSobrante,
  Encargado,
  Movimiento,
  Presentacion,
  Producto,
  StockActual,
  Ubicacion,
} from '../types/inventory';

interface Props {
  cantinaNombre: 'Cantina 1' | 'Cantina 2';
  productos: Producto[];
  ubicaciones: Ubicacion[];
  encargados: Encargado[];
  movimientos: Movimiento[];
  sobrantes: CantinaSobrante[];
  stock: StockActual[];
  fechaDefault: string;
  onRegistrarMovimiento: (data: {
    tipo: 'salida_cantina';
    producto_id: string;
    cantidad: number;
    presentacion: Presentacion;
    destino_id: string;
    encargado_id: string;
    fecha_operativa: string;
    observacion?: string;
  }) => Promise<void>;
  onRegistrarSobrante: (data: {
    fecha_operativa: string;
    cantina_nombre: 'Cantina 1' | 'Cantina 2';
    producto_id: string;
    cantidad: number;
    presentacion: Presentacion;
    encargado_id?: string | null;
  }) => Promise<void>;
  onEliminarSobrante: (id: string) => Promise<void>;
}

export function CantinaView({
  cantinaNombre,
  productos,
  ubicaciones,
  encargados,
  movimientos,
  sobrantes,
  stock,
  fechaDefault,
  onRegistrarMovimiento,
  onRegistrarSobrante,
  onEliminarSobrante,
}: Props) {
  const [modoFiltro, setModoFiltro] = useState<'dia' | 'total'>('dia');
  const [fechaFiltro, setFechaFiltro] = useState(fechaDefault);
  const [tipoCarga, setTipoCarga] = useState<'ingreso' | 'sobrante'>('ingreso');

  const [productoId, setProductoId] = useState('');
  const [cantPacks, setCantPacks] = useState('');
  const [cantUnidades, setCantUnidades] = useState('');
  const [encargadoId, setEncargadoId] = useState('');
  const [recibeSelect, setRecibeSelect] = useState('');
  const [recibeOtro, setRecibeOtro] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const destinoCantina = ubicaciones.find((u) => u.nombre === cantinaNombre);

  // Stock en depósito del producto seleccionado
  const getStockDeposito = (prodId: string) =>
    stock.find((s) => s.producto_id === prodId)?.stock_deposito ?? 0;

  // Filtrar lo que dejaron en esta cantina
  const ingresosFiltrados = movimientos.filter((m) => {
    const esEstaCantina = m.tipo === 'salida_cantina' && m.destino?.nombre === cantinaNombre;
    if (!esEstaCantina) return false;
    return modoFiltro === 'total' ? true : m.fecha_operativa === fechaFiltro;
  });

  // Filtrar lo que sobró en esta cantina
  const sobrantesFiltrados = sobrantes.filter((s) => {
    const esEstaCantina = s.cantina_nombre === cantinaNombre;
    if (!esEstaCantina) return false;
    return modoFiltro === 'total' ? true : s.fecha_operativa === fechaFiltro;
  });

  // Resumen agrupado por producto (incluyendo todos los productos para ver stock en depósito)
  const resumen = new Map<
    string,
    {
      nombre: string;
      stockDeposito: number;
      dejaronPack: number;
      dejaronUnidad: number;
      sobroPack: number;
      sobroUnidad: number;
    }
  >();

  productos.forEach((p) => {
    resumen.set(p.id, {
      nombre: p.nombre,
      stockDeposito: getStockDeposito(p.id),
      dejaronPack: 0,
      dejaronUnidad: 0,
      sobroPack: 0,
      sobroUnidad: 0,
    });
  });

  ingresosFiltrados.forEach((m) => {
    const key = m.producto_id;
    const item = resumen.get(key) || {
      nombre: m.productos?.nombre || 'Producto',
      stockDeposito: getStockDeposito(key),
      dejaronPack: 0,
      dejaronUnidad: 0,
      sobroPack: 0,
      sobroUnidad: 0,
    };
    if (m.presentacion === 'pack') item.dejaronPack += m.cantidad;
    else item.dejaronUnidad += m.cantidad;
    resumen.set(key, item);
  });

  sobrantesFiltrados.forEach((s) => {
    const key = s.producto_id;
    const item = resumen.get(key) || {
      nombre: s.productos?.nombre || 'Producto',
      stockDeposito: getStockDeposito(key),
      dejaronPack: 0,
      dejaronUnidad: 0,
      sobroPack: 0,
      sobroUnidad: 0,
    };
    if (s.presentacion === 'pack') item.sobroPack += s.cantidad;
    else item.sobroUnidad += s.cantidad;
    resumen.set(key, item);
  });

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const packs = Number(cantPacks) || 0;
    const unidades = Number(cantUnidades) || 0;

    if (!productoId || (packs <= 0 && unidades <= 0)) return;
    if (tipoCarga === 'ingreso' && (!destinoCantina || !encargadoId)) return;

    const nombreEntrega =
      encargados.find((enc) => enc.id === encargadoId)?.nombre || '';
    const nombreRecibe = (recibeSelect === '__otro__' ? recibeOtro : recibeSelect).trim();

    try {
      setGuardando(true);
      if (tipoCarga === 'ingreso') {
        const detalle = [
          packs > 0 ? `${packs} pack${packs > 1 ? 's' : ''}` : null,
          unidades > 0 ? `${unidades} u.` : null,
        ]
          .filter(Boolean)
          .join(' + ');

        const nota = [
          `Detalle: ${detalle}`,
          nombreEntrega ? `Entrega: ${nombreEntrega}` : null,
          nombreRecibe ? `Recibe: ${nombreRecibe}` : null,
        ]
          .filter(Boolean)
          .join(' • ');

        // Si cargó packs y unidades juntos, guarda cada uno en su fila para que sume exacto
        if (packs > 0) {
          await onRegistrarMovimiento({
            tipo: 'salida_cantina',
            producto_id: productoId,
            cantidad: packs,
            presentacion: 'pack',
            destino_id: destinoCantina!.id,
            encargado_id: encargadoId,
            fecha_operativa: fechaFiltro,
            observacion: nota,
          });
        }
        if (unidades > 0) {
          await onRegistrarMovimiento({
            tipo: 'salida_cantina',
            producto_id: productoId,
            cantidad: unidades,
            presentacion: 'unidad',
            destino_id: destinoCantina!.id,
            encargado_id: encargadoId,
            fecha_operativa: fechaFiltro,
            observacion: nota,
          });
        }
      } else {
        if (packs > 0) {
          await onRegistrarSobrante({
            fecha_operativa: fechaFiltro,
            cantina_nombre: cantinaNombre,
            producto_id: productoId,
            cantidad: packs,
            presentacion: 'pack',
            encargado_id: encargadoId || null,
          });
        }
        if (unidades > 0) {
          await onRegistrarSobrante({
            fecha_operativa: fechaFiltro,
            cantina_nombre: cantinaNombre,
            producto_id: productoId,
            cantidad: unidades,
            presentacion: 'unidad',
            encargado_id: encargadoId || null,
          });
        }
      }

      setCantPacks('');
      setCantUnidades('');
      setRecibeSelect('');
      setRecibeOtro('');
      setMsg(tipoCarga === 'ingreso' ? 'Entrega registrada.' : 'Sobrante registrado.');
      setTimeout(() => setMsg(null), 2500);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado + Filtros por Día / Total */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-white">{cantinaNombre}</h2>
          <p className="text-xs text-zinc-400">
            Control de stock en depósito, mercadería entregada y sobrante (Packs + Unidades)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            <button
              onClick={() => setModoFiltro('dia')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                modoFiltro === 'dia' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Por día
            </button>
            <button
              onClick={() => setModoFiltro('total')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                modoFiltro === 'total' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Total
            </button>
          </div>

          {modoFiltro === 'dia' && (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              <input
                type="date"
                value={fechaFiltro}
                onChange={(e) => setFechaFiltro(e.target.value)}
                className="bg-transparent text-xs text-white outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Formulario rápido para la cantina */}
      <form
        onSubmit={handleGuardar}
        className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
      >
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
          <button
            type="button"
            onClick={() => setTipoCarga('ingreso')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
              tipoCarga === 'ingreso' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            Me dejaron producto
          </button>
          <button
            type="button"
            onClick={() => setTipoCarga('sobrante')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
              tipoCarga === 'sobrante' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
            }`}
          >
            <PackageCheck className="h-4 w-4" />
            Cargar sobrante
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <select
              value={productoId}
              onChange={(e) => setProductoId(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            >
              <option value="">Producto...</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (Depósito: {getStockDeposito(p.id)})
                </option>
              ))}
            </select>
            {productoId && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-cyan-400">
                <Warehouse className="h-3 w-3" />
                En depósito ahora: {getStockDeposito(productoId)}
              </p>
            )}
          </div>

          <input
            type="number"
            min="0"
            value={cantPacks}
            onChange={(e) => setCantPacks(e.target.value)}
            placeholder="Packs (ej: 2)"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          />

          <input
            type="number"
            min="0"
            value={cantUnidades}
            onChange={(e) => setCantUnidades(e.target.value)}
            placeholder="Unidades sueltas (ej: 5)"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          />

          <select
            value={encargadoId}
            onChange={(e) => setEncargadoId(e.target.value)}
            required={tipoCarga === 'ingreso'}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          >
            <option value="">Quién entrega...</option>
            {encargados.map((enc) => (
              <option key={enc.id} value={enc.id}>
                {enc.nombre} ({enc.rol})
              </option>
            ))}
          </select>

          {tipoCarga === 'ingreso' && (
            <>
              <select
                value={recibeSelect}
                onChange={(e) => setRecibeSelect(e.target.value)}
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
              >
                <option value="">Quién recibe...</option>
                {encargados.map((enc) => (
                  <option key={enc.id} value={enc.nombre}>
                    {enc.nombre} ({enc.rol})
                  </option>
                ))}
                <option value="__otro__">Otro (escribir nombre)...</option>
              </select>

              {recibeSelect === '__otro__' && (
                <input
                  type="text"
                  required
                  value={recibeOtro}
                  onChange={(e) => setRecibeOtro(e.target.value)}
                  placeholder="Nombre de quien recibe"
                  className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                />
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          {msg ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {msg}
            </span>
          ) : (
            <span />
          )}

          <button
            disabled={guardando}
            type="submit"
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : tipoCarga === 'ingreso' ? 'Guardar entrega' : 'Guardar sobrante'}
          </button>
        </div>
      </form>

      {/* Tabla Resumen con Stock en Depósito visible */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950/70 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-center text-cyan-400">En Depósito</th>
                <th className="px-4 py-3 text-center">Dejaron (Pack)</th>
                <th className="px-4 py-3 text-center">Dejaron (Unid.)</th>
                <th className="px-4 py-3 text-center">Sobra (Pack)</th>
                <th className="px-4 py-3 text-center">Sobra (Unid.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {resumen.size === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-zinc-500">
                    No hay productos ni registros para mostrar.
                  </td>
                </tr>
              ) : (
                Array.from(resumen.entries()).map(([id, item]) => (
                  <tr key={id} className="hover:bg-zinc-800/40">
                    <td className="px-4 py-3 font-medium text-white">{item.nombre}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.stockDeposito > 0
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {item.stockDeposito}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-400">
                      {item.dejaronPack}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-200">
                      {item.dejaronUnidad}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-400">
                      {item.sobroPack}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-200">
                      {item.sobroUnidad}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Últimos sobrantes cargados */}
      {sobrantesFiltrados.length > 0 && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Registro de sobrantes ({modoFiltro === 'total' ? 'Total' : fechaFiltro})
          </h3>
          <div className="space-y-2">
            {sobrantesFiltrados.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl bg-zinc-950 px-3.5 py-2 text-xs"
              >
                <span className="text-zinc-200">
                  <strong>{s.productos?.nombre}</strong> — {s.cantidad} {s.presentacion}
                  {modoFiltro === 'total' && (
                    <span className="ml-2 text-zinc-500">({s.fecha_operativa})</span>
                  )}
                </span>
                <button
                  onClick={() => onEliminarSobrante(s.id)}
                  className="text-zinc-500 hover:text-rose-400"
                  title="Eliminar sobrante"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}