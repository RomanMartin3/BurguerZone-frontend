import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

// Importamos el nuevo Select personalizado
import { Select } from '../ui/Select'; 

import { Search, Plus, Edit2, Trash2, Filter, X } from 'lucide-react';
import { ProductoFormModal } from './ProductoFormModal';
import { toast } from 'sonner';
import { ConfirmModal } from '../ui/ConfirmModal';
import { Paginacion } from '../ui/Paginacion'; 

export const TabProductos = () => {
  const [productos, setProductos] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  
  const [paginaActual, setPaginaActual] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<any | null>(null);
  const [isBorrarModalOpen, setIsBorrarModalOpen] = useState(false);
  const [productoIdABorrar, setProductoIdABorrar] = useState<number | null>(null);

  const [filtroCategoria, setFiltroCategoria] = useState<string | number>('');
  const [filtroProveedor, setFiltroProveedor] = useState<string | number>('');
  
  const [categorias, setCategorias] = useState<any[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);

  const hayFiltrosActivos = filtroCategoria !== '' || filtroProveedor !== '';
  
  const limpiarFiltros = () => {
    setFiltroCategoria('');
    setFiltroProveedor('');
    setBusqueda(''); 
  };

  const cargarProductos = async (page = 0) => {
    setCargando(true);
    try {
      const data = await apiFetch<any>(`/productos?page=${page}&size=10`);
      setProductos(data.content || []); 
      setPaginaActual(data.number || 0); 
      setTotalPaginas(data.totalPages || 0); 
    } catch (error) {
      console.error("Error al cargar inventario", error);
    } finally {
      setCargando(false);
    }
  };

  const cargarOpcionesFiltros = async () => {
    try {
      const [resCategorias, resProveedores] = await Promise.all([
        apiFetch<any[]>('/categorias'),
        apiFetch<any[]>('/proveedores')
      ]);
      setCategorias(resCategorias);
      setProveedores(resProveedores);
    } catch (error) {
      console.error("Error cargando opciones para los filtros", error);
    }
  };

  useEffect(() => { 
    cargarProductos(0); 
    cargarOpcionesFiltros();
  }, []);

  const confirmarEliminacion = async () => {
    if (!productoIdABorrar) return;
    try {
      await apiFetch(`/productos/${productoIdABorrar}`, { method: 'DELETE' });
      toast.success("Producto eliminado del inventario");
      cargarProductos(paginaActual); 
    } catch (error: any) {
      toast.error(error.message || "Error al eliminar el producto");
    } finally {
      setIsBorrarModalOpen(false);
    }
  };

  const prepararEliminar = (id: number) => {
    setProductoIdABorrar(id);
    setIsBorrarModalOpen(true);
  };

  const getAbreviaturaUnidad = (unidad: string) => {
    switch(unidad) {
      case 'KG': return 'kg.';
      case 'LITRO': return 'Lit.';
      default: return 'Unid';
    }
  };

  const abrirModalNuevo = () => { setProductoEditando(null); setIsModalOpen(true); };
  const abrirModalEdicion = (producto: any) => { setProductoEditando(producto); setIsModalOpen(true); };

  const productosFiltrados = productos.filter(p => {
    const cumpleBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
                           (p.sku && p.sku.toLowerCase().includes(busqueda.toLowerCase()));
    const cumpleCategoria = filtroCategoria === '' || (p.categoria && p.categoria.id.toString() === filtroCategoria.toString());
    const cumpleProveedor = filtroProveedor === '' || (p.proveedor && p.proveedor.id.toString() === filtroProveedor.toString());
    return cumpleBusqueda && cumpleCategoria && cumpleProveedor;
  });

  // Preparamos los arrays para el componente Select
  const opcionesCategorias = [
    { value: '', label: 'Todas' },
    ...categorias.map(cat => ({ value: cat.id, label: cat.nombre }))
  ];

  const opcionesProveedores = [
    { value: '', label: 'Todos' },
    ...proveedores.map(prov => ({ value: prov.id, label: prov.nombre }))
  ];

  return (
    <div className="flex flex-col h-full space-y-4 animate-in fade-in duration-300">
      
      <div className="flex flex-col w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm gap-4">
        
        {/* PISO 1: Buscador y Botón Principal */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:max-w-md">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none font-medium transition-all text-sm"
            />
          </div>
          
          <Button onClick={abrirModalNuevo} className="w-full sm:w-auto shadow-md bg-slate-900 hover:bg-slate-800 text-white py-2">
            <Plus size={18} /> Nuevo Producto
          </Button>
        </div>

        {/* PISO 2: Chips de Filtros Modernos */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          
          <div className="flex items-center gap-1.5 text-slate-400 mr-1 hidden sm:flex">
            <Filter size={14} />
            <span className="text-[11px] font-black uppercase tracking-widest">Filtros:</span>
          </div>

          {/* CHIP: Categoría */}
          <div className="flex items-center">
            <Select 
              options={opcionesCategorias}
              value={filtroCategoria}
              onChange={(valor: any) => setFiltroCategoria(valor)}
              className="w-auto"
              prefix={<span className={`text-xs font-bold ${filtroCategoria !== '' ? 'text-orange-700' : 'text-slate-500'}`}>Categoría:</span>}
              triggerClassName={`flex items-center justify-between gap-2 border rounded-full px-3 py-1.5 transition-colors text-sm ${filtroCategoria !== '' ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700'}`}
            />
          </div>

          {/* CHIP: Proveedor */}
          <div className="flex items-center">
            <Select 
              options={opcionesProveedores}
              value={filtroProveedor}
              onChange={(valor: any) => setFiltroProveedor(valor)}
              className="w-auto"
              prefix={<span className={`text-xs font-bold ${filtroProveedor !== '' ? 'text-orange-700' : 'text-slate-500'}`}>Proveedor:</span>}
              triggerClassName={`flex items-center justify-between gap-2 border rounded-full px-3 py-1.5 transition-colors text-sm ${filtroProveedor !== '' ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700'}`}
            />
          </div>

          {/* BOTÓN: Limpiar Filtros */}
          {hayFiltrosActivos && (
            <button 
              onClick={limpiarFiltros}
              className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-full transition-colors ml-auto sm:ml-0"
            >
              <X size={14} /> Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
        <div className="overflow-x-auto flex-1">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">SKU</th>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Producto</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Stock</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Costo</th>
                <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest">Margen</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-orange-600 uppercase tracking-widest">Precio Final</th>
                <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {cargando ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400 font-bold">Cargando...</td></tr>
              ) : productosFiltrados.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400 font-bold">No se encontraron productos.</td></tr>
              ) : (
                productosFiltrados.map((producto) => (
                  <tr key={producto.id} className="hover:bg-slate-50 group">
                    <td className="px-6 py-3 text-xs font-bold text-slate-400 uppercase">{producto.sku || '---'}</td>
                    <td className="px-6 py-3">
                      <div className="text-sm font-black text-slate-900">{producto.nombre}</div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">{producto.categoria?.nombre || 'Sin Categoria'}</div>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-black border ${producto.stockActual <= producto.stockMinimoAlerta ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                        {producto.stockActual} {getAbreviaturaUnidad(producto.unidadMedida)}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-sm text-slate-500 font-mono text-right">${producto.costoActual?.toFixed(2)}</td>
                    <td className="px-6 py-3 text-xs text-slate-400 font-bold text-center bg-slate-50/50">{producto.margenGanancia}%</td>
                    <td className="px-6 py-3 text-base font-black text-slate-900 font-mono text-right">${producto.precioVentaActual?.toFixed(2)}</td>
                    <td className="px-6 py-3 text-center">
                      <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => abrirModalEdicion(producto)} className="p-1.5 text-slate-400 hover:text-orange-600 rounded"><Edit2 size={16} /></button>
                        <button onClick={() => prepararEliminar(producto.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Paginacion 
          paginaActual={paginaActual} 
          totalPaginas={totalPaginas} 
          onCambiarPagina={(nuevaPagina) => cargarProductos(nuevaPagina)} 
        />
      </Card>
      
      <ProductoFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onGuardado={() => cargarProductos(paginaActual)} productoAEditar={productoEditando} />
      
      <ConfirmModal
        isOpen={isBorrarModalOpen}
        onClose={() => setIsBorrarModalOpen(false)}
        onConfirm={confirmarEliminacion}
        titulo="¿Eliminar producto?"
        mensaje="Esta acción borrará el producto del catálogo permanentemente. ¿Estás seguro?"
        textoConfirmar="Sí, eliminar"
      />
    </div>
  );
};