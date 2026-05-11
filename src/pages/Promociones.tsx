import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Tag, Search, Calendar, Trash2, X, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { motion, AnimatePresence } from 'framer-motion';
import { Select } from '../components/ui/Select';
import { DatePicker } from '../components/ui/DatePicker';
import { format } from 'date-fns';
import { TimePicker } from '../components/ui/TimePicker';

export const Promociones = () => {
  const [promociones, setPromociones] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  // Estados de Búsqueda
  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultados, setResultados] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const searchTimeoutRef = useRef<any>(null);
  
  const [productosSeleccionados, setProductosSeleccionados] = useState<{id: number, nombre: string, cantidad: number}[]>([]);
  
  // Estados de interfaz
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [isBorrarModalOpen, setIsBorrarModalOpen] = useState(false);
  const [idABorrar, setIdABorrar] = useState<number | null>(null);

  // Formulario
  const [nombre, setNombre] = useState('');
  const [tipoDescuento, setTipoDescuento] = useState('PORCENTAJE');
  const [valorDescuento, setValorDescuento] = useState('');
  
  const hoy = new Date();
  const unaSemana = new Date();
  unaSemana.setDate(hoy.getDate() + 7);
  
  const [fechaInicio, setFechaInicio] = useState(hoy.toISOString().slice(0, 16));
  const [fechaFin, setFechaFin] = useState(unaSemana.toISOString().slice(0, 16));
  const [guardando, setGuardando] = useState(false);

  const cargarPromociones = async () => {
    setCargandoLista(true);
    try {
      const data = await apiFetch<any[]>(`/promociones`);
      setPromociones(data);
    } catch (error) { console.error(error); } finally { setCargandoLista(false); }
  };

  useEffect(() => { cargarPromociones(); }, []);

  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) { setResultados([]); return; }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      setBuscando(true);
      try {
        const prods = await apiFetch<any[]>(`/productos/search?query=${query}`);
        setResultados(prods);
      } catch (error) { console.error(error); } finally { setBuscando(false); }
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [busquedaProd]);

  const agregarProducto = (prod: any) => {
    if (!productosSeleccionados.find(p => p.id === prod.id)) {
      setProductosSeleccionados([...productosSeleccionados, { id: prod.id, nombre: prod.nombre, cantidad: 1 }]);
    }
    setBusquedaProd('');
    setResultados([]);
  };

  const removerProducto = (id: number) => {
    setProductosSeleccionados(productosSeleccionados.filter(p => p.id !== id));
  };

  const modificarCantidad = (id: number, cantidadStr: string) => {
    const cant = Math.max(1, Number(cantidadStr));
    setProductosSeleccionados(prev => prev.map(p => p.id === id ? { ...p, cantidad: cant } : p));
  };

  const prepararEdicion = (promo: any) => {
    setEditandoId(promo.id);
    setNombre(promo.nombre);
    setTipoDescuento(promo.tipoDescuento);
    setValorDescuento(promo.valorDescuento.toString());
    setFechaInicio(promo.fechaInicio.slice(0, 16));
    setFechaFin(promo.fechaFin.slice(0, 16));
    
    if (promo.reglas) {
      setProductosSeleccionados(promo.reglas.map((r: any) => ({
        id: r.producto.id,
        nombre: r.producto.nombre,
        cantidad: r.cantidadNecesaria || 1
      })));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setNombre('');
    setValorDescuento('');
    setProductosSeleccionados([]);
    setFechaInicio(new Date().toISOString().slice(0, 16));
    setFechaFin(new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0, 16));
  };

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productosSeleccionados.length === 0 || !nombre || !valorDescuento) {
        toast.error("Completá todos los campos y agregá al menos un producto.");
        return;
    }
    setGuardando(true);

    const payload = {
      nombre,
      tipoDescuento,
      valorDescuento: Number(valorDescuento),
      fechaInicio: fechaInicio + ':00',
      fechaFin: fechaFin + ':00',
      reglas: productosSeleccionados.map(p => ({ productoId: p.id, cantidad: p.cantidad }))
    };

    try {
      if (editandoId) {
        await apiFetch(`/promociones/${editandoId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success("Promoción actualizada");
      } else {
        await apiFetch('/promociones', { method: 'POST', body: JSON.stringify(payload) });
        toast.success("Promoción creada correctamente");
      }
      cancelarEdicion();
      cargarPromociones();
    } catch (error: any) { toast.error(error.message); } finally { setGuardando(false); }
  };

  const handleToggle = async (id: number) => {
    setPromociones(prev => 
      prev.map(p => p.id === id ? { ...p, activa: !p.activa } : p)
    );

    try {
      await apiFetch(`/promociones/${id}/toggle`, { method: 'PATCH' });
    } catch (error) {
      toast.error("Error al cambiar estado");
      setPromociones(prev => 
        prev.map(p => p.id === id ? { ...p, activa: !p.activa } : p)
      );
    }
  };

  const confirmarEliminacion = async () => {
    if (!idABorrar) return;
    try {
      await apiFetch(`/promociones/${idABorrar}`, { method: 'DELETE' });
      toast.success("Campaña eliminada definitivamente");
      cargarPromociones();
    } catch (error) {
      toast.error("Error al eliminar la promoción");
    } finally {
      setIsBorrarModalOpen(false);
    }
  };
  const opcionesTipoDescuento = [
    { value: 'PORCENTAJE', label: 'Porcentaje (%)' },
    { value: 'MONTO_FIJO', label: 'Descuento x Ítem ($)' },
    { value: 'PRECIO_FIJO_COMBO', label: 'Precio Fijo Combo ($)' }
  ];

    const handleCambioFecha = (nuevaFecha: Date, setter: (v: string) => void, valorActual: string) => {
  const fechaStr = format(nuevaFecha, 'yyyy-MM-dd');
  // Si ya había una hora, la mantenemos. Si no, ponemos 00:00
  const horaStr = valorActual.includes('T') ? valorActual.split('T')[1] : '00:00';
  setter(`${fechaStr}T${horaStr}`);
};

const handleCambioHora = (nuevaHora: string, setter: (v: string) => void, valorActual: string) => {
  // Si ya había una fecha, la mantenemos. Si no, usamos hoy
  const fechaStr = valorActual.includes('T') ? valorActual.split('T')[0] : format(new Date(), 'yyyy-MM-dd');
  setter(`${fechaStr}T${nuevaHora}`);
};

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Tag size={28} className="text-orange-600" /> Gestión de Promociones
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 overflow-hidden">
        
        {/* PANEL IZQUIERDO: LISTADO */}
        <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200">
          <div className="p-4 border-b bg-slate-50 font-bold text-slate-700 uppercase tracking-widest text-xs">
            Historial de Campañas
          </div>
          <div className="overflow-y-auto flex-1 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
            <AnimatePresence mode="popLayout">
              {cargandoLista ? (
                 <div key="loading" className="col-span-2 text-center text-slate-400 font-bold py-10 animate-pulse">
                   Cargando promociones...
                 </div>
              ) : promociones.map((promo) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  key={promo.id} 
                  className={`bg-white border-2 rounded-xl p-4 shadow-sm relative transition-all duration-500 ${
                    promo.activa ? 'border-green-500' : 'border-orange-300 bg-orange-50/20 opacity-90'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className={`font-black text-lg transition-colors duration-500 ${promo.activa ? 'text-slate-900' : 'text-slate-500'}`}>
                      {promo.nombre}
                    </h4>
                    <div className="flex items-center gap-1">
                      <button onClick={() => prepararEdicion(promo)} className="text-slate-400 hover:text-blue-600 p-1">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => { setIdABorrar(promo.id); setIsBorrarModalOpen(true); }} className="text-slate-400 hover:text-red-600 p-1">
                         <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2 mb-3">
                    <span className="text-[10px] font-black px-2 py-0.5 rounded border uppercase bg-white text-slate-600 border-slate-300 shadow-sm">
                       {promo.tipoDescuento === 'PORCENTAJE' ? `${promo.valorDescuento}% OFF` : promo.tipoDescuento === 'PRECIO_FIJO_COMBO' ? `COMBO x $${promo.valorDescuento}` : `$${promo.valorDescuento} DTO`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    {promo.reglas?.map((r: any) => (
                      <span key={r.id} className="text-[9px] font-bold bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                        {r.cantidadNecesaria > 1 ? <span className="text-orange-600">{r.cantidadNecesaria}x</span> : ''} {r.producto?.nombre}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                      <Calendar size={12} /> {new Date(promo.fechaFin).toLocaleDateString()}
                    </div>
                    
                    {/* MEJORA: Switch limpio y texto indicador por fuera */}
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-black uppercase tracking-widest transition-colors duration-300 ${promo.activa ? 'text-green-600' : 'text-orange-600'}`}>
                        {promo.activa ? 'Activa' : 'Inactiva'}
                      </span>
                      
                      <div 
                        onClick={() => handleToggle(promo.id)}
                        className={`w-12 h-6 flex items-center px-1 rounded-full cursor-pointer transition-colors duration-300 shadow-inner ${
                          promo.activa ? 'bg-green-500' : 'bg-orange-500'
                        }`}
                      >
                        <motion.div 
                          layout
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                          className="bg-white w-4 h-4 rounded-full shadow-md"
                          animate={{ x: promo.activa ? 24 : 0 }}
                        />
                      </div>
                    </div>

                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>

        {/* PANEL DERECHO: FORMULARIO */}
        <Card className="w-full lg:w-[400px] bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden transition-all">
          <div className={`p-4 text-white transition-colors duration-500 ${editandoId ? 'bg-blue-600' : 'bg-slate-900'}`}>
            <h3 className="font-black text-lg tracking-tight">
              {editandoId ? 'Editando Promoción' : 'Nueva Campaña / Combo'}
            </h3>
          </div>
          <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
            <form onSubmit={handleRegistrar} className="space-y-5">
              
              <div className="space-y-2 relative">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest">1. Productos y Cantidad</label>
                <div className="relative">
                  <Search size={18} className={`absolute left-3 top-3.5 transition-colors ${buscando ? 'text-orange-500' : 'text-slate-400'}`} />
                  <input
                    type="text" value={busquedaProd} onChange={(e) => setBusquedaProd(e.target.value)}
                    placeholder="Buscar producto..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg outline-none font-bold text-sm focus:ring-2 focus:ring-orange-500 transition-shadow shadow-sm"
                  />
                </div>
                {resultados.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-xl max-h-48 overflow-y-auto z-50">
                    {resultados.map(prod => (
                      <div key={prod.id} onClick={() => agregarProducto(prod)} className="p-3 border-b hover:bg-orange-50 cursor-pointer font-bold text-sm">
                        {prod.nombre}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {productosSeleccionados.length > 0 && (
                <div className="space-y-2">
                  {productosSeleccionados.map(prod => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={prod.id} 
                      className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-slate-200 shadow-sm"
                    >
                      <span className="flex-1 text-xs font-bold text-slate-700 leading-tight pr-2">{prod.nombre}</span>
                      
                      <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded border border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cant</span>
                        <input 
                          type="number" 
                          min="1"
                          value={prod.cantidad}
                          onChange={(e) => modificarCantidad(prod.id, e.target.value)}
                          className="w-10 text-center font-black text-sm bg-transparent border-b border-slate-300 outline-none focus:border-orange-500 text-orange-600"
                        />
                      </div>
                      
                      <button type="button" onClick={() => removerProducto(prod.id)} className="text-slate-300 hover:text-red-500 p-1">
                        <X size={16} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}

              <Input label="Nombre de la Promo *" value={nombre} onChange={(e) => setNombre(e.target.value)} required />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-slate-600 font-bold text-[10px] uppercase">Tipo Regla</label>
                  <Select 
                    options={opcionesTipoDescuento}
                    value={tipoDescuento}
                    onChange={(valor) => setTipoDescuento(valor)}
                    // Usamos triggerClassName para que se vea igual de alto que el Input de al lado
                    triggerClassName="flex items-center justify-between w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md font-bold text-[11px] text-slate-700 cursor-pointer hover:bg-orange-50 hover:border-orange-300 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 transition-all"
                  />
                </div>
                <Input label="Valor a descontar *" type="number" step="0.01" value={valorDescuento} onChange={(e) => setValorDescuento(e.target.value)} required />
              </div>                

              <div className="flex flex-col gap-4 mt-2">
  
  {/* FECHA Y HORA DE INICIO */}
  <div className="flex flex-col gap-1.5">
    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Inicio de Campaña</label>
    <div className="flex gap-2">
      <DatePicker 
        value={new Date(fechaInicio)} 
        onChange={(d) => handleCambioFecha(d, setFechaInicio, fechaInicio)}
        className="flex-1 h-[40px] border-slate-300 shadow-sm"
      />
      {/* Nuestro nuevo componente de hora */}
      <TimePicker 
        value={fechaInicio.split('T')[1]?.slice(0, 5) || '00:00'}
        onChange={(nuevaHora) => handleCambioHora(nuevaHora, setFechaInicio, fechaInicio)}
      />
    </div>
  </div>

  {/* FECHA Y HORA DE FIN */}
  <div className="flex flex-col gap-1.5">
    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Fin de Campaña</label>
    <div className="flex gap-2">
      <DatePicker 
        value={new Date(fechaFin)} 
        onChange={(d) => handleCambioFecha(d, setFechaFin, fechaFin)}
        className="flex-1 h-[40px] border-slate-300 shadow-sm"
      />
      <TimePicker 
        value={fechaFin.split('T')[1]?.slice(0, 5) || '00:00'}
        onChange={(nuevaHora) => handleCambioHora(nuevaHora, setFechaFin, fechaFin)}
      />
    </div>
  </div>
</div>

              <div className="flex gap-2 pt-2">
                <Button 
                  type="submit" 
                  disabled={guardando || productosSeleccionados.length === 0} 
                  className={`flex-1 text-white font-black h-12 uppercase transition-all ${editandoId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-orange-600 hover:bg-orange-700'}`}
                >
                  {guardando ? 'Guardando...' : (editandoId ? 'Guardar Cambios' : 'Crear Promoción')}
                </Button>
                
                {editandoId && (
                  <Button type="button" onClick={cancelarEdicion} variant="secondary" className="px-4">
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          </div>
        </Card>
      </div>

      <ConfirmModal
        isOpen={isBorrarModalOpen}
        onClose={() => setIsBorrarModalOpen(false)}
        onConfirm={confirmarEliminacion}
        titulo="¿Eliminar promoción?"
        mensaje="Esta acción borrará la campaña de forma permanente."
        textoConfirmar="Eliminar ahora"
      />
    </div>
  );
};