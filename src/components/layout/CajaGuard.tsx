import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCaja } from '../../context/CajaContext';

export const CajaGuard = () => {
  const { cajaActual, cargando } = useCaja();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="h-full w-full bg-slate-50 flex items-center justify-center flex-col gap-4">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-orange-500 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-sm font-bold tracking-widest uppercase">Verificando terminal...</p>
      </div>
    );
  }

  // Si no hay caja y quiere entrar al POS, lo mandamos a la gestión de caja con un mensaje
  if (!cajaActual) {
    // Usamos state para pasar un mensaje a la pantalla de redirección
    return <Navigate to="/caja" state={{ requireApertura: true, from: location.pathname }} replace />;
  }

  return <Outlet />;
};