import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'; // <-- Agregamos Outlet aquí
import { type ReactNode } from 'react';
import { CajaProvider } from './context/CajaContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { CajaGuard } from './components/layout/CajaGuard';

// Páginas
import { Login } from './pages/Login';
import Dashboard from './pages/Dashboard';
import AperturaCaja from './pages/AperturaCaja';
import PuntoDeVenta from './pages/PuntoDeVenta';
import Inventario from './pages/Inventario'; 
import { Configuracion } from './pages/Configuracion';
import CierreCaja from './pages/CierreCaja';
import { HistorialVentas } from './pages/HistorialVentas';
import { MovimientosStock } from './pages/MovimientosStock';
import { Promociones } from './pages/Promociones';

// 1. Guardián de Autenticación
const AuthGuard = ({ children }: { children: ReactNode }) => {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// 2. Envoltorio Protegido (ESTO ERA LO QUE FALTABA)
// Solo envuelve la aplicación en el CajaProvider si ya pasó el AuthGuard
const ProtectedApp = () => (
  <AuthGuard>
    <CajaProvider>
      <Outlet />
    </CajaProvider>
  </AuthGuard>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* RUTA PÚBLICA */}
          <Route path="/login" element={<Login />} />

          {/* RUTAS PRIVADAS (Requieren estar logueado) */}
          <Route element={<ProtectedApp />}>
            
            <Route path="/abrir-turno" element={<AperturaCaja />} />
            
            <Route element={<MainLayout />}>
              {/* Rutas Administrativas */}
              <Route path="/configuracion" element={<Configuracion />} />
              <Route path="/historial" element={<HistorialVentas />} />
              <Route path="/movimientos" element={<MovimientosStock />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/promociones" element={<Promociones />} />

              {/* Rutas Operativas (Requieren Turno Abierto) */}
              <Route element={<CajaGuard />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/pos" element={<PuntoDeVenta />} />
                <Route path="/caja" element={<CierreCaja />} />
              </Route>
            </Route>

          </Route>

          {/* RUTA COMODÍN */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;