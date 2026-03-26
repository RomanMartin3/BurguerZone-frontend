import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard'; // Importamos el nuevo Dashboard

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          
          {/* Redirigimos la raíz al Dashboard ahora */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* Marcadores de posición para el resto */}
          <Route path="/pos" element={<h1 className="text-2xl font-bold text-white">Terminal de Ventas</h1>} />
          <Route path="/inventario" element={<h1 className="text-2xl font-bold text-white">Stock & Inventario</h1>} />
          <Route path="/caja" element={<h1 className="text-2xl font-bold text-white">Control de Caja</h1>} />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;