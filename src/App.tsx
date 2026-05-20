import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { type ReactNode } from 'react';
import { CajaProvider } from './context/CajaContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { CajaGuard } from './components/layout/CajaGuard';

// Páginas
import { Login } from './pages/Login';
import Dashboard from './pages/Dashboard';
import PuntoDeVenta from './pages/PuntoDeVenta';
import Inventario from './pages/Inventario'; 
import { GestionCaja } from './pages/GestionCaja';
import { HistorialVentas } from './pages/HistorialVentas';
import { Promociones } from './pages/Promociones';
import { Toaster } from 'sonner';
import Clientes from './pages/Clientes';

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

    <Toaster 
        position="top-center" 
        richColors 
        toastOptions={{
          style: { borderRadius: '12px', padding: '16px', fontWeight: 'bold' }
        }} 
      />
      <AuthProvider>
        <Routes>
          {/* RUTA PÚBLICA */}
          <Route path="/login" element={<Login />} />

          {/* RUTAS PRIVADAS (Requieren estar logueado) */}
          <Route element={<ProtectedApp />}>
            
            <Route element={<MainLayout />}>
              {/* RUTAS ADMINISTRATIVAS (NO requieren Caja Abierta) */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/historial" element={<HistorialVentas />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/promociones" element={<Promociones />} />
              <Route path="/clientes" element={<Clientes />} />
              
              {/* EL CENTRO DE CONTROL DE CAJA SIEMPRE ES ACCESIBLE */}
              <Route path="/caja" element={<GestionCaja />} />
              
              {/* RUTAS OPERATIVAS (SÍ requieren Caja Abierta) */}
              <Route element={<CajaGuard />}>
                <Route path="/pos" element={<PuntoDeVenta />} />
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