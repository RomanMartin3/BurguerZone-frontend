import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Tag, Search, Calendar, Trash2, Gift, X } from 'lucide-react';

export const Promociones = () => {
  const NEGOCIO_ID = 1;

  const [promociones, setPromociones] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultados, setResultados] = useState<any[]>([]);
  const [productosSeleccionados, setProductosSeleccionados] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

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
    } catch (error) {
      console.error("Error al cargar promos:", error);
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    cargarPromociones();
  }, []);

  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) { setResultados([]); return; }
    
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(async () => {
      setBuscando(true);
      try {
        const prods = await apiFetch<any[]>(`/productos/search?query=${query}&negocioId=${NEGOCIO_ID}`);
        setResultados(prods);
      } catch (error) { 
        console.error(error); 
      } finally { 
        setBuscando(false); 
      }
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

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productosSeleccionados.length === 0 || !nombre || !valorDescuento) {
        alert("Completá todos los campos y agregá al menos un producto.");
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
      
      setProductosSeleccionados([]);
      setNombre('');
      setValorDescuento('');
      cargarPromociones();
      alert("Promoción activada correctamente.");
    } catch (error: any) {
      alert(error.message || "Error al guardar la promoción");
    } finally {
      setGuardando(false);
    }
  };

  const handleDesactivar = async (id: number) => {
    if(!window.confirm("¿Dar de baja esta promoción?")) return;
    try {
      await apiFetch(`/promociones/${id}`, { method: 'DELETE' });
      cargarPromociones();
    } catch (error) { 
      alert("Error al desactivar"); 
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Tag size={28} className="text-orange-600" />
          Marketing y Promociones
        </h1>
        <p className="text-sm font-medium text-slate-500 mt-1">
          Diseñá ofertas y combos automáticos para el Punto de Venta.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 overflow-hidden">
        
        <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-widest">Campañas Activas</h3>
          </div>
          <div className="overflow-y-auto flex-1 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
            {cargandoLista ? (
              <p className="text-slate-400 font-bold p-4">Cargando campañas...</p>
            ) : promociones.length === 0 ? (
              <div className="col-span-2 text-center p-8 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                <Gift size={40} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 font-bold">No tenés ofertas activas.</p>
                <p className="text-xs text-slate-400">Creá una nueva desde el panel lateral.</p>
              </div>
            ) : promociones.map((promo) => (
              <div key={promo.id} className="bg-white border border-green-500 rounded-xl p-4 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 bg-green-100 text-green-700 text-[10px] font-black px-2 py-1 rounded-bl-lg">ACTIVA</div>
                <h4 className="font-black text-slate-900 text-lg mb-1 pr-12">{promo.nombre}</h4>
                
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-4 bg-slate-50 p-2 rounded-md">
                  <Calendar size={14} className="text-slate-400" />
                  <span>Vence: {new Date(promo.fechaFin).toLocaleDateString('es-AR')}</span>
                </div>
                
                {promo.reglas && promo.reglas.length > 0 && (
                   <div className="mb-4">
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Aplica a:</p>
                     <div className="flex flex-wrap gap-1">
                       {promo.reglas.map((r: any) => (
                          <span key={r.id} className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-200">
                            {r.producto?.nombre}
                          </span>
                       ))}
                     </div>
                   </div>
                )}

                <button 
                  onClick={() => handleDesactivar(promo.id)}
                  className="w-full py-2 bg-slate-50 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded text-xs font-black transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 size={14} /> Dar de Baja
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="w-full lg:w-[400px] bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden">
          <div className="p-4 bg-slate-900 text-white">
            <h3 className="font-black text-lg tracking-tight">Nueva Campaña / Combo</h3>
          </div>

          <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
            <form onSubmit={handleRegistrar} className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
              
              <div className="space-y-2 relative">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest">1. Agregar Productos</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={18} className={buscando ? "text-orange-500 animate-spin" : "text-slate-400"} />
                  </div>
                  <input
                    type="text" value={busquedaProd} onChange={(e) => setBusquedaProd(e.target.value)}
                    placeholder="Buscar producto para la promo..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none font-bold"
                  />
                </div>
                
                {resultados.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-48 overflow-y-auto z-50">
                    {resultados.map(prod => (
                      <div key={prod.id} onClick={() => agregarProducto(prod)} className="p-3 border-b border-slate-100 hover:bg-orange-50 cursor-pointer">
                        <div className="font-bold text-slate-900">{prod.nombre}</div>
                        <div className="text-xs text-slate-500 font-mono mt-1">${prod.precioVentaActual?.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {productosSeleccionados.length > 0 && (
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                  <div className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-2">Productos en la promo:</div>
                  <div className="flex flex-col gap-1.5">
                    {productosSeleccionados.map(prod => (
                      <div key={prod.id} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-2 rounded">
                        <span className="text-xs font-bold text-slate-700 leading-tight">{prod.nombre}</span>
                        <button type="button" onClick={() => removerProducto(prod.id)} className="text-slate-400 hover:text-red-500 p-1">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Input
                label="Nombre de la Promo *"
                value={nombre} onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Promo Fernet + Coca" required
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1 w-full">
                  <label className="text-slate-600 font-bold text-[10px] uppercase">Tipo de Regla *</label>
                  <select 
                    className="bg-white border border-slate-300 p-2 rounded-md focus:ring-2 focus:ring-orange-500 font-bold text-[11px]"
                    value={tipoDescuento} onChange={(e) => setTipoDescuento(e.target.value)}
                  >
                    <option value="PORCENTAJE">Porcentaje (%)</option>
                    <option value="MONTO_FIJO">Monto Fijo x Ítem ($)</option>
                    {/* AQUI ESTÁ LA MAGIA PARA COMBOS QUE FALTABA */}
                    <option value="PRECIO_FIJO_COMBO">Precio Fijo x Combo ($)</option> 
                  </select>
                </div>

                <Input
                  label="Valor a descontar *"
                  type="number" step="0.01" required
                  value={valorDescuento} onChange={(e) => setValorDescuento(e.target.value)}
                  placeholder={tipoDescuento === 'PRECIO_FIJO_COMBO' ? "Precio Final Ej: 8000" : "Ej: 15"}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-white rounded-lg border border-slate-200">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Inicia</label>
                  <input type="datetime-local" className="text-xs border border-slate-300 rounded p-1" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Termina</label>
                  <input type="datetime-local" className="text-xs border border-slate-300 rounded p-1" value={fechaFin} onChange={e => setFechaFin(e.target.value)} required />
                </div>
              </div>

              <Button type="submit" disabled={guardando || productosSeleccionados.length === 0} className="w-full h-12 text-lg shadow-lg bg-orange-600 hover:bg-orange-700 border-none text-white">
                {guardando ? 'Guardando...' : 'Activar Promoción'}
              </Button>
            </form>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default Promociones;