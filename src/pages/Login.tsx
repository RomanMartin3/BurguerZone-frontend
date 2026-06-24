import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ShoppingBag, Eye, EyeOff, AlertCircle,
  TrendingUp, Shield, Zap, Users, ArrowRight
} from 'lucide-react';

export const Login = () => {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShow] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      login(res.token, {
        nombreUsuario: res.nombreUsuario,
        rol: res.rol,
        negocioId: res.negocioId,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'El email o la contraseña son incorrectos.');
    } finally {
      setCargando(false);
    }
  };

  const features = [
    { icon: TrendingUp, title: 'Ventas en tiempo real',  desc: 'Métricas del día actualizadas al instante en el dashboard.'   },
    { icon: Zap,        title: 'Terminal ultrarrápida',   desc: 'Punto de venta con soporte para escáner de código de barras.' },
    { icon: Shield,     title: 'Control de caja',         desc: 'Apertura, cierre y auditoría detallada de cada turno.'        },
    { icon: Users,      title: 'Gestión de clientes',     desc: 'Historial de compras, deudas y fidelización centralizada.'    },
  ];

  return (
    <div className="flex h-screen w-full bg-[#0c111d] overflow-hidden relative">

      {/* Textura de fondo */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)`,
          backgroundSize: '32px 32px',
        }}
      />

      {/* Luces de ambiente */}
      <div className="absolute -top-48 -left-48 w-[700px] h-[700px] rounded-full bg-orange-500/[0.07] blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-64 -right-48 w-[600px] h-[600px] rounded-full bg-violet-600/[0.06] blur-[100px] pointer-events-none" />

      {/* ════════════════════════
          PANEL IZQUIERDO
      ════════════════════════ */}
      <div className="hidden lg:flex lg:w-[52%] flex-col border-r border-white/[0.06] relative z-10 px-20 py-14">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/25">
            <ShoppingBag size={19} className="text-white" />
          </div>
          <span className="text-xl font-black tracking-tighter text-white">
            TIN<span className="text-orange-400">MARKET</span>
          </span>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-8">

          {/* Titular */}
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.15em] uppercase text-orange-400 border border-orange-400/25 bg-orange-400/[0.08] px-3 py-1.5 rounded-full">
              <Zap size={10} strokeWidth={2.5} />
              Sistema de gestión comercial
            </span>

            <h2 className="text-[3rem] font-black text-white leading-[1.08] tracking-tight">
              Todo lo que necesitás<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-300">
                para gestionar tu negocio.
              </span>
            </h2>

            <p className="text-slate-400 text-[15px] leading-relaxed max-w-[420px]">
              Vendé, controlá el stock, administrá la caja y conocé a tus clientes — todo desde una sola plataforma.
            </p>
          </div>

          {/* Separador sutil antes del grid */}
          <div className="border-t border-white/[0.06]" />

          {/* Bento grid */}
          <div className="grid grid-cols-2 gap-3">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] hover:border-orange-500/20 rounded-2xl p-5 transition-all duration-200"
              >
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-3.5 group-hover:bg-orange-500/20 transition-colors">
                  <Icon size={15} className="text-orange-400" />
                </div>
                <p className="text-[13px] font-semibold text-white/90 mb-1.5">{title}</p>
                <p className="text-[12.5px] text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-slate-600 text-xs">© 2025 TinMarket · Todos los derechos reservados</p>
      </div>

      {/* ════════════════════════
          PANEL DERECHO
      ════════════════════════ */}
      <div className="flex-1 flex items-center justify-center px-8 relative z-10">

        {/* Glow detrás de la card */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(249,115,22,0.07), transparent 70%)' }}
        />

        {/* Card */}
        <div className="relative w-full max-w-[460px] bg-white rounded-3xl border border-white/10 shadow-[0_32px_80px_-8px_rgba(0,0,0,0.6)] overflow-hidden">

          {/* Acento naranja en el borde superior */}
          <div className="h-[3px] w-full bg-gradient-to-r from-orange-500 via-orange-400 to-orange-500/40" />

          <div className="p-9">

            {/* Header de la card: logo solo para mobile, título directo para desktop */}
            <div className="flex lg:hidden items-center gap-2.5 mb-7">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shadow shadow-orange-500/25">
                <ShoppingBag size={16} className="text-white" />
              </div>
              <span className="text-base font-black tracking-tighter text-slate-900">
                TIN<span className="text-orange-500">MARKET</span>
              </span>
            </div>

            <h1 className="text-[1.6rem] font-black text-slate-900 leading-tight tracking-tight mb-1.5">
              Bienvenido de vuelta
            </h1>
            <p className="text-slate-400 text-sm mb-7 leading-relaxed">
              Ingresá tus credenciales para acceder al sistema.
            </p>

            {/* Error */}
            {error && (
              <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl">
                <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm font-medium leading-relaxed">{error}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-5">

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoFocus
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  className="w-full h-[46px] px-4 bg-white border border-slate-300 text-slate-900 text-[15px] rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 hover:border-slate-400 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full h-[46px] px-4 pr-12 bg-white border border-slate-300 text-slate-900 text-[15px] rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 hover:border-slate-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!showPassword)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-0.5"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* Botón con hover explícito */}
              <button
                type="submit"
                disabled={cargando}
                className="w-full h-[46px] mt-1 rounded-xl font-bold text-[15px] text-white flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-orange-500/30"
                style={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }}
              >
                {cargando ? (
                  <>
                    <svg className="animate-spin w-4 h-4 text-white/80" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Verificando...
                  </>
                ) : (
                  <>
                    Iniciar sesión
                    <ArrowRight size={16} strokeWidth={2.5} />
                  </>
                )}
              </button>

            </form>

            {/* Footer con separador */}
            <div className="mt-7 pt-6 border-t border-slate-100 text-center">
              <p className="text-slate-400 text-[13px]">
                ¿Problemas para ingresar?{' '}
                <span className="text-orange-500 font-semibold cursor-pointer hover:text-orange-600 hover:underline transition-colors">
                  Contactar soporte
                </span>
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
