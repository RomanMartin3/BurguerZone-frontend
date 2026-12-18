import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  BarChart3,
  ClipboardList,
  SlidersHorizontal,
  Wallet,
  LogOut,
  Receipt,
  Gift,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const Sidebar = ({ isOpen, setIsOpen }: SidebarProps) => {
  const { logout, token } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { title: 'Caja [F2]', path: '/', icon: <ShoppingBag size={18} /> },
    { title: 'Dashboard', path: '/dashboard', icon: <BarChart3 size={18} /> },
    { title: 'Pedidos del día', path: '/pedidos', icon: <ClipboardList size={18} /> },
    { title: 'Administración', path: '/admin', icon: <SlidersHorizontal size={18} /> },
    { title: 'Control de Caja', path: '/caja', icon: <Wallet size={18} /> },
    { title: 'Historial de Pedidos', path: '/historial', icon: <Receipt size={18} /> },
    { title: 'Promociones', path: '/promociones', icon: <Gift size={18} /> },
    { title: 'Clientes', path: '/clientes', icon: <Users size={18} /> },
  ];

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/login');
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 top-14 bg-surface-base/75 z-30"
        onClick={() => setIsOpen(false)}
      />

      <aside className="fixed top-14 left-0 h-[calc(100vh-3.5rem)] w-64 bg-surface-card flex flex-col border-r border-surface-line z-40">
        <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 border text-base font-bold ${
                  isActive
                    ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                    : 'border-transparent text-ink-primary hover:border-surface-line hover:bg-surface-base'
                }`
              }
            >
              {item.icon}
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-surface-line bg-surface-base">
          {token ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 border border-brand-danger text-brand-danger w-full text-base font-bold hover:bg-brand-danger hover:text-ink-primary"
            >
              <LogOut size={18} />
              <span>Cerrar sesión</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/login');
              }}
              className="flex items-center gap-3 px-3 py-2.5 border border-surface-line text-ink-primary w-full text-base font-bold hover:border-brand-cyan hover:text-brand-cyan"
            >
              <LogOut size={18} />
              <span>Iniciar sesión</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
