import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Search, Plus, Edit2, Trash2 } from 'lucide-react';
import { ProductoFormModal } from './ProductoFormModal';
import { toast } from 'sonner';
import { ConfirmModal } from '../ui/ConfirmModal';
import { Paginacion } from '../ui/Paginacion'; // Importamos tu nuevo componente

export const TabProductos = () => {
  const [productos, setProductos] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  
  // NUEVOS ESTADOS PARA PAGINACIÓN
  const [paginaActual, setPaginaActual] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<any | null>(null);
  const [isBorrarModalOpen, setIsBorrarModalOpen] = useState(false);
  const [productoIdABorrar, setProductoIdABorrar] = useState<number | null>(null);

  // MODIFICADO: Recibe la página y extrae 'data.content'
  const cargarProductos = async (page = 0) => {
    setCargando(true);
    try {
      // Agregamos page y size a la URL
      const data = await apiFetch<any>(`/productos?page=${page}&size=10`);
      
      setProductos(data.content || []); // La lista real de productos viene en 'content'
      setPaginaActual(data.number || 0); // Guardamos en qué página estamos
      setTotalPaginas(data.totalPages || 0); // Guardamos el total de páginas
    } catch (error) {
      console.error("Error al cargar inventario", error);
    } finally {
      setCargando(false);
    }
  };

  // Se ejecuta al montar (arranca en la página 0)
  useEffect(() => { cargarProductos(0); }, []);

  const confirmarEliminacion = async () => {
    if (!productoIdABorrar) return;
    try {
      await apiFetch(`/productos/${productoIdABorrar}`, { method: 'DELETE' });
      toast.success("Producto eliminado del inventario");
      cargarProductos(paginaActual); // Recargamos manteniendo la página actual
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

  const productosFiltrados = productos.filter(p => 
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    (p.sku && p.sku.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full space-y-4 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center gap-3 w-full justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-orange-500 outline-none font-medium"
          />
        </div>
        <Button onClick={abrirModalNuevo} className="shadow-md bg-slate-900 hover:bg-slate-800 text-white">
          <Plus size={18} /> Nuevo Producto
        </Button>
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

        {/* NUEVO: COMPONENTE DE PAGINACIÓN */}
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