import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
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
import { CierreCaja } from './pages/CierreCaja';
import { HistorialVentas } from './pages/HistorialVentas';
import { Promociones } from './pages/Promociones';

const AuthGuard = ({ children }: { children: ReactNode }) => {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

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
            
            {/* Pantalla independiente de Apertura */}
            <Route path="/abrir-turno" element={<AperturaCaja />} />
            
            <Route element={<MainLayout />}>
              {/* RUTAS ADMINISTRATIVAS (NO requieren Caja Abierta) */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/historial" element={<HistorialVentas />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/promociones" element={<Promociones />} />
              
              {/* RUTAS OPERATIVAS (SÍ requieren Caja Abierta) */}
              <Route element={<CajaGuard />}>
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