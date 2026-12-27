import { useEffect, useState } from 'react';
import {
  PackagePlus,
  Users,
  UserPlus,
  CheckCircle2,
  Save,
  Pencil,
  Trash2,
  X,
  Check,
  History,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  Encargado,
  Movimiento,
  Presentacion,
  Producto,
  Ubicacion,
} from '../types/inventory';

interface AdminPanelProps {
  productos: Producto[];
  ubicaciones: Ubicacion[];
  encargados: Encargado[];
  movimientos: Movimiento[];
  fechaOperativa: string;
  onRecargar: () => Promise<void>;
}

interface AppUsuarioRow {
  username: string;
  nombre_real: string;
}

export function AdminPanel({
  productos,
  ubicaciones,
  encargados,
  movimientos,
  fechaOperativa,
  onRecargar,
}: AdminPanelProps) {
  // Alta de producto
  const [nombreProd, setNombreProd] = useState('');
  const [categoria, setCategoria] = useState('Bebidas');
  const [unidad, setUnidad] = useState('pack x24');
  const [stockMinimo, setStockMinimo] = useState('10');
  const [cantidadInicial, setCantidadInicial] = useState('0');
  const [presentacionInicial, setPresentacionInicial] = useState<Presentacion>('pack');
  const [msgProd, setMsgProd] = useState<{ text: string; ok: boolean } | null>(null);
  const [guardandoProd, setGuardandoProd] = useState(false);

  // Edición de producto
  const [editProdId, setEditProdId] = useState<string | null>(null);
  const [editProdData, setEditProdData] = useState({
    nombre: '',
    categoria: '',
    unidad: '',
    stock_minimo: 10,
  });

  // Nombres reales de usuarios
  const [nombres, setNombres] = useState<Record<string, string>>({});
  const [msgUsers, setMsgUsers] = useState<{ text: string; ok: boolean } | null>(null);
  const [guardandoUsers, setGuardandoUsers] = useState(false);

  // Alta / Edición de encargados de cantina o receptores
  const [nuevoEncNombre, setNuevoEncNombre] = useState('');
  const [nuevoEncRol, setNuevoEncRol] = useState('cantina');
  const [msgEnc, setMsgEnc] = useState<{ text: string; ok: boolean } | null>(null);
  const [guardandoEnc, setGuardandoEnc] = useState(false);
  const [editEncId, setEditEncId] = useState<string | null>(null);
  const [editEncData, setEditEncData] = useState({ nombre: '', rol: 'cantina' });

  // Edición de movimiento
  const [editMovId, setEditMovId] = useState<string | null>(null);
  const [editMovData, setEditMovData] = useState({
    cantidad: 1,
    presentacion: 'pack' as Presentacion,
    observacion: '',
  });
  const [msgMov, setMsgMov] = useState<{ text: string; ok: boolean } | null>(null);

  const deposito = ubicaciones.find((u) => u.tipo === 'deposito');
  const encargadoAdmin = encargados[0];

  // Filtramos los encargados que NO son usuario1..usuario10 para gestionarlos aparte
  const encargadosExtras = encargados.filter(
    (e) => !/^usuario\d+$/i.test(e.rol || '')
  );

  useEffect(() => {
    supabase
      .from('app_usuarios')
      .select('username, nombre_real')
      .eq('es_admin', false)
      .then(({ data }) => {
        if (data) {
          const mapa: Record<string, string> = {};
          (data as AppUsuarioRow[]).forEach((u) => {
            mapa[u.username] = u.nombre_real;
          });
          setNombres(mapa);
        }
      });
  }, []);

  // --- PRODUCTOS ---
  const handleCrearProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreProd.trim()) return;

    try {
      setGuardandoProd(true);
      const { data: nuevoProd, error: errProd } = await supabase
        .from('productos')
        .insert([
          {
            nombre: nombreProd.trim(),
            categoria: categoria.trim() || 'General',
            unidad: unidad.trim() || 'unidad',
            stock_minimo: Number(stockMinimo) || 10,
            activo: true,
          },
        ])
        .select()
        .single();

      if (errProd || !nuevoProd) throw errProd;

      const cantIni = Number(cantidadInicial);
      if (cantIni > 0 && deposito && encargadoAdmin) {
        const { error: errMov } = await supabase.from('movimientos').insert([
          {
            fecha_operativa: fechaOperativa,
            tipo: 'ingreso_deposito',
            producto_id: nuevoProd.id,
            cantidad: cantIni,
            presentacion: presentacionInicial,
            destino_id: deposito.id,
            encargado_id: encargadoAdmin.id,
            observacion: 'Stock inicial cargado por sesionadmin',
          },
        ]);
        if (errMov) throw errMov;
      }

      setNombreProd('');
      setCantidadInicial('0');
      setMsgProd({ text: 'Producto y stock inicial guardados.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgProd(null), 3000);
    } catch {
      setMsgProd({ text: 'Error al guardar el producto en Supabase.', ok: false });
    } finally {
      setGuardandoProd(false);
    }
  };

  const iniciarEdicionProd = (p: Producto) => {
    setEditProdId(p.id);
    setEditProdData({
      nombre: p.nombre,
      categoria: p.categoria,
      unidad: p.unidad,
      stock_minimo: p.stock_minimo,
    });
  };

  const guardarEdicionProd = async (id: string) => {
    try {
      const { error } = await supabase
        .from('productos')
        .update({
          nombre: editProdData.nombre.trim(),
          categoria: editProdData.categoria.trim(),
          unidad: editProdData.unidad.trim(),
          stock_minimo: Number(editProdData.stock_minimo) || 0,
        })
        .eq('id', id);

      if (error) throw error;
      setEditProdId(null);
      setMsgProd({ text: 'Producto actualizado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgProd(null), 3000);
    } catch {
      setMsgProd({ text: 'Error al actualizar el producto.', ok: false });
    }
  };

  const eliminarProducto = async (p: Producto) => {
    if (!window.confirm(`¿Eliminar "${p.nombre}"? Se ocultará del stock y los selectores.`)) {
      return;
    }
    try {
      const { error } = await supabase
        .from('productos')
        .update({ activo: false })
        .eq('id', p.id);

      if (error) throw error;
      setMsgProd({ text: 'Producto eliminado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgProd(null), 3000);
    } catch {
      setMsgProd({ text: 'Error al eliminar el producto.', ok: false });
    }
  };

  // --- USUARIOS / ENCARGADOS (usuario1..usuario10) ---
  const handleGuardarNombres = async () => {
    try {
      setGuardandoUsers(true);
      const updatesUsers = Object.entries(nombres).map(([username, nombre_real]) =>
        supabase
          .from('app_usuarios')
          .update({ nombre_real: nombre_real.trim() || username })
          .eq('username', username)
      );
      const updatesEncargados = Object.entries(nombres).map(([username, nombre_real]) =>
        supabase
          .from('encargados')
          .update({ nombre: nombre_real.trim() || username })
          .ilike('rol', username)
      );
      await Promise.all([...updatesUsers, ...updatesEncargados]);
      await onRecargar();
      setMsgUsers({ text: 'Nombres actualizados en usuarios y encargados.', ok: true });
      setTimeout(() => setMsgUsers(null), 3000);
    } catch {
      setMsgUsers({ text: 'Error al actualizar los nombres en Supabase.', ok: false });
    } finally {
      setGuardandoUsers(false);
    }
  };

  // --- ENCARGADOS DE CANTINA / RECEPTORES ---
  const handleCrearEncargado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoEncNombre.trim()) return;

    try {
      setGuardandoEnc(true);
      const { error } = await supabase.from('encargados').insert([
        {
          nombre: nuevoEncNombre.trim(),
          rol: nuevoEncRol,
          activo: true,
        },
      ]);
      if (error) throw error;
      setNuevoEncNombre('');
      setMsgEnc({ text: 'Encargado / receptor agregado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgEnc(null), 3000);
    } catch {
      setMsgEnc({ text: 'Error al guardar el encargado en Supabase.', ok: false });
    } finally {
      setGuardandoEnc(false);
    }
  };

  const iniciarEdicionEnc = (e: Encargado) => {
    setEditEncId(e.id);
    setEditEncData({ nombre: e.nombre, rol: e.rol || 'cantina' });
  };

  const guardarEdicionEnc = async (id: string) => {
    if (!editEncData.nombre.trim()) return;
    try {
      const { error } = await supabase
        .from('encargados')
        .update({
          nombre: editEncData.nombre.trim(),
          rol: editEncData.rol,
        })
        .eq('id', id);
      if (error) throw error;
      setEditEncId(null);
      setMsgEnc({ text: 'Encargado actualizado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgEnc(null), 3000);
    } catch {
      setMsgEnc({ text: 'Error al actualizar el encargado.', ok: false });
    }
  };

  const eliminarEncargado = async (e: Encargado) => {
    if (!window.confirm(`¿Eliminar a "${e.nombre}" de la lista de encargados?`)) return;
    try {
      const { error } = await supabase
        .from('encargados')
        .update({ activo: false })
        .eq('id', e.id);
      if (error) throw error;
      setMsgEnc({ text: 'Encargado eliminado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgEnc(null), 3000);
    } catch {
      setMsgEnc({ text: 'Error al eliminar el encargado.', ok: false });
    }
  };

  // --- MOVIMIENTOS ---
  const iniciarEdicionMov = (m: Movimiento) => {
    setEditMovId(m.id);
    setEditMovData({
      cantidad: m.cantidad,
      presentacion: m.presentacion,
      observacion: m.observacion || '',
    });
  };

  const guardarEdicionMov = async (id: string) => {
    try {
      const { error } = await supabase
        .from('movimientos')
        .update({
          cantidad: Number(editMovData.cantidad) || 1,
          presentacion: editMovData.presentacion,
          observacion: editMovData.observacion.trim() || null,
        })
        .eq('id', id);

      if (error) throw error;
      setEditMovId(null);
      setMsgMov({ text: 'Movimiento actualizado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgMov(null), 3000);
    } catch {
      setMsgMov({ text: 'Error al actualizar el movimiento.', ok: false });
    }
  };

  const borrarMovimiento = async (id: string) => {
    if (!window.confirm('¿Borrar este movimiento permanentemente?')) return;
    try {
      const { error } = await supabase.from('movimientos').delete().eq('id', id);
      if (error) throw error;
      setMsgMov({ text: 'Movimiento eliminado.', ok: true });
      await onRecargar();
      setTimeout(() => setMsgMov(null), 3000);
    } catch {
      setMsgMov({ text: 'Error al eliminar el movimiento.', ok: false });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Alta de productos + Stock inicial */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
            <PackagePlus className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Cargar Producto y Stock Inicial</h2>
              <p className="text-xs text-zinc-400">
                Productos activos: {productos.length}
              </p>
            </div>
          </div>

          <form onSubmit={handleCrearProducto} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Nombre del producto</label>
              <input
                type="text"
                required
                value={nombreProd}
                onChange={(e) => setNombreProd(e.target.value)}
                placeholder="Ej: Fernet Branca 750ml"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Categoría</label>
                <input
                  type="text"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  placeholder="Bebidas / Insumos"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Unidad</label>
                <input
                  type="text"
                  value={unidad}
                  onChange={(e) => setUnidad(e.target.value)}
                  placeholder="pack x24 / botella"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Stock inicial</label>
                <input
                  type="number"
                  min="0"
                  value={cantidadInicial}
                  onChange={(e) => setCantidadInicial(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Presentación</label>
                <select
                  value={presentacionInicial}
                  onChange={(e) => setPresentacionInicial(e.target.value as Presentacion)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                >
                  <option value="pack">Pack</option>
                  <option value="unidad">Unidad</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Stock mínimo</label>
                <input
                  type="number"
                  min="0"
                  value={stockMinimo}
                  onChange={(e) => setStockMinimo(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {msgProd && (
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                  msgProd.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {msgProd.text}
              </div>
            )}

            <button
              disabled={guardandoProd}
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {guardandoProd ? 'Guardando...' : 'Agregar producto'}
            </button>
          </form>
        </div>

        {/* Renombrar usuario1..usuario10 */}
        <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
            <Users className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Nombres reales (usuario1 a usuario10)</h2>
              <p className="text-xs text-zinc-400">Se sincroniza en login y desplegable de encargados</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 10 }, (_, idx) => {
              const key = `usuario${idx + 1}`;
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-20 text-xs font-medium text-zinc-400">{key}</span>
                  <input
                    type="text"
                    value={nombres[key] || ''}
                    onChange={(e) => setNombres((prev) => ({ ...prev, [key]: e.target.value }))}
                    placeholder="Nombre real"
                    className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              );
            })}
          </div>

          {msgUsers && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                msgUsers.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {msgUsers.text}
            </div>
          )}

          <button
            type="button"
            disabled={guardandoUsers}
            onClick={handleGuardarNombres}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {guardandoUsers ? 'Guardando...' : 'Guardar nombres en Supabase'}
          </button>
        </div>
      </div>

      {/* Crear / Editar / Eliminar Encargados de Cantina o Quien Recibe */}
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <UserPlus className="h-5 w-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Encargados de cantina / Quien recibe</h2>
            <p className="text-xs text-zinc-400">
              Agregá nombres extra para que aparezcan en el desplegable al registrar movimientos
            </p>
          </div>
        </div>

        <form onSubmit={handleCrearEncargado} className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
          <input
            type="text"
            required
            value={nuevoEncNombre}
            onChange={(e) => setNuevoEncNombre(e.target.value)}
            placeholder="Ej: Lucas Gómez (Cantina 1)"
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
          />
          <select
            value={nuevoEncRol}
            onChange={(e) => setNuevoEncRol(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
          >
            <option value="cantina">Encargado de cantina</option>
            <option value="receptor">Quien recibe</option>
            <option value="deposito">Depósito</option>
          </select>
          <button
            type="submit"
            disabled={guardandoEnc}
            className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {guardandoEnc ? 'Agregando...' : 'Agregar'}
          </button>
        </form>

        {msgEnc && (
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              msgEnc.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {msgEnc.text}
          </div>
        )}

        {encargadosExtras.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th className="py-2 pr-3">Nombre</th>
                  <th className="py-2 pr-3">Rol</th>
                  <th className="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {encargadosExtras.map((e) => {
                  const editando = editEncId === e.id;
                  return (
                    <tr key={e.id} className="hover:bg-zinc-900/80">
                      <td className="py-2.5 pr-3">
                        {editando ? (
                          <input
                            type="text"
                            value={editEncData.nombre}
                            onChange={(ev) =>
                              setEditEncData({ ...editEncData, nombre: ev.target.value })
                            }
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                          />
                        ) : (
                          <span className="font-medium text-white">{e.nombre}</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {editando ? (
                          <select
                            value={editEncData.rol}
                            onChange={(ev) =>
                              setEditEncData({ ...editEncData, rol: ev.target.value })
                            }
                            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                          >
                            <option value="cantina">cantina</option>
                            <option value="receptor">receptor</option>
                            <option value="deposito">deposito</option>
                          </select>
                        ) : (
                          <span className="text-zinc-400">{e.rol}</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {editando ? (
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => guardarEdicionEnc(e.id)}
                              className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 hover:bg-emerald-500/30"
                              title="Guardar"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditEncId(null)}
                              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => iniciarEdicionEnc(e)}
                              className="rounded-lg bg-amber-500/15 p-1.5 text-amber-400 hover:bg-amber-500/25"
                              title="Editar"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => eliminarEncargado(e)}
                              className="rounded-lg bg-rose-500/15 p-1.5 text-rose-400 hover:bg-rose-500/25"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lista de productos (Editar / Eliminar) */}
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <Pencil className="h-5 w-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Editar o eliminar productos</h2>
            <p className="text-xs text-zinc-400">Hacé clic en el lápiz para modificar o en el tacho para ocultar</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-2 pr-3">Nombre</th>
                <th className="py-2 pr-3">Categoría</th>
                <th className="py-2 pr-3">Unidad</th>
                <th className="py-2 pr-3">Stock mín.</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {productos.map((p) => {
                const editando = editProdId === p.id;
                return (
                  <tr key={p.id} className="hover:bg-zinc-900/80">
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <input
                          type="text"
                          value={editProdData.nombre}
                          onChange={(e) => setEditProdData({ ...editProdData, nombre: e.target.value })}
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                        />
                      ) : (
                        <span className="font-medium text-white">{p.nombre}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <input
                          type="text"
                          value={editProdData.categoria}
                          onChange={(e) => setEditProdData({ ...editProdData, categoria: e.target.value })}
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                        />
                      ) : (
                        <span className="text-zinc-400">{p.categoria}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <input
                          type="text"
                          value={editProdData.unidad}
                          onChange={(e) => setEditProdData({ ...editProdData, unidad: e.target.value })}
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                        />
                      ) : (
                        <span className="text-zinc-400">{p.unidad}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <input
                          type="number"
                          min="0"
                          value={editProdData.stock_minimo}
                          onChange={(e) =>
                            setEditProdData({ ...editProdData, stock_minimo: Number(e.target.value) })
                          }
                          className="w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                        />
                      ) : (
                        <span className="text-zinc-300">{p.stock_minimo}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {editando ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => guardarEdicionProd(p.id)}
                            className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 hover:bg-emerald-500/30"
                            title="Guardar"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditProdId(null)}
                            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                            title="Cancelar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => iniciarEdicionProd(p)}
                            className="rounded-lg bg-amber-500/15 p-1.5 text-amber-400 hover:bg-amber-500/25"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarProducto(p)}
                            className="rounded-lg bg-rose-500/15 p-1.5 text-rose-400 hover:bg-rose-500/25"
                            title="Eliminar"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lista de movimientos (Editar / Borrar solo admin) */}
      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <History className="h-5 w-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Editar o borrar movimientos (últimos 25)</h2>
            <p className="text-xs text-zinc-400">Solo el administrador puede modificar o eliminar cargas</p>
          </div>
        </div>

        {msgMov && (
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              msgMov.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {msgMov.text}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-2 pr-3">Fecha</th>
                <th className="py-2 pr-3">Producto</th>
                <th className="py-2 pr-3">Cant. / Pres.</th>
                <th className="py-2 pr-3">Observación / Recibe</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {movimientos.slice(0, 25).map((m) => {
                const editando = editMovId === m.id;
                return (
                  <tr key={m.id} className="hover:bg-zinc-900/80">
                    <td className="py-2.5 pr-3 text-zinc-400">{m.fecha_operativa}</td>
                    <td className="py-2.5 pr-3 font-medium text-white">
                      {m.productos?.nombre || '—'}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            value={editMovData.cantidad}
                            onChange={(e) =>
                              setEditMovData({ ...editMovData, cantidad: Number(e.target.value) })
                            }
                            className="w-16 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                          />
                          <select
                            value={editMovData.presentacion}
                            onChange={(e) =>
                              setEditMovData({
                                ...editMovData,
                                presentacion: e.target.value as Presentacion,
                              })
                            }
                            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                          >
                            <option value="pack">pack</option>
                            <option value="unidad">unidad</option>
                          </select>
                        </div>
                      ) : (
                        <span className="text-amber-400">
                          {m.cantidad} {m.presentacion}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editando ? (
                        <input
                          type="text"
                          value={editMovData.observacion}
                          onChange={(e) =>
                            setEditMovData({ ...editMovData, observacion: e.target.value })
                          }
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
                        />
                      ) : (
                        <span className="text-zinc-400">{m.observacion || '—'}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {editando ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => guardarEdicionMov(m.id)}
                            className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 hover:bg-emerald-500/30"
                            title="Guardar"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMovId(null)}
                            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-400 hover:text-white"
                            title="Cancelar"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => iniciarEdicionMov(m)}
                            className="rounded-lg bg-amber-500/15 p-1.5 text-amber-400 hover:bg-amber-500/25"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => borrarMovimiento(m.id)}
                            className="rounded-lg bg-rose-500/15 p-1.5 text-rose-400 hover:bg-rose-500/25"
                            title="Borrar"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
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