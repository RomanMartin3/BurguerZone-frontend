import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export const MainLayout = () => {
  return (
    // Fondo gray-950
    <div className="flex h-screen bg-gray-950 h-full overflow-hidden">
      <Sidebar />

      {/* Contenedor Principal (margen ml-60) */}
      <main className="ml-60 flex-1 flex flex-col h-screen overflow-hidden bg-gray-950">
        
        {/* Barra superior compacta y oscura */}
        <header className="bg-gray-900 border-b border-gray-800 px-6 py-2.5 flex justify-between items-center z-10">
          <div className="flex flex-col">
            <h2 className="text-lg font-bold text-white tracking-tight">Consola de Mando</h2>
            <p className="text-xs text-gray-500">Kiosco Central - Turno Mañana</p>
          </div>
          
          <div className="flex items-center gap-3 border border-gray-700 bg-gray-950 p-1.5 rounded-lg">
            <div className="w-8 h-8 bg-orange-600/10 text-orange-400 rounded-md flex items-center justify-center font-bold text-sm border border-orange-900">
              RM
            </div>
            <div>
              <p className="text-sm font-bold text-white">Román Martin</p>
              <p className="text-xs text-gray-400 opacity-80">Administrador</p>
            </div>
          </div>
        </header>

        {/* Área de contenido: Padding reducido (p-6) y overflow auto */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};