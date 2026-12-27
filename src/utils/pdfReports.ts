import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Movimiento, StockActual } from '../types/inventory';

export function generarReportePDF(
  modo: 'dia' | 'total',
  fecha: string,
  movimientos: Movimiento[],
  stock: StockActual[]
) {
  const doc = new jsPDF();
  const titulo =
    modo === 'dia'
      ? `Cierre de Cantinas - Fecha: ${fecha}`
      : 'Reporte Total Acumulado - Carnavales de Nogoyá';

  // Header moderno oscuro
  doc.setFillColor(18, 18, 22);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(245, 158, 11); // Amber
  doc.setFontSize(16);
  doc.text('CARNAVALES DE NOGOYÁ', 14, 13);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text(titulo, 14, 21);

  const filtrados =
    modo === 'dia'
      ? movimientos.filter((m) => m.fecha_operativa === fecha)
      : movimientos;

  // 1. Resumen de egresos por producto
  const egresosPorProducto = new Map<string, { nombre: string; unidad: string; c1: number; c2: number; total: number }>();
  filtrados
    .filter((m) => m.tipo === 'salida_cantina')
    .forEach((m) => {
      const key = m.producto_id;
      const actual = egresosPorProducto.get(key) || {
        nombre: m.productos?.nombre || 'Producto',
        unidad: m.productos?.unidad || '',
        c1: 0,
        c2: 0,
        total: 0,
      };
      if (m.destino?.nombre === 'Cantina 1') actual.c1 += m.cantidad;
      if (m.destino?.nombre === 'Cantina 2') actual.c2 += m.cantidad;
      actual.total += m.cantidad;
      egresosPorProducto.set(key, actual);
    });

  doc.setTextColor(20, 20, 20);
  doc.setFontSize(12);
  doc.text('Resumen de Salidas hacia Cantinas', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['Producto', 'Unidad', 'Cantina 1', 'Cantina 2', 'Total Egresos']],
    body: Array.from(egresosPorProducto.values()).map((item) => [
      item.nombre,
      item.unidad,
      item.c1,
      item.c2,
      item.total,
    ]),
    headStyles: { fillColor: [24, 24, 27], textColor: [245, 158, 11] },
    styles: { fontSize: 9 },
  });

  // 2. Resumen por Encargado
  const porEncargado = new Map<string, number>();
  filtrados
    .filter((m) => m.tipo === 'salida_cantina')
    .forEach((m) => {
      const nombre = m.encargados?.nombre || 'Desconocido';
      porEncargado.set(nombre, (porEncargado.get(nombre) || 0) + m.cantidad);
    });

  const yEncargados = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  doc.text('Unidades Trasladadas por Encargado', 14, yEncargados);

  autoTable(doc, {
    startY: yEncargados + 4,
    head: [['Encargado', 'Total Unidades / Bultos Llevados']],
    body: Array.from(porEncargado.entries()).map(([nombre, total]) => [nombre, total]),
    headStyles: { fillColor: [24, 24, 27], textColor: [245, 158, 11] },
    styles: { fontSize: 9 },
  });

  // 3. Stock remanente en depósito (si es total)
  if (modo === 'total') {
    const yStock = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
    doc.text('Stock Remanente Actual en Depósito', 14, yStock);

    autoTable(doc, {
      startY: yStock + 4,
      head: [['Producto', 'En Depósito', 'Enviado C1', 'Enviado C2']],
      body: stock.map((s) => [s.nombre, s.stock_deposito, s.total_cantina_1, s.total_cantina_2]),
      headStyles: { fillColor: [24, 24, 27], textColor: [245, 158, 11] },
      styles: { fontSize: 9 },
    });
  }

  // 4. Detalle cronológico
  const yDetalle = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  doc.text('Detalle de Movimientos', 14, yDetalle);

  autoTable(doc, {
    startY: yDetalle + 4,
    head: [['Fecha', 'Tipo', 'Producto', 'Cant.', 'Destino', 'Encargado']],
    body: filtrados.map((m) => [
      m.fecha_operativa,
      m.tipo === 'ingreso_deposito' ? 'INGRESO' : 'SALIDA',
      m.productos?.nombre || '-',
      m.cantidad,
      m.destino?.nombre || '-',
      m.encargados?.nombre || '-',
    ]),
    headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255] },
    styles: { fontSize: 8 },
  });

  doc.save(
    modo === 'dia'
      ? `Cierre_Cantinas_${fecha}.pdf`
      : `Reporte_Total_Carnavales_Nogoya.pdf`
  );
}