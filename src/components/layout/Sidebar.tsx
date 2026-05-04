import { NavLink, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, Wallet, Settings, LogOut, Receipt, ClipboardList, Gift } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const Sidebar = ({ isOpen, setIsOpen }: SidebarProps) => {

  const { logout } = useAuth(); // <-- NUEVO
  const navigate = useNavigate();

  const menuItems = [
    { title: 'Panel de Control', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { title: 'Terminal de Ventas', path: '/pos', icon: <ShoppingCart size={18} /> },
    { title: 'Historial de Ventas', path: '/historial', icon: <Receipt size={18} /> },
    { title: 'Stock & Inventario', path: '/inventario', icon: <Package size={18} /> },
    { title: 'Control de Caja', path: '/caja', icon: <Wallet size={18} /> },
    { title: 'Movimientos Stock', path: '/movimientos', icon: <ClipboardList size={18} /> },
    { title: 'Promociones', path: '/promociones', icon: <Gift size={18} /> },
    
    { title: 'Control de Caja', path: '/caja', icon: <Wallet size={18} /> },
    
  ];

  const handleLogout = () => {
    logout(); // Borra el token de localStorage y limpia el estado global
    navigate('/login'); // Redirige al login
  };

  return (
    <>
      {/* OVERLAY PARA CELULARES (Se dibuja debajo del header) */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 lg:hidden transition-opacity"
          style={{ top: '3.5rem' }} 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* MENÚ LATERAL DESLIZABLE (Anclado debajo del Top Navbar) */}
      <aside 
        className={`fixed top-14 left-0 h-[calc(100vh-3.5rem)] w-64 bg-white flex flex-col border-r border-slate-200 z-40 shadow-2xl lg:shadow-none transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="flex-1 p-3 flex flex-col gap-1.5 overflow-y-auto pt-4">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => {
                if (window.innerWidth < 1024) setIsOpen(false);
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 font-bold ${
                  isActive 
                    ? 'bg-orange-50 text-orange-700 border-l-4 border-orange-500' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-orange-600'
                }`
              }
            >
              {item.icon}
              <span className="text-sm tracking-tight">{item.title}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1 bg-slate-50">
          <Link 
            to="/configuracion" 
            onClick={() => window.innerWidth < 1024 && setIsOpen(false)}
            className="flex items-center gap-3 px-3 py-2 text-slate-500 hover:text-orange-600 w-full rounded-md hover:bg-white transition-colors text-sm font-bold"
          >
            <Settings size={18} />
            Configuración
          </Link>
          <button
          onClick={handleLogout}
           className="flex items-center gap-3 px-3 py-2 text-red-600 hover:text-red-700 w-full rounded-md hover:bg-red-50 transition-colors text-sm font-bold mt-1">
            <LogOut size={18} />
            Cerrar Sesión
          </button>
        </div>
      </aside>
    </>
  );
};