import { useState } from 'react';
import { PackageSearch, Package, ClipboardList, Tags, Truck } from 'lucide-react';

// Importamos nuestros nuevos componentes aislados
import { TabProductos } from '../components/inventario/TabProductos';
import { TabMovimientos } from '../components/inventario/TabMovimientos';
import { TabCategorias } from '../components/inventario/TabCategorias';
import { TabProveedores } from '../components/inventario/TabProveedores';

const Inventario = () => {
  const [activeTab, setActiveTab] = useState<'productos' | 'movimientos' | 'categorias' | 'proveedores'>('productos');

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
        <div className="flex gap-4 border-b border-slate-200 overflow-x-auto">
          <button 
            onClick={() => setActiveTab('productos')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${activeTab === 'productos' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Package size={18} /> Productos
          </button>
          <button 
            onClick={() => setActiveTab('movimientos')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${activeTab === 'movimientos' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <ClipboardList size={18} /> Movimientos de Stock
          </button>
          <button 
            onClick={() => setActiveTab('categorias')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${activeTab === 'categorias' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Tags size={18} /> Categorías
          </button>
          <button 
            onClick={() => setActiveTab('proveedores')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${activeTab === 'proveedores' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Truck size={18} /> Proveedores
          </button>
        </div>
      </div>

      {/* RENDERIZADO DINÁMICO (Llama al componente correspondiente) */}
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