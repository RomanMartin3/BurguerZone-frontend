import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ClipboardList, Search, ArrowDownCircle, ArrowUpCircle, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

export const MovimientosStock = () => {
  const NEGOCIO_ID = 1;
  const USUARIO_ID = 1; 

  // Estados de la lista
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);

  // Estados del Buscador
  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState<any[]>([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState<any | null>(null);
  const [buscando, setBuscando] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  // Estados del Formulario (Alineados a tu Enum Java)
  const [esIngreso, setEsIngreso] = useState(true); // Controla la matemática (+/-)
  const [tipoMovimiento, setTipoMovimiento] = useState('COMPRA'); // Controla el Enum
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito', texto: string } | null>(null);

  // Cambiar las opciones del Enum según el botón presionado
  useEffect(() => {
    if (esIngreso) setTipoMovimiento('COMPRA');
    else setTipoMovimiento('AJUSTE');
  }, [esIngreso]);

  const cargarMovimientos = async () => {
    setCargandoLista(true);
    try {
      const data = await apiFetch<any[]>(`/movimientos-stock?negocioId=${NEGOCIO_ID}`);
      setMovimientos(data);
    } catch (error) { console.error("Error al cargar", error); } 
    finally { setCargandoLista(false); }
  };

  useEffect(() => { cargarMovimientos(); }, []);

  // Buscador Inteligente
  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) { setResultadosBusqueda([]); return; }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(async () => {
      setBuscando(true);
      try {
        const productos = await apiFetch<any[]>(`/productos/search?query=${query}&negocioId=${NEGOCIO_ID}`);
        setResultadosBusqueda(productos);
      } catch (error) { console.error(error); } finally { setBuscando(false); }
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [busquedaProd]);

  const seleccionarProducto = (prod: any) => {
    setProductoSeleccionado(prod);
    setBusquedaProd('');
    setResultadosBusqueda([]);
    setCantidad('');
    setMotivo('');
    setMensaje(null);
  };

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoSeleccionado || !cantidad || isNaN(Number(cantidad))) return;

    setGuardando(true);
    setMensaje(null);

    // Payload adaptado al nuevo DTO
    const payload = {
      negocioId: NEGOCIO_ID,
      usuarioId: USUARIO_ID,
      productoId: productoSeleccionado.id,
      tipoMovimiento: tipoMovimiento, // Envia COMPRA, AJUSTE o DEVOLUCION
      esIngreso: esIngreso,           // Envia true o false
      cantidad: Number(cantidad),
      motivo
    };

    try {
      await apiFetch('/movimientos-stock', { method: 'POST', body: JSON.stringify(payload) });
      setMensaje({ tipo: 'exito', texto: 'Movimiento registrado correctamente.' });
      setProductoSeleccionado(null);
      setCantidad('');
      setMotivo('');
      cargarMovimientos(); 
    } catch (error: any) {
      setMensaje({ tipo: 'error', texto: error.message || 'Error al registrar.' });
    } finally { setGuardando(false); }
  };

  // Helper visual para pintar las pastillas del Enum
  const getColorEnum = (tipo: string) => {
    switch(tipo) {
      case 'COMPRA': return 'bg-green-100 text-green-700 border-green-200';
      case 'VENTA': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'ANULACION': return 'bg-slate-200 text-slate-700 border-slate-300';
      case 'DEVOLUCION': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'AJUSTE': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatearFecha = (fechaString: string) => new Date(fechaString).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <ClipboardList size={28} className="text-orange-600" />
          Control de Movimientos
        </h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Registrá ingresos por compras a proveedores o ajustá mermas y roturas.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 overflow-hidden">
        
        {/* PANEL IZQUIERDO: AUDITORÍA */}
        <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-widest">Auditoría Reciente</h3>
          </div>
          <div className="overflow-y-auto flex-1">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Fecha/Hora</th>
                  <th className="px-6 py-3 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Producto</th>
                  <th className="px-6 py-3 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoría</th>
                  <th className="px-6 py-3 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Cant.</th>
                  <th className="px-6 py-3 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Stock Final</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-50">
                {cargandoLista ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-400">Cargando...</td></tr>
                ) : movimientos.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 text-xs text-slate-500 whitespace-nowrap">{formatearFecha(mov.fecha)}</td>
                    <td className="px-6 py-3">
                      <div className="text-sm font-bold text-slate-900">{mov.producto?.nombre || 'Producto Eliminado'}</div>
                      <div className="text-[10px] text-slate-400 uppercase">{mov.motivo}</div>
                    </td>
                    <td className="px-6 py-3 text-center whitespace-nowrap">
                      {/* ACÁ PINTAMOS TU ENUM EXACTO CON COLORES */}
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded border text-[10px] font-black uppercase tracking-widest ${getColorEnum(mov.tipoMovimiento)}`}>
                        {mov.tipoMovimiento}
                      </span>
                    </td>
                    <td className={`px-6 py-3 text-right font-mono font-bold ${mov.cantidad > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {mov.cantidad > 0 ? '+' : ''}{mov.cantidad}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-black text-slate-500">
                      {mov.stockResultante}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* PANEL DERECHO: FORMULARIO DE REGISTRO */}
        <Card className="w-full lg:w-96 bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden">
          <div className="p-4 bg-slate-900 text-white">
            <h3 className="font-black text-lg tracking-tight">Registrar Movimiento</h3>
          </div>

          <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
            {mensaje && (
              <div className={`mb-6 p-3 border text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm ${mensaje.tipo === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700'}`}>
                {mensaje.tipo === 'error' ? <AlertCircle size={20} className="shrink-0" /> : <CheckCircle2 size={20} className="shrink-0" />}
                <span>{mensaje.texto}</span>
              </div>
            )}

            {!productoSeleccionado ? (
              <div className="space-y-4 relative">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Paso 1: Buscar Producto</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={18} className={buscando ? "text-orange-500 animate-spin" : "text-slate-400"} />
                  </div>
                  <input
                    type="text" value={busquedaProd} onChange={(e) => setBusquedaProd(e.target.value)}
                    placeholder="Nombre, Cód. Barras o SKU..."
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none font-bold shadow-sm"
                  />
                </div>

                {resultadosBusqueda.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                    {resultadosBusqueda.map(prod => (
                      <div key={prod.id} onClick={() => seleccionarProducto(prod)} className="p-3 border-b border-slate-100 hover:bg-orange-50 cursor-pointer transition-colors">
                        <div className="font-bold text-slate-900">{prod.nombre}</div>
                        <div className="text-xs text-slate-500 flex justify-between mt-1"><span>Stock: {prod.stockActual}</span><span className="font-mono text-[10px]">{prod.sku}</span></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleRegistrar} className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="p-3 bg-white border border-slate-200 rounded-lg flex justify-between items-center shadow-sm">
                  <div>
                    <div className="text-xs font-black text-orange-600 uppercase tracking-widest mb-0.5">Producto Seleccionado</div>
                    <div className="font-bold text-slate-900 leading-tight">{productoSeleccionado.nombre}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">Stock Actual: {productoSeleccionado.stockActual}</div>
                  </div>
                  <button type="button" onClick={() => setProductoSeleccionado(null)} className="text-slate-400 hover:text-red-600 p-1"><RefreshCw size={18} /></button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div onClick={() => setEsIngreso(true)} className={`cursor-pointer p-3 rounded-lg border-2 flex flex-col items-center gap-2 transition-all ${esIngreso ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'}`}>
                    <ArrowDownCircle size={24} />
                    <span className="font-black text-[11px] uppercase tracking-widest">Ingreso (+)</span>
                  </div>
                  <div onClick={() => setEsIngreso(false)} className={`cursor-pointer p-3 rounded-lg border-2 flex flex-col items-center gap-2 transition-all ${!esIngreso ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'}`}>
                    <ArrowUpCircle size={24} />
                    <span className="font-black text-[11px] uppercase tracking-widest">Egreso (-)</span>
                  </div>
                </div>

                {/* SELECTOR ADAPTADO AL ENUM */}
                <div className="flex flex-col gap-1 w-full">
                  <label className="text-slate-600 font-bold text-[10px] tracking-wide uppercase">Categoría (Enum) *</label>
                  <select 
                    className="bg-white border border-slate-300 text-slate-900 p-2 rounded-md focus:ring-2 focus:ring-orange-500 font-bold text-sm"
                    value={tipoMovimiento}
                    onChange={(e) => setTipoMovimiento(e.target.value)}
                    required
                  >
                    {esIngreso ? (
                      <>
                        <option value="COMPRA">COMPRA (A Proveedor)</option>
                        <option value="AJUSTE">AJUSTE (Sobrante Encontrado)</option>
                        <option value="DEVOLUCION">DEVOLUCION (De Cliente)</option>
                      </>
                    ) : (
                      <>
                        <option value="AJUSTE">AJUSTE (Merma / Rotura)</option>
                        <option value="DEVOLUCION">DEVOLUCION (A Proveedor)</option>
                      </>
                    )}
                  </select>
                </div>

                <Input
                  label={`Cantidad a ${esIngreso ? 'Sumar' : 'Restar'} *`}
                  type="number" step="0.01" required min="0.01"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  placeholder="Ej: 10"
                  className="font-mono font-black text-2xl h-14 text-center"
                  autoFocus
                />

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-black text-slate-600 tracking-wide uppercase">Motivo / Observación</label>
                  <textarea
                    value={motivo} onChange={(e) => setMotivo(e.target.value)}
                    placeholder={esIngreso ? "Ej: Factura A-0001" : "Ej: Producto dañado en góndola"}
                    className="w-full bg-white border border-slate-300 text-slate-900 p-3 rounded-md focus:ring-2 focus:ring-orange-500 shadow-sm text-sm resize-none h-16"
                    required
                  />
                </div>

                <Button type="submit" disabled={guardando || !cantidad} className="w-full h-12 text-lg shadow-lg">
                  {guardando ? 'Procesando...' : 'Confirmar Movimiento'}
                </Button>
              </form>
            )}
          </div>
        </Card>

      </div>
    </div>
  );
};

export default MovimientosStock;