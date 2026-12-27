import { useState } from 'react';
import { Lock, User, LogIn, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import logoCarnaval from '../assets/img1.png';

interface LoginProps {
  onLogin: (user: { username: string; displayName: string; isAdmin: boolean }) => void;
}

export function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const { data, error: rpcError } = await supabase.rpc('login_usuario', {
        p_username: username.trim().toLowerCase(),
        p_password: password.trim(),
      });

      if (rpcError || !data || data.length === 0) {
        setError('Usuario o contraseña incorrectos.');
        return;
      }

      const u = data[0];
      const session = {
        username: u.username,
        displayName: u.nombre_real,
        isAdmin: u.es_admin,
      };
      localStorage.setItem('carnaval-session', JSON.stringify(session));
      onLogin(session);
    } catch {
      setError('Error al conectar con la base de datos.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-2xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src={logoCarnaval}
            alt="Logo Carnavales de Nogoyá"
            className="h-14 w-14 rounded-2xl border border-zinc-800 bg-zinc-950 object-cover shadow-lg shadow-amber-500/10"
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">Cantinas Carnaval</h1>
            <p className="text-xs text-zinc-400">Nogoyá • Acceso para encargados</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Usuario</label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError('');
                }}
                placeholder="Ej: sesionadmin o usuario1"
                autoComplete="username"
                required
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 pl-10 pr-3.5 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 pl-10 pr-3.5 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {cargando ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}