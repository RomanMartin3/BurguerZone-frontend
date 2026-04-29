import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CajaProvider } from './context/CajaContext';
import { MainLayout } from './components/layout/MainLayout';
import { CajaGuard } from './components/layout/CajaGuard';

// Páginas
import Dashboard from './pages/Dashboard';
import AperturaCaja from './pages/AperturaCaja';
import PuntoDeVenta from './pages/PuntoDeVenta';
import Inventario from './pages/Inventario'; 
import { Configuracion } from './pages/Configuracion';
import CierreCaja from './pages/CierreCaja';
import HistorialVentas from './pages/HistorialVentas';
import MovimientosStock from './pages/MovimientosStock';
import { Promociones } from './pages/Promociones';

function App() {
  return (
    <BrowserRouter>
      <CajaProvider>
        <Routes>
          
          {/* PANTALLA SIN MENÚ */}
          <Route path="/abrir-turno" element={<AperturaCaja />} />

          {/* EL ENVOLTORIO MAESTRO: Dibuja la Barra y el Menú */}
          <Route element={<MainLayout />}>
            
            {/* 🟢 RUTAS ADMINISTRATIVAS (Cualquier persona logueada puede verlas, sin abrir caja) */}
            <Route path="/configuracion" element={<Configuracion />} />
            <Route path="/historial" element={<HistorialVentas />} />
            <Route path="/movimientos" element={<MovimientosStock />} />
            <Route path="/inventario" element={<Inventario />} />
            <Route path="/promociones" element={<Promociones />} />

            {/* 🔴 RUTAS OPERATIVAS (El Portero te exige tener un Turno/Caja abierta) */}
            <Route element={<CajaGuard />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pos" element={<PuntoDeVenta />} />
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/caja" element={<CierreCaja />} />
            </Route>

          </Route>

          {/* RUTA COMODÍN (Si escribe cualquier URL rota, vuelve al dashboard) */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Routes>
      </CajaProvider>
    </BrowserRouter>
  );
}

export default App;