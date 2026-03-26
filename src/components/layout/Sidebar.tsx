import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, Wallet, Settings, LogOut } from 'lucide-react';

export const Sidebar = () => {
  const menuItems = [
    // Iconos más chicos (size 18)
    { title: 'Panel de Control', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { title: 'Terminal de Ventas', path: '/pos', icon: <ShoppingCart size={18} /> },
    { title: 'Stock & Inventario', path: '/inventario', icon: <Package size={18} /> },
    { title: 'Control de Caja', path: '/caja', icon: <Wallet size={18} /> },
  ];

  return (
    // Fondo más oscuro que el principal (gray-950) y borde derecho
    <aside className="w-60 bg-gray-950 text-gray-100 flex flex-col h-screen fixed left-0 top-0 border-r border-gray-800 z-20">
      {/* Logo con Naranja */}
      <div className="p-4 border-b border-gray-800 flex items-center gap-3">
        <ShoppingCart size={22} className="text-orange-500" />
        <span className="text-lg font-extrabold tracking-tighter text-white">
          TIN<span className="text-orange-500">MARKET</span>
        </span>
      </div>

      {/* Navegación Compacta */}
      <nav className="flex-1 p-3 flex flex-col gap-1.5">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 ${
                isActive 
                  // Ítem activo: Fondo naranja sutil + texto blanco vibrante
                  ? 'bg-orange-600/10 text-white font-semibold border-l-2 border-orange-500' 
                  // Ítem normal: Hover naranja sutil
                  : 'text-gray-400 hover:bg-gray-800 hover:text-orange-400'
              }`
            }
          >
            {item.icon}
            <span className="text-sm tracking-tight">{item.title}</span>
          </NavLink>
        ))}
      </nav>

      {/* Menú inferior compacto */}
      <div className="p-3 border-t border-gray-800 space-y-1">
        <button className="flex items-center gap-3 px-3 py-2 text-gray-500 hover:text-white w-full rounded-md hover:bg-gray-800 transition-colors text-sm">
          <Settings size={18} />
          Configuración
        </button>
        <button className="flex items-center gap-3 px-3 py-2 text-red-400 hover:text-red-300 w-full rounded-md hover:bg-red-950/30 transition-colors text-sm">
          <LogOut size={18} />
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
};