import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Tag, Search, Calendar, Trash2, Gift, X, ToggleRight, ToggleLeft } from 'lucide-react';

export const Promociones = () => {
  const NEGOCIO_ID = 1;
  const [promociones, setPromociones] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  // Estados para la búsqueda de productos
  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultados, setResultados] = useState<any[]>([]);
  const [productosSeleccionados, setProductosSeleccionados] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  // Estados del formulario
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
      const data = await apiFetch<any[]>(`/promociones?negocioId=${NEGOCIO_ID}`);
      setPromociones(data);
    } catch (error) { console.error(error); } finally { setCargandoLista(false); }
  };

  useEffect(() => { cargarPromociones(); }, []);

  // Lógica de búsqueda de productos
  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) { setResultados([]); return; }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      setBuscando(true);
      try {
        const prods = await apiFetch<any[]>(`/productos/search?query=${query}&negocioId=${NEGOCIO_ID}`);
        setResultados(prods);
      } catch (error) { console.error(error); } finally { setBuscando(false); }
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [busquedaProd]);

  const agregarProducto = (prod: any) => {
    if (!productosSeleccionados.find(p => p.id === prod.id)) {
      setProductosSeleccionados([...productosSeleccionados, prod]);
    }
    setBusquedaProd('');
    setResultados([]);
  };

  const removerProducto = (id: number) => {
    setProductosSeleccionados(productosSeleccionados.filter(p => p.id !== id));
  };

  const handleToggle = async (id: number) => {
    try {
      await apiFetch(`/promociones/${id}/toggle`, { method: 'PATCH' });
      cargarPromociones();
    } catch (error) { alert("Error al cambiar estado"); }
  };

  const handleBorrarReal = async (id: number) => {
    if(!window.confirm("¿Eliminar permanentemente? Se borrará de la base de datos.")) return;
    try {
      await apiFetch(`/promociones/${id}`, { method: 'DELETE' });
      cargarPromociones();
    } catch (error) { alert("Error al eliminar"); }
  };

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productosSeleccionados.length === 0 || !nombre || !valorDescuento) {
        alert("Completá todos los campos.");
        return;
    }
    setGuardando(true);
    try {
      await apiFetch('/promociones', {
        method: 'POST',
        body: JSON.stringify({
          negocioId: NEGOCIO_ID,
          nombre,
          productoIds: productosSeleccionados.map(p => p.id),
          tipoDescuento,
          valorDescuento: Number(valorDescuento),
          fechaInicio: fechaInicio + ':00',
          fechaFin: fechaFin + ':00'
        })
      });
      setProductosSeleccionados([]); setNombre(''); setValorDescuento('');
      cargarPromociones();
    } catch (error: any) { alert(error.message); } finally { setGuardando(false); }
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
            {promociones.map((promo) => (
              <div 
                key={promo.id} 
                className={`bg-white border-2 rounded-xl p-4 shadow-sm relative transition-all duration-300 ${
                  promo.activa ? 'border-green-500' : 'border-orange-400 bg-slate-50 opacity-90'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className={`font-black text-lg ${promo.activa ? 'text-slate-900' : 'text-slate-500 line-through'}`}>
                    {promo.nombre}
                  </h4>
                  <button onClick={() => handleBorrarReal(promo.id)} className="text-slate-300 hover:text-red-600 p-1">
                    <Trash2 size={18} />
                  </button>
                </div>

                <div className="flex gap-2 mb-3">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded border uppercase ${
                    promo.tipoDescuento === 'PORCENTAJE' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-purple-50 text-purple-700 border-purple-200'
                  }`}>
                    {promo.tipoDescuento.replace(/_/g, ' ')}: {promo.tipoDescuento === 'PORCENTAJE' ? `${promo.valorDescuento}%` : `$${promo.valorDescuento}`}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {promo.reglas?.map((r: any) => (
                    <span key={r.id} className="text-[9px] bg-white border px-1.5 py-0.5 rounded text-slate-500">{r.producto?.nombre}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                    <Calendar size={12} /> {new Date(promo.fechaFin).toLocaleDateString()}
                  </div>
                  <button 
                    onClick={() => handleToggle(promo.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-black text-[10px] transition-all ${
                      promo.activa ? 'bg-green-600 text-white shadow-lg' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {promo.activa ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                    {promo.activa ? 'ACTIVA' : 'INACTIVA'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* PANEL DERECHO: FORMULARIO RESTAURADO */}
        <Card className="w-full lg:w-[400px] bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden">
          <div className="p-4 bg-slate-900 text-white">
            <h3 className="font-black text-lg tracking-tight">Nueva Campaña / Combo</h3>
          </div>
          <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
            <form onSubmit={handleRegistrar} className="space-y-5">
              <div className="space-y-2 relative">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest">1. Seleccionar Productos</label>
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />
                  <input
                    type="text" value={busquedaProd} onChange={(e) => setBusquedaProd(e.target.value)}
                    placeholder="Escribí para buscar..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg outline-none font-bold"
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
                <div className="bg-white p-3 rounded-lg border border-slate-200 flex flex-wrap gap-2">
                  {productosSeleccionados.map(prod => (
                    <div key={prod.id} className="flex items-center gap-1 bg-orange-50 text-orange-700 px-2 py-1 rounded text-xs font-bold border border-orange-200">
                      {prod.nombre} <X size={14} className="cursor-pointer" onClick={() => removerProducto(prod.id)} />
                    </div>
                  ))}
                </div>
              )}

              <Input label="Nombre de la Promo *" value={nombre} onChange={(e) => setNombre(e.target.value)} required />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-slate-600 font-bold text-[10px] uppercase">Tipo Regla</label>
                  <select 
                    className="bg-white border border-slate-300 p-2.5 rounded-md font-bold text-sm"
                    value={tipoDescuento} onChange={(e) => setTipoDescuento(e.target.value)}
                  >
                    <option value="PORCENTAJE">Porcentaje %</option>
                    <option value="MONTO_FIJO">Monto Fijo $</option>
                    <option value="PRECIO_FIJO_COMBO">Precio Fijo Combo $</option>
                  </select>
                </div>
                <Input label="Valor *" type="number" value={valorDescuento} onChange={(e) => setValorDescuento(e.target.value)} required />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Inicio</label>
                  <input type="datetime-local" className="text-xs border p-2 rounded" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Fin</label>
                  <input type="datetime-local" className="text-xs border p-2 rounded" value={fechaFin} onChange={e => setFechaFin(e.target.value)} required />
                </div>
              </div>

              <Button type="submit" disabled={guardando || productosSeleccionados.length === 0} className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white font-black uppercase">
                {guardando ? 'Guardando...' : 'Crear Promoción'}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};