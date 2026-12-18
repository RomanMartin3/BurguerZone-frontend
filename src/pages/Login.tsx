import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';

interface LoginResponse {
  token: string;
  nombreUsuario: string;
  rol: string;
  negocioId: number;
}

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const res = await apiFetch<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      login(res.token, {
        nombreUsuario: res.nombreUsuario,
        rol: res.rol,
        negocioId: res.negocioId,
      });
      navigate('/');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'El email o la contraseña son incorrectos.';
      setError(message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface-base text-ink-primary flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface-card border border-surface-line">
        {/* Encabezado sobre negro con el logo de Burger Zone */}
        <div className="bg-surface-base border-b border-surface-line p-6 flex flex-col items-center text-center gap-3">
          <img
            src="/burger-zone-logo.png"
            alt="Burguer Zone"
            className="w-24 h-24 object-contain"
          />
          <div>
            <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
              BURGUER ZONE
            </h1>
            <p className="text-base text-ink-secondary mt-1">
              Sistema interno de caja y cocina
            </p>
          </div>
        </div>

        {/* Formulario */}
        <div className="p-6">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3 bg-surface-base border border-brand-danger text-brand-danger"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p className="text-base font-semibold leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-sm font-bold uppercase text-ink-secondary"
              >
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
                placeholder="admin@burguerzone.com"
                className="w-full px-3 py-3 bg-surface-base border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-bold uppercase text-ink-secondary"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Ingresá tu contraseña"
                  className="w-full px-3 py-3 pr-12 bg-surface-base border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3.5 px-4 mt-2 bg-brand-orange text-surface-base font-condensed font-bold text-2xl uppercase tracking-wide flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              <span>{cargando ? 'Ingresando...' : 'Iniciar sesión'}</span>
              {!cargando && <ArrowRight size={20} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
