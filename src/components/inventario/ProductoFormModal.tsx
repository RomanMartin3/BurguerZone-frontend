import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { X, Save, Lock } from 'lucide-react';
import { toast } from 'sonner';

interface ProductoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGuardado: () => void;
  productoAEditar?: any | null; 
}

export const ProductoFormModal = ({ isOpen, onClose, onGuardado, productoAEditar }: ProductoFormModalProps) => {
  
  const [cargando, setCargando] = useState(false);
  

  const [categorias, setCategorias] = useState<any[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '', 
    sku: '',
    codigoBarra: '', // FIX: Separamos el código de barras del SKU
    costoActual: '',
    margenGanancia: '50',
    precioVentaActual: '',
    stockActual: '',
    stockMinimoAlerta: '5',
    tasaIva: '0.0', 
    categoriaId: '',
    proveedorId: '',
    unidadMedida: 'UNIDAD' 
  });

  useEffect(() => {
    if (isOpen) {
      apiFetch<any[]>(`/categorias`).then(setCategorias).catch(() => {
        toast.error("Error al cargar categorías"); // <-- Agregado
      });
      apiFetch<any[]>(`/proveedores`).then(setProveedores).catch(() => {
        toast.error("Error al cargar proveedores"); // <-- Agregado
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (productoAEditar) {
      // Nota: Si tu backend devuelve el código de barras en un array (porque un producto puede tener varios), 
      // acá tomamos el primero. Si lo devuelve como string directo, se mapea igual.
      const codigoPrincipal = productoAEditar.codigosBarra && productoAEditar.codigosBarra.length > 0 
        ? productoAEditar.codigosBarra[0].codigoBarra 
        : (productoAEditar.codigoBarra || '');

      setFormData({
        nombre: productoAEditar.nombre || '',
        descripcion: productoAEditar.descripcion || '',
        sku: productoAEditar.sku || '',
        codigoBarra: codigoPrincipal,
        costoActual: productoAEditar.costoActual?.toString() || '',
        margenGanancia: productoAEditar.margenGanancia?.toString() || '',
        precioVentaActual: productoAEditar.precioVentaActual?.toString() || '',
        stockActual: productoAEditar.stockActual?.toString() || '',
        stockMinimoAlerta: productoAEditar.stockMinimoAlerta?.toString() || '5',
        tasaIva: productoAEditar.tasaIva?.toString() || '0.0',
        categoriaId: productoAEditar.categoria?.id?.toString() || '',
        proveedorId: productoAEditar.proveedor?.id?.toString() || '',
        unidadMedida: productoAEditar.unidadMedida || 'UNIDAD' 
      });
    } else {
      setFormData({
        nombre: '', descripcion: '', sku: '', codigoBarra: '', costoActual: '', margenGanancia: '50', 
        precioVentaActual: '', stockActual: '', stockMinimoAlerta: '5', tasaIva: '0.0',
        categoriaId: '', proveedorId: '', unidadMedida: 'UNIDAD'
      });
    }
    
  }, [productoAEditar, isOpen]);

  useEffect(() => {
    const costo = parseFloat(formData.costoActual);
    const margen = parseFloat(formData.margenGanancia);
    if (!isNaN(costo) && !isNaN(margen)) {
      const precioCalculado = costo * (1 + (margen / 100));
      setFormData(prev => ({ ...prev, precioVentaActual: precioCalculado.toFixed(2) }));
    }
  }, [formData.costoActual, formData.margenGanancia]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    

    const payload = {
      id: productoAEditar?.id || null, // Si hay ID, Spring Boot hará un UPDATE automáticamente
      nombre: formData.nombre,
      descripcion: formData.descripcion, 
      sku: formData.sku,
      codigoBarra: formData.codigoBarra,
      costoActual: Number(formData.costoActual),
      margenGanancia: Number(formData.margenGanancia),
      precioVentaActual: Number(formData.precioVentaActual),
      stockActual: Number(formData.stockActual),
      stockMinimoAlerta: Number(formData.stockMinimoAlerta),
      tasaIva: Number(formData.tasaIva), 
      categoriaId: formData.categoriaId ? Number(formData.categoriaId) : null,
      proveedorId: formData.proveedorId ? Number(formData.proveedorId) : null,
      unidadMedida: formData.unidadMedida
    };

    try {
      // Usamos EXACTAMENTE tu ruta original que hace el Upsert
      await apiFetch('/productos', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      
      // Lanzamos el toast correcto dependiendo de si estábamos editando o creando
      if (productoAEditar) {
        toast.success('Producto actualizado correctamente');
      } else {
        toast.success('Nuevo producto registrado en el inventario');
      }
      
      onGuardado();
      onClose();
    } catch (err: any) {
      const msjError = err.message || "Error al guardar el producto";
      
      toast.error(msjError);
    } finally {
      setCargando(false);
    }
  };

  // --- Helpers UI ---
  const getAbreviatura = () => {
    if (formData.unidadMedida === 'KG') return '(kg)';
    if (formData.unidadMedida === 'LITRO') return '(L)';
    return '(u.)';
  };

  const getPlaceholderStock = () => {
    if (formData.unidadMedida === 'KG') return 'Ej: 2.5';
    if (formData.unidadMedida === 'LITRO') return 'Ej: 1.5';
    return 'Ej: 10';
  };
  

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">
            {productoAEditar ? 'Editar Producto' : 'Nuevo Producto'}
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          
        

          <form id="producto-form" onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Input
                label="Nombre del Producto *"
                required
                value={formData.nombre}
                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                placeholder="Ej: Harina Blancaflor"
                autoFocus
              />
              <Input
                className="mt-2 text-sm bg-slate-50 placeholder:text-slate-400"
                value={formData.descripcion}
                onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                placeholder="Presentación (Ej: Paquete de 1.5kg, Pack x6...)"
              />
            </div>
            
            {/* FIX: Fila de Identificadores y Stock reacomodada */}
            <div className="grid grid-cols-12 gap-4">
              
              <div className="col-span-3">
                <Input
                  label="SKU (Interno)"
                  value={formData.sku}
                  onChange={(e) => setFormData({...formData, sku: e.target.value})}
                  placeholder="HAR-01"
                  className="font-mono text-sm"
                />
              </div>

              <div className="col-span-4">
                <Input
                  label="Cód. de Barras"
                  value={formData.codigoBarra}
                  onChange={(e) => setFormData({...formData, codigoBarra: e.target.value})}
                  placeholder="Escanee aquí..."
                  className="font-mono text-sm border-orange-200 focus:border-orange-500"
                />
              </div>
              
              <div className="col-span-3 flex flex-col gap-1 w-full">
                <label className="text-slate-600 font-bold text-[10px] tracking-wide uppercase">Se vende por *</label>
                <select 
                  className="bg-white border border-slate-300 text-slate-900 p-2 rounded-md focus:ring-2 focus:ring-orange-500 shadow-sm text-sm h-[42px] font-bold"
                  value={formData.unidadMedida}
                  onChange={(e) => setFormData({...formData, unidadMedida: e.target.value})}
                  required
                >
                  <option value="UNIDAD">Unidad</option>
                  <option value="KG">Granel (kg)</option>
                  <option value="LITRO">Suelto (L)</option>
                </select>
              </div>

              <div className="col-span-2 relative group">
                <Input
                  label={`Stock ${productoAEditar ? '' : '*'}`}
                  type={productoAEditar ? "text" : "number"}
                  required={!productoAEditar}
                  step="0.01"
                  disabled={!!productoAEditar}
                  value={formData.stockActual}
                  onChange={(e) => setFormData({...formData, stockActual: e.target.value})}
                  placeholder={getPlaceholderStock()}
                  className={`text-center font-bold ${productoAEditar ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200' : 'bg-slate-50 focus:bg-white'}`}
                />
                
                {productoAEditar && (
                  <>
                    <Lock size={12} className="absolute right-2 top-[34px] text-slate-400" />
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 p-2 bg-slate-800 text-white text-[10px] font-bold rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-center">
                      Para modificar el stock existente, usá la pestaña de Movimientos de Stock.
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="col-span-4">
                <Input
                  label="Costo ($) *"
                  type="number" step="0.01" required
                  value={formData.costoActual}
                  onChange={(e) => setFormData({...formData, costoActual: e.target.value})}
                />
              </div>
              <div className="col-span-4">
                <Input
                  label="Margen (%) *"
                  type="number" step="0.01" required
                  value={formData.margenGanancia}
                  onChange={(e) => setFormData({...formData, margenGanancia: e.target.value})}
                />
              </div>
              <div className="col-span-4">
                <Input
                  label="Aviso Stock Bajo"
                  type="number" step="0.01" required
                  value={formData.stockMinimoAlerta}
                  onChange={(e) => setFormData({...formData, stockMinimoAlerta: e.target.value})}
                  placeholder="Ej: 5"
                />
              </div>

              <div className="col-span-12 mt-2 pt-4 border-t border-slate-200">
                <Input
                  label="Precio Final en Góndola ($) *"
                  type="number" step="0.01" required
                  value={formData.precioVentaActual}
                  onChange={(e) => setFormData({...formData, precioVentaActual: e.target.value})}
                  className="font-black text-orange-700 bg-white border-orange-300 focus:ring-orange-500 text-2xl h-14"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1 w-full">
                <label className="text-slate-600 font-bold text-xs tracking-wide uppercase">Categoría</label>
                <select 
                  className="bg-white border border-slate-300 text-slate-900 p-2 rounded-md focus:ring-2 focus:ring-orange-500 shadow-sm"
                  value={formData.categoriaId}
                  onChange={(e) => setFormData({...formData, categoriaId: e.target.value})}
                >
                  <option value="">-- Sin categoría --</option>
                  {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1 w-full">
                <label className="text-slate-600 font-bold text-xs tracking-wide uppercase">Proveedor</label>
                <select 
                  className="bg-white border border-slate-300 text-slate-900 p-2 rounded-md focus:ring-2 focus:ring-orange-500 shadow-sm"
                  value={formData.proveedorId}
                  onChange={(e) => setFormData({...formData, proveedorId: e.target.value})}
                >
                  <option value="">-- Sin proveedor --</option>
                  {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </div>
            </div>
          </form>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button 
            type="submit" form="producto-form" 
            disabled={cargando} 
            className="flex-1 bg-slate-900 text-white hover:bg-slate-800 shadow-md"
          >
            {cargando ? 'Guardando...' : <><Save size={18} /> Guardar Producto</>}
          </Button>
        </div>

      </div>
    </div>
  );
};