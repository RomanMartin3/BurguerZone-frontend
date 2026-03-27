import { Navigate, Outlet } from 'react-router-dom';
import { useCaja } from '../../context/CajaContext';

export const CajaGuard = () => {
  const { cajaActual, cargando } = useCaja();

  if (cargando) {
    // Pantalla de carga profesional mientras consultamos a Java
    return (
      <div className="h-screen w-screen bg-gray-950 flex items-center justify-center flex-col gap-4">
        <div className="w-8 h-8 border-4 border-gray-800 border-t-orange-500 rounded-full animate-spin"></div>
        <p className="text-gray-500 text-sm font-medium tracking-widest uppercase">Verificando terminal...</p>
      </div>
    );
  }

  // Si no hay caja, te patea a la pantalla de apertura
  if (!cajaActual) {
    return <Navigate to="/abrir-turno" replace />;
  }

  // Si hay caja, te deja pasar a lo que pediste (Outlet es el MainLayout)
  return <Outlet />;
};