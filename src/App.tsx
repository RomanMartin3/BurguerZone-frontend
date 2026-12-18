import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { CajaProvider } from './context/CajaContext';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';

// Páginas
import { Login } from './pages/Login';
import Dashboard from './pages/Dashboard';
import PuntoDeVenta from './pages/PuntoDeVenta';
import PedidosDelDia from './pages/PedidosDelDia';
import Administracion from './pages/Administracion';
import Inventario from './pages/Inventario';
import { GestionCaja } from './pages/GestionCaja';
import { HistorialVentas } from './pages/HistorialVentas';
import { Promociones } from './pages/Promociones';
import { Toaster } from 'sonner';
import Clientes from './pages/Clientes';

const AppShell = () => (
  <CajaProvider>
    <Outlet />
  </CajaProvider>
);

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" />
      <AuthProvider>
        <Routes>
          {/* Acceso de sesión */}
          <Route path="/login" element={<Login />} />

          {/* Abre directo en Caja (sin pantalla de inicio ni métricas) */}
          <Route element={<AppShell />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<PuntoDeVenta />} />
              <Route path="/pos" element={<PuntoDeVenta />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pedidos" element={<PedidosDelDia />} />
              <Route path="/admin" element={<Administracion />} />
              <Route path="/caja" element={<GestionCaja />} />
              <Route path="/historial" element={<HistorialVentas />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/promociones" element={<Promociones />} />
              <Route path="/clientes" element={<Clientes />} />
            </Route>
          </Route>

          {/* Cualquier ruta desconocida abre directo en Caja */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
