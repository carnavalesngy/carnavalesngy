import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  CantinaSobrante,
  Encargado,
  Movimiento,
  Presentacion,
  Producto,
  StockActual,
  TipoMovimiento,
  Ubicacion,
} from '../types/inventory';

export function useInventory() {
  const [stock, setStock] = useState<StockActual[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [sobrantes, setSobrantes] = useState<CantinaSobrante[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [encargados, setEncargados] = useState<Encargado[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);

  const cargarTodo = useCallback(async () => {
    const [resStock, resMov, resSob, resUbi, resEnc, resProd] = await Promise.all([
      supabase.from('v_stock_actual').select('*').order('nombre'),
      supabase
        .from('movimientos')
        .select('*, productos(nombre, unidad), destino:ubicaciones!movimientos_destino_id_fkey(nombre), encargados(nombre)')
        .order('created_at', { ascending: false })
        .limit(400),
      supabase
        .from('cantina_sobrantes')
        .select('*, productos(nombre), encargados(nombre)')
        .order('created_at', { ascending: false })
        .limit(400),
      supabase.from('ubicaciones').select('*').order('tipo', { ascending: false }),
      supabase.from('encargados').select('*').eq('activo', true).order('nombre'),
      supabase.from('productos').select('*').eq('activo', true).order('nombre'),
    ]);

    if (resStock.data) setStock(resStock.data);
    if (resMov.data) setMovimientos(resMov.data as Movimiento[]);
    if (resSob.data) setSobrantes(resSob.data as CantinaSobrante[]);
    if (resUbi.data) setUbicaciones(resUbi.data);
    if (resUbi.error) console.error('ERROR UBICACIONES:', resUbi.error);
    console.log('UBICACIONES CARGADAS:', resUbi.data);
    if (resEnc.data) setEncargados(resEnc.data);
    if (resProd.data) setProductos(resProd.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    cargarTodo();

    const channel = supabase
      .channel('cantinas-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'movimientos' }, cargarTodo)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cantina_sobrantes' }, cargarTodo)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cargarTodo]);

  const registrarMovimiento = async (payload: {
    tipo: TipoMovimiento;
    producto_id: string;
    cantidad: number;
    presentacion: Presentacion;
    destino_id: string;
    encargado_id: string;
    fecha_operativa: string;
    observacion?: string;
  }) => {
    const { error } = await supabase.from('movimientos').insert([payload]);
    if (error) throw error;
    await cargarTodo();
  };

  const registrarSobrante = async (payload: {
    fecha_operativa: string;
    cantina_nombre: 'Cantina 1' | 'Cantina 2';
    producto_id: string;
    cantidad: number;
    presentacion: Presentacion;
    encargado_id?: string | null;
  }) => {
    const { error } = await supabase.from('cantina_sobrantes').insert([payload]);
    if (error) throw error;
    await cargarTodo();
  };

  const eliminarMovimiento = async (id: string) => {
    const { error } = await supabase.from('movimientos').delete().eq('id', id);
    if (error) throw error;
    await cargarTodo();
  };

  const eliminarSobrante = async (id: string) => {
    const { error } = await supabase.from('cantina_sobrantes').delete().eq('id', id);
    if (error) throw error;
    await cargarTodo();
  };

  return {
    stock,
    movimientos,
    sobrantes,
    ubicaciones,
    encargados,
    productos,
    loading,
    cargarTodo,
    registrarMovimiento,
    registrarSobrante,
    eliminarMovimiento,
    eliminarSobrante,
  };
}