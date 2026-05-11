import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Menu, X, ShoppingCart } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCaja } from '../../context/CajaContext'; // 1. Importamos el contexto de la caja

export const MainLayout = () => {
  const location = useLocation();
  const isPOS = location.pathname === '/pos';
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isPOS);
  const navigate = useNavigate();

  const { usuario } = useAuth(); 
  const { cajaActual } = useCaja(); // 2. Traemos el estado actual de la caja

  useEffect(() => {
    setIsSidebarOpen(!isPOS);
  }, [isPOS]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      // Escuchamos si la tecla presionada es F10
      if (event.key === 'F10') {
        event.preventDefault(); // Evita que el navegador abra su propio menú con F10
        navigate('/pos');       // Redirige a la pantalla del POS
      }
    };

    // Añadimos el listener al objeto window
    window.addEventListener('keydown', handleGlobalKeyDown);

    // Limpiamos el evento cuando se desmonte el layout
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [navigate]);

  const nombre = usuario?.nombreUsuario || 'Cajero';
  const iniciales = nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      
      {/* TOP NAVBAR UNIFICADO */}
      <header className="bg-white border-b border-slate-200 h-14 px-4 flex justify-between items-center z-50 shrink-0 shadow-sm relative">
        <div className="flex items-center gap-3 sm:gap-5">
          
          {/* BOTÓN ANIMADO: HAMBURGUESA / CRUZ */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-9 h-9 flex items-center justify-center bg-slate-50 text-slate-600 hover:bg-orange-100 hover:text-orange-600 rounded-md transition-colors relative"
            title="Alternar Menú"
          >
            <div className={`absolute transition-all duration-300 transform ${isSidebarOpen ? 'opacity-0 rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'}`}>
              <Menu size={22} />
            </div>
            <div className={`absolute transition-all duration-300 transform ${isSidebarOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-50'}`}>
              <X size={22} />
            </div>
          </button>

          {/* LOGO */}
          <Link to="/dashboard" className="flex items-center gap-2 group">
            <ShoppingCart size={22} className="text-orange-600 group-hover:scale-110 transition-transform" />
            <span className="text-lg font-black tracking-tighter text-slate-900 hidden sm:block">
              TIN<span className="text-orange-600">MARKET</span>
            </span>
          </Link>

          {/* INDICADOR DE CONTEXTO */}
          <div className="hidden md:flex items-center ml-2 pl-4 border-l border-slate-200">
            {isPOS ? (
               <span className="text-[11px] font-black text-orange-600 uppercase tracking-widest animate-pulse">
                 Terminal Activa
               </span>
            ) : (
               <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                 Consola de Mando
               </span>
            )}
          </div>
        </div>

        {/* PERFIL E INDICADORES (Derecha) */}
        <div className="flex items-center gap-3">
           
           {/* 3. INDICADOR DINÁMICO DE CAJA */}
           {cajaActual ? (
             <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 rounded border border-emerald-200 hidden sm:flex transition-colors">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Caja Abierta</span>
             </div>
           ) : (
             <div className="flex items-center gap-1.5 px-2 py-1 bg-red-50 rounded border border-red-200 hidden sm:flex transition-colors">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span className="text-[10px] font-bold text-red-700 uppercase tracking-widest">Caja Cerrada</span>
             </div>
           )}

           <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1 rounded-lg">
             <div className="w-7 h-7 bg-orange-100 text-orange-700 rounded-md flex items-center justify-center font-black text-xs">
               {iniciales}
             </div>
             <p className="text-xs font-bold text-slate-900 pr-2 hidden sm:block">
               {nombre}
             </p>
           </div>
        </div>
      </header>

      {/* CONTENEDOR INFERIOR */}
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
        
        {/* MAIN CONTENT */}
        <main 
          className={`flex-1 overflow-auto p-4 lg:p-6 transition-all duration-300 ease-in-out ${
            isSidebarOpen ? 'lg:ml-64' : 'ml-0'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};