export type TipoMovimiento = 'ingreso_deposito' | 'salida_cantina' | 'ajuste_deposito';
export type Presentacion = 'pack' | 'unidad';

export interface Ubicacion {
  id: string;
  nombre: string;
  tipo: 'deposito' | 'cantina';
}

export interface Encargado {
  id: string;
  nombre: string;
  rol: string;
}

export interface Producto {
  id: string;
  nombre: string;
  categoria: string;
  unidad: string;
  stock_minimo: number;
}

export interface StockActual {
  producto_id: string;
  nombre: string;
  categoria: string;
  unidad: string;
  stock_minimo: number;
  stock_deposito: number;
  total_cantina_1: number;
  total_cantina_2: number;
}

export interface Movimiento {
  id: string;
  fecha_operativa: string;
  tipo: TipoMovimiento;
  producto_id: string;
  cantidad: number;
  presentacion: Presentacion;
  origen_id: string | null;
  destino_id: string;
  encargado_id: string;
  observacion: string | null;
  created_at: string;
  productos?: { nombre: string; unidad: string };
  destino?: { nombre: string };
  encargados?: { nombre: string };
}

export interface CantinaSobrante {
  id: string;
  fecha_operativa: string;
  cantina_nombre: 'Cantina 1' | 'Cantina 2';
  producto_id: string;
  cantidad: number;
  presentacion: Presentacion;
  encargado_id: string | null;
  created_at: string;
  productos?: { nombre: string };
  encargados?: { nombre: string };
}