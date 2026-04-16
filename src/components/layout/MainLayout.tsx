import { Outlet, useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ArrowLeft } from 'lucide-react';

export const MainLayout = () => {
  const location = useLocation();
  const isPOS = location.pathname === '/pos';

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {!isPOS && <Sidebar />}

      <main className={`${isPOS ? 'ml-0' : 'ml-60'} flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300`}>
        <header className="bg-white border-b border-slate-200 px-6 py-2 flex justify-between items-center z-10 shadow-sm">
          <div className="flex items-center gap-4">
            
            {/* FIX: Botón de salida elegante para el POS */}
            {isPOS && (
               <Link to="/dashboard" title="Salir del Punto de Venta" className="flex items-center gap-3 pr-4 border-r border-slate-200 text-slate-500 hover:text-orange-600 transition-colors group cursor-pointer">
                  <div className="bg-slate-100 p-1.5 rounded-md group-hover:bg-orange-100 transition-colors">
                    <ArrowLeft size={20} className="text-slate-600 group-hover:text-orange-600" />
                  </div>
                  <span className="font-black text-xl tracking-tighter text-slate-900 group-hover:text-orange-600 transition-colors">
                    TIN<span className="text-orange-600">MARKET</span>
                  </span>
               </Link>
            )}

            {!isPOS && (
                <div className="flex flex-col">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-tight">Consola de Mando</h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Sucursal Principal</p>
                </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 rounded border border-green-100 hidden sm:flex">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-bold text-green-700 uppercase">En Línea</span>
             </div>
             <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1 rounded-lg">
               <div className="w-7 h-7 bg-orange-100 text-orange-700 rounded-md flex items-center justify-center font-bold text-xs">RM</div>
               <p className="text-xs font-bold text-slate-900 pr-2">Román Martin</p>
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};