import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Login } from './components/Login';
import { AdminPanel } from './components/AdminPanel';
import { StockDashboard } from './components/StockDashboard';
import { MovementForm } from './components/MovementForm';
import { CantinaView } from './components/CantinaView';
import { DailyClosing } from './components/DailyClosing';
import { HistoryTable } from './components/HistoryTable';
import { useInventory } from './hooks/useInventory';

interface SessionUser {
  username: string;
  displayName: string;
  isAdmin: boolean;
}

export function App() {
  const [session, setSession] = useState<SessionUser | null>(() => {
    try {
      const saved = localStorage.getItem('carnaval-session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState('stock');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const {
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
  } = useInventory();

  const handleLogout = () => {
    localStorage.removeItem('carnaval-session');
    setSession(null);
    setTab('stock');
  };

  // Si no está logueado, no deja entrar a la app
  if (!session) {
    return <Login onLogin={(user) => setSession(user)} />;
  }

  // Envuelve registrarMovimiento para dejar trazabilidad de qué usuario lo cargó
  const registrarConUsuario = async (
    payload: Parameters<typeof registrarMovimiento>[0]
  ) => {
    const notaUsuario = payload.observacion
      ? `${payload.observacion} • [Cargado por: ${session.displayName}]`
      : `[Cargado por: ${session.displayName}]`;
    await registrarMovimiento({ ...payload, observacion: notaUsuario });
  };

  return (
    <div className="min-h-screen bg-zinc-950 pb-12 text-zinc-100">
      <Navbar
        tab={tab}
        setTab={setTab}
        usuario={session.displayName}
        isAdmin={session.isAdmin}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-zinc-400">
            Sincronizando stock con la base de datos...
          </div>
        ) : (
          <>
            {tab === 'stock' && <StockDashboard stock={stock} />}
            {tab === 'movimiento' && (
              <MovementForm
                productos={productos}
                ubicaciones={ubicaciones}
                encargados={encargados}
                stock={stock}
                fechaOperativa={fecha}
                session={session}
                onRegistrar={registrarConUsuario}
              />
            )}
            {(tab === 'cantina1' || tab === 'cantina2') && (
              <CantinaView
                cantinaNombre={tab === 'cantina1' ? 'Cantina 1' : 'Cantina 2'}
                productos={productos}
                ubicaciones={ubicaciones}
                encargados={encargados}
                movimientos={movimientos}
                sobrantes={sobrantes}
                stock={stock}
                fechaDefault={fecha}
                onRegistrarMovimiento={registrarConUsuario}
                onRegistrarSobrante={registrarSobrante}
                onEliminarSobrante={eliminarSobrante}
              />
            )}
            {tab === 'cierre' && (
              <DailyClosing
                fecha={fecha}
                setFecha={setFecha}
                movimientos={movimientos}
                stock={stock}
              />
            )}
            {tab === 'historial' && (
              <HistoryTable movimientos={movimientos} onEliminar={eliminarMovimiento} />
            )}
            {tab === 'admin' && session.isAdmin && (
              <AdminPanel
                productos={productos}
                ubicaciones={ubicaciones}
                encargados={encargados}
                movimientos={movimientos}
                fechaOperativa={fecha}
                onRecargar={cargarTodo}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;