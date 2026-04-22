import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Search, Plus, Edit2, Trash2, PackageSearch, ClipboardList } from 'lucide-react';
import { ProductoFormModal } from '../components/inventario/ProductoFormModal';

const Inventario = () => {
  const NEGOCIO_ID = 1;
  const navigate = useNavigate();

  const [productos, setProductos] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  // Estados del Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<any | null>(null);

  const cargarProductos = async () => {
    setCargando(true);
    try {
      const data = await apiFetch<any[]>(`/productos?negocioId=${NEGOCIO_ID}`);
      setProductos(data);
    } catch (error) {
      console.error("Error al cargar inventario", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  const handleEliminar = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de eliminar "${nombre}"? Esta acción no se puede deshacer.`)) return;
    try {
      await apiFetch(`/productos/${id}`, { method: 'DELETE' });
      cargarProductos();
    } catch (error) {
      alert("Error al eliminar el producto");
    }
  };
  const getAbreviaturaUnidad = (unidad: string) => {
  switch(unidad) {
    case 'KG': return 'kg.';
    case 'LITRO': return 'Lit.';
    default: return 'Unid';
  }
};

  const abrirModalNuevo = () => {
    setProductoEditando(null);
    setIsModalOpen(true);
  };

  const abrirModalEdicion = (producto: any) => {
    setProductoEditando(producto);
    setIsModalOpen(true);
  };

  // Filtrado cliente-side ultra rápido
  const productosFiltrados = productos.filter(p => 
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    (p.sku && p.sku.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full space-y-4 animate-in fade-in duration-300">
      
      {/* HEADER: Título y Buscador */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <PackageSearch size={28} className="text-orange-600" />
            Catálogo y Stock
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Gestioná tus productos, precios y niveles de inventario.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all font-medium text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <Button 
            onClick={() => navigate('/movimientos')} 
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg shadow-sm font-bold transition-colors"
          >
            <ClipboardList size={18} />
            <span className="hidden sm:inline">Ajustar Stock</span>
        </Button>
          <Button onClick={abrirModalNuevo} className="shadow-md bg-slate-900 hover:bg-slate-800 text-white">
            <Plus size={18} />
            <span className="hidden sm:inline">Nuevo Producto</span>
          </Button>
        </div>
      </div>

      {/* DATA GRID (Tabla) */}
      <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
        <div className="overflow-x-auto flex-1">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">SKU</th>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Nombre del Producto</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Stock</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Costo</th>
                <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest">Margen</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-orange-600 uppercase tracking-widest">Precio Final</th>
                <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {cargando ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400 font-bold">Cargando inventario...</td></tr>
              ) : productosFiltrados.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400 font-bold">No se encontraron productos.</td></tr>
              ) : (
                productosFiltrados.map((producto) => {
                  const stockBajo = producto.stockActual <= producto.stockMinimoAlerta;
                  return (
                    <tr key={producto.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-3 whitespace-nowrap text-xs font-bold text-slate-400 uppercase">
                        {producto.sku || '---'}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="text-sm font-black text-slate-900">{producto.nombre}</div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase">{producto.categoria?.nombre || 'Sin Categoria'}</div>
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-right">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border ${
                          stockBajo ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'
                        }`}>
                          {producto.stockActual} {getAbreviaturaUnidad(producto.unidadMedida)}
                        </span>
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-500 font-mono text-right">
                        ${producto.costoActual?.toFixed(2)}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-xs text-slate-400 font-bold text-center bg-slate-50/50">
                        {producto.margenGanancia}%
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-base font-black text-slate-900 font-mono text-right">
                        ${producto.precioVentaActual?.toFixed(2)}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => abrirModalEdicion(producto)} className="p-1.5 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-colors" title="Editar">
                            <Edit2 size={16} strokeWidth={2.5} />
                          </button>
                          <button onClick={() => handleEliminar(producto.id, producto.nombre)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Eliminar">
                            <Trash2 size={16} strokeWidth={2.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* MODAL DE EDICIÓN / CREACIÓN */}
      <ProductoFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onGuardado={cargarProductos} 
        productoAEditar={productoEditando} 
      />
    </div>
  );
};

export default Inventario;