import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, Wallet, Settings, LogOut } from 'lucide-react';

export const Sidebar = () => {
  const menuItems = [
    { title: 'Panel de Control', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { title: 'Terminal de Ventas', path: '/pos', icon: <ShoppingCart size={18} /> },
    { title: 'Stock & Inventario', path: '/inventario', icon: <Package size={18} /> },
    { title: 'Control de Caja', path: '/caja', icon: <Wallet size={18} /> },
  ];

  return (
    <aside className="w-60 bg-white text-gray-700 flex flex-col h-screen fixed left-0 top-0 border-r border-gray-200 z-20 shadow-sm">
      <div className="p-4 border-b border-gray-200 flex items-center gap-3">
        <ShoppingCart size={24} className="text-orange-600" />
        <span className="text-xl font-extrabold tracking-tighter text-gray-900">
          TIN<span className="text-orange-600">MARKET</span>
        </span>
      </div>

      <nav className="flex-1 p-3 flex flex-col gap-1.5">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 font-medium ${
                isActive 
                  ? 'bg-orange-50 text-orange-700 border-l-4 border-orange-500' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-orange-600'
              }`
            }
          >
            {item.icon}
            <span className="text-sm tracking-tight">{item.title}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-gray-200 space-y-1">
        <button className="flex items-center gap-3 px-3 py-2 text-gray-600 hover:text-gray-900 w-full rounded-md hover:bg-gray-50 transition-colors text-sm font-medium">
          <Settings size={18} />
          Configuración
        </button>
        <button className="flex items-center gap-3 px-3 py-2 text-red-600 hover:text-red-700 w-full rounded-md hover:bg-red-50 transition-colors text-sm font-medium">
          <LogOut size={18} />
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
};