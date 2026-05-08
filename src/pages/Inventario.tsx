import { useState } from 'react';
import { PackageSearch, Package, ClipboardList, Tags, Truck } from 'lucide-react';
import { motion } from 'framer-motion'; // Asegúrate de tener instalado framer-motion

// Importamos nuestros nuevos componentes aislados
import { TabProductos } from '../components/inventario/TabProductos';
import { TabMovimientos } from '../components/inventario/TabMovimientos';
import { TabCategorias } from '../components/inventario/TabCategorias';
import { TabProveedores } from '../components/inventario/TabProveedores';

const Inventario = () => {
  const [activeTab, setActiveTab] = useState<'productos' | 'movimientos' | 'categorias' | 'proveedores'>('productos');

  // Definimos las pestañas para un renderizado más limpio
  const tabs = [
    { id: 'productos', label: 'Productos', icon: <Package size={18} /> },
    { id: 'movimientos', label: 'Movimientos de Stock', icon: <ClipboardList size={18} /> },
    { id: 'categorias', label: 'Categorías', icon: <Tags size={18} /> },
    { id: 'proveedores', label: 'Proveedores', icon: <Truck size={18} /> },
  ] as const;

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-in fade-in duration-300">
      
      {/* HEADER UNIFICADO */}
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <PackageSearch size={28} className="text-orange-600" />
          Stock e Inventario
        </h1>
        <p className="text-sm font-medium text-slate-500 mt-1 mb-4">
          Gestión centralizada de catálogo, stock, movimientos y diccionarios de datos.
        </p>

        {/* NAVEGACIÓN DE PESTAÑAS */}
        <div className="flex gap-4 border-b border-slate-200 overflow-x-auto relative">
          {tabs.map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-4 py-3 font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id ? 'text-orange-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.icon} {tab.label}
              
              {/* LÍNEA NARANJA ANIMADA */}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTabLine"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-600"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* RENDERIZADO DINÁMICO */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'productos' && <TabProductos />}
        {activeTab === 'movimientos' && <TabMovimientos />}
        {activeTab === 'categorias' && <TabCategorias />}
        {activeTab === 'proveedores' && <TabProveedores />}
      </div>

    </div>
  );
};

export default Inventario;