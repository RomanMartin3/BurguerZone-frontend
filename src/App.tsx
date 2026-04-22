import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CajaProvider } from './context/CajaContext';
import { MainLayout } from './components/layout/MainLayout';
import { CajaGuard } from './components/layout/CajaGuard';
import Dashboard from './pages/Dashboard';
import AperturaCaja from './pages/AperturaCaja';
import PuntoDeVenta from './pages/PuntoDeVenta';
import Inventario from './pages/Inventario'; 
import { Configuracion } from './pages/Configuracion';
import CierreCaja from './pages/CierreCaja';
import { HistorialVentas } from './pages/HistorialVentas';

function App() {
  return (
    <BrowserRouter>
      {/* 1. Proveedor de Estado: Envuelve toda la app */}
      <CajaProvider>
        <Routes>
          
          {/* 2. Rutas Públicas: El Portero no te pide caja acá */}
          <Route path="/abrir-turno" element={<AperturaCaja />} />
          

          {/* 3. Rutas Privadas: El Portero (CajaGuard) te frena acá */}
          <Route element={<CajaGuard />}>
            
            {/* Si pasás al portero, te carga el layout con el menú lateral */}
            <Route element={<MainLayout />}>
            <Route path="/configuracion" element={<Configuracion />} />
            <Route path="/historial" element={<HistorialVentas />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              
              
              <Route path="/pos" element={<PuntoDeVenta />} />

              {/* Pantallas futuras */}
              <Route path="/inventario" element={<Inventario />} />
              <Route path="/caja" element={<CierreCaja />} />
            </Route>
            
          </Route>
          

        </Routes>
      </CajaProvider>
    </BrowserRouter>
  );
}

export default App;