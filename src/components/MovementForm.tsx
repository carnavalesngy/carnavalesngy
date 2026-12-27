import { useState, useEffect } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Lock } from 'lucide-react';
import {
  Encargado,
  Presentacion,
  Producto,
  StockActual,
  TipoMovimiento,
  Ubicacion,
} from '../types/inventory';

interface Props {
  productos: Producto[];
  ubicaciones: Ubicacion[];
  encargados: Encargado[];
  stock: StockActual[];
  fechaOperativa: string;
  session: {
    username: string;
    displayName: string;
    isAdmin: boolean;
  };
  onRegistrar: (data: {
    tipo: TipoMovimiento;
    producto_id: string;
    cantidad: number;
    presentacion: Presentacion;
    destino_id: string;
    encargado_id: string;
    fecha_operativa: string;
    observacion?: string;
  }) => Promise<void>;
}

export function MovementForm({
  productos,
  ubicaciones,
  encargados,
  stock,
  fechaOperativa,
  session,
  onRegistrar,
}: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>('salida_cantina');
  const [productoId, setProductoId] = useState('');
  const [cantPacks, setCantPacks] = useState('');
  const [cantUnidades, setCantUnidades] = useState('');
  const [destinoId, setDestinoId] = useState('');
  const [encargadoId, setEncargadoId] = useState('');
  const [recibeSelect, setRecibeSelect] = useState('');
  const [recibeOtro, setRecibeOtro] = useState('');
  const [observacion, setObservacion] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const deposito = ubicaciones.find((u) => u.tipo === 'deposito');
  const cantinas = ubicaciones.filter(
    (u) =>
      u.tipo === 'cantina' ||
      u.nombre.toLowerCase().includes('cantina 1') ||
      u.nombre.toLowerCase().includes('cantina 2')
  );
  const stockProd = stock.find((s) => s.producto_id === productoId)?.stock_deposito ?? 0;

  // Personas disponibles para "Quién recibe" (las creadas en Admin con rol receptor/cantina)
  const listaReceptores = encargados.filter(
    (e) =>
      e.rol === 'receptor' ||
      e.rol === 'cantina' ||
      e.rol === 'deposito' ||
      !/^usuario\d+$/i.test(e.rol || '')
  );

  // Si es usuario común, se auto-asigna su propio registro de encargado y no lo puede cambiar
  useEffect(() => {
    if (!session.isAdmin && encargados.length > 0) {
      const propio = encargados.find(
        (e) =>
          e.rol?.toLowerCase() === session.username.toLowerCase() ||
          e.nombre.toLowerCase() === session.displayName.toLowerCase()
      );
      if (propio) {
        setEncargadoId(propio.id);
      } else {
        setEncargadoId(encargados[0].id);
      }
    }
  }, [session, encargados]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const packs = Number(cantPacks) || 0;
    const unidades = Number(cantUnidades) || 0;
    const destinoFinal = tipo === 'ingreso_deposito' ? deposito?.id : destinoId;
    const nombreEntrega =
      encargados.find((enc) => enc.id === encargadoId)?.nombre || session.displayName;
    const nombreRecibe = (recibeSelect === '__otro__' ? recibeOtro : recibeSelect).trim();

    if (!productoId || !destinoFinal || !encargadoId || (packs <= 0 && unidades <= 0)) {
      setMsg({ text: 'Completá producto, destino, encargado y al menos packs o unidades.', ok: false });
      return;
    }

    if (!nombreRecibe) {
      setMsg({ text: 'Indicá quién recibe el producto.', ok: false });
      return;
    }

    // Detalle exacto de packs + unidades sueltas
    const detalleCantidad = [
      packs > 0 ? `${packs} pack${packs > 1 ? 's' : ''}` : null,
      unidades > 0 ? `${unidades} u.` : null,
    ]
      .filter(Boolean)
      .join(' + ');

    const notaFinal = [
      `Detalle: ${detalleCantidad}`,
      `Entrega: ${nombreEntrega}`,
      `Recibe: ${nombreRecibe}`,
      observacion.trim() || null,
    ]
      .filter(Boolean)
      .join(' • ');

    try {
      setEnviando(true);
      await onRegistrar({
        tipo,
        producto_id: productoId,
        cantidad: packs > 0 ? packs : unidades,
        presentacion: packs > 0 ? 'pack' : 'unidad',
        destino_id: destinoFinal,
        encargado_id: encargadoId,
        fecha_operativa: fechaOperativa,
        observacion: notaFinal,
      });

      setCantPacks('');
      setCantUnidades('');
      setRecibeSelect('');
      setRecibeOtro('');
      setObservacion('');
      setMsg({ text: 'Movimiento registrado y bloqueado (sin edición).', ok: true });
      setTimeout(() => setMsg(null), 3000);
    } catch {
      setMsg({ text: 'Error al guardar en Supabase.', ok: false });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
    >
      {/* Selector de tipo */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
        <button
          type="button"
          onClick={() => setTipo('salida_cantina')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition ${
            tipo === 'salida_cantina' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <ArrowUpFromLine className="h-4 w-4" />
          Salida a Cantina
        </button>
        <button
          type="button"
          onClick={() => setTipo('ingreso_deposito')}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition ${
            tipo === 'ingreso_deposito' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <ArrowDownToLine className="h-4 w-4" />
          Ingreso a Depósito
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">Producto</label>
          <select
            value={productoId}
            onChange={(e) => setProductoId(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          >
            <option value="">Seleccionar producto...</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} ({p.unidad})
              </option>
            ))}
          </select>
          {productoId && tipo === 'salida_cantina' && (
            <p className="mt-1 text-xs text-amber-400">Disponible en depósito: {stockProd}</p>
          )}
        </div>

        {/* Packs y Unidades sueltas al mismo tiempo */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Cantidad de Packs</label>
            <input
              type="number"
              min="0"
              value={cantPacks}
              onChange={(e) => setCantPacks(e.target.value)}
              placeholder="Ej: 2"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Unidades sueltas</label>
            <input
              type="number"
              min="0"
              value={cantUnidades}
              onChange={(e) => setCantUnidades(e.target.value)}
              placeholder="Ej: 5"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {tipo === 'salida_cantina' && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Cantina destino</label>
            <select
              value={destinoId}
              onChange={(e) => setDestinoId(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            >
              <option value="">Elegir cantina...</option>
              {cantinas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Quién entrega (encargado responsable) */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">
            Quién entrega (responsable de la carga)
          </label>
          {session.isAdmin ? (
            <select
              value={encargadoId}
              onChange={(e) => setEncargadoId(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            >
              <option value="">Elegir quién entrega...</option>
              {encargados.map((enc) => (
                <option key={enc.id} value={enc.id}>
                  {enc.nombre} ({enc.rol})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-zinc-300">
              <span>{session.displayName}</span>
              <Lock className="h-4 w-4 text-zinc-500" />
            </div>
          )}
        </div>

        {/* Quién recibe (desplegable con los cargados en Admin + opción Otro) */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">
            Quién recibe
          </label>
          <select
            value={recibeSelect}
            onChange={(e) => setRecibeSelect(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          >
            <option value="">Elegir quién recibe...</option>
            {listaReceptores.map((r) => (
              <option key={r.id} value={r.nombre}>
                {r.nombre} ({r.rol})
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
              placeholder="Escribí el nombre de quien lo recibe"
              className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
            />
          )}
          <p className="mt-1 text-[11px] text-zinc-500">
            Una vez confirmado el movimiento, este registro no se puede modificar.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">Observación (opcional)</label>
          <input
            type="text"
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            placeholder="Ej: Segunda reposición de la noche"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            msg.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {msg.text}
        </div>
      )}

      <button
        disabled={enviando}
        type="submit"
        className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
      >
        {enviando ? 'Guardando...' : 'Confirmar movimiento'}
      </button>
    </form>
  );
}