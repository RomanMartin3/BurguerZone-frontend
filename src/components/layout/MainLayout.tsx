import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCaja } from '../../context/CajaContext';

export const MainLayout = () => {
  const location = useLocation();
  const isPOS = location.pathname === '/' || location.pathname === '/pos';
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const { usuario } = useAuth();
  const { cajaActual } = useCaja();

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault();
        navigate('/');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [navigate]);

  const nombre = usuario?.nombreUsuario || 'Caja';

  return (
    <div className="flex flex-col h-screen bg-surface-base text-ink-primary overflow-hidden">
      {/* Barra superior plana */}
      <header className="bg-surface-base border-b border-surface-line h-14 px-4 flex justify-between items-center z-40 shrink-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="w-10 h-10 flex items-center justify-center bg-surface-card border border-surface-line text-ink-primary hover:border-brand-cyan"
            aria-label="Alternar menú de navegación"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Logo chico una sola vez sobre negro */}
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/burger-zone-logo.png"
              alt="Burguer Zone"
              className="w-9 h-9 object-contain shrink-0"
            />
            <span className="font-condensed font-bold text-2xl tracking-wide text-ink-primary uppercase">
              BURGUER ZONE
            </span>
          </Link>

          <div className="hidden md:flex items-center pl-4 border-l border-surface-line">
            <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
              {isPOS ? 'Caja · Take Away' : 'Administración'}
            </span>
          </div>
        </div>

        {/* Estado explícito de caja (texto + color) y operador */}
        <div className="flex items-center gap-3">
          {cajaActual ? (
            <Link
              to="/caja"
              className="px-3 py-1 bg-surface-card border border-brand-veggie text-brand-veggie text-sm font-bold uppercase"
            >
              Caja abierta
            </Link>
          ) : (
            <Link
              to="/caja"
              className="px-3 py-1 bg-surface-card border border-surface-line text-ink-secondary text-sm font-bold uppercase hover:border-ink-secondary"
            >
              Caja sin turno
            </Link>
          )}

          <div className="px-3 py-1 bg-surface-card border border-surface-line text-sm font-semibold text-ink-primary">
            {nombre}
          </div>
        </div>
      </header>

      {/* Contenedor principal */}
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

        <main
          className={`flex-1 overflow-auto ${
            isPOS ? 'p-0 overflow-hidden' : 'p-4 lg:p-6'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};
