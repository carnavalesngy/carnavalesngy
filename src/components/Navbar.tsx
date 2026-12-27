import { useState } from 'react';
import {
  Warehouse,
  ArrowLeftRight,
  Store,
  FileBarChart2,
  History,
  Menu,
  X,
  LogOut,
  Shield,
} from 'lucide-react';
import logoCarnaval from '../assets/img1.png';

interface NavbarProps {
  tab: string;
  setTab: (t: string) => void;
  usuario: string;
  isAdmin: boolean;
  onLogout: () => void;
}

const ITEMS = [
  { id: 'stock', label: 'Depósito', icon: Warehouse },
  { id: 'movimiento', label: 'Registrar', icon: ArrowLeftRight },
  { id: 'cantina1', label: 'Cantina 1', icon: Store },
  { id: 'cantina2', label: 'Cantina 2', icon: Store },
  { id: 'cierre', label: 'Cierre & PDF', icon: FileBarChart2 },
  { id: 'historial', label: 'Historial', icon: History },
];

export function Navbar({ tab, setTab, usuario, isAdmin, onLogout }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const items = isAdmin
    ? [...ITEMS, { id: 'admin', label: 'Admin', icon: Shield }]
    : ITEMS;

  const handleSelect = (id: string) => {
    setTab(id);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src={logoCarnaval}
            alt="Logo Carnavales de Nogoyá"
            className="h-10 w-10 rounded-xl border border-zinc-800 bg-zinc-900 object-cover shadow-md shadow-amber-500/10"
          />
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">Cantinas Carnaval</h1>
            <p className="text-[11px] text-zinc-400">
              Sesión: <span className="font-medium text-amber-400">{usuario}</span>
            </p>
          </div>
        </div>

        {/* Navegación Desktop */}
        <div className="hidden items-center gap-2 lg:flex">
          <nav className="flex gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            {items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleSelect(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  tab === id
                    ? 'bg-amber-500 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <button
            onClick={onLogout}
            title="Cerrar sesión"
            className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>

        {/* Botón Hamburguesa (Celular / Tablet) */}
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Abrir menú"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-200 transition hover:border-amber-500/50 hover:text-amber-400 lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Menú desplegable Hamburguesa */}
      {menuOpen && (
        <div className="border-t border-zinc-800 bg-zinc-950/98 px-4 py-3 lg:hidden">
          <div className="grid gap-1.5">
            {items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleSelect(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  tab === id
                    ? 'bg-amber-500 font-bold text-zinc-950'
                    : 'bg-zinc-900/60 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
            <button
              onClick={onLogout}
              className="mt-1 flex w-full items-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-left text-sm font-medium text-rose-400"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión ({usuario})
            </button>
          </div>
        </div>
      )}
    </header>
  );
}