import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../../services/api';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Search, ArrowDownCircle, ArrowUpCircle, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Paginacion } from '../ui/Paginacion'; // <-- Importamos tu componente
import { Select } from '../ui/Select';

export const TabMovimientos = () => {
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  
  // NUEVOS ESTADOS PARA PAGINACIÓN
  const [paginaActual, setPaginaActual] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);

  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState<any[]>([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState<any | null>(null);
  
  const [esIngreso, setEsIngreso] = useState(true);
  const [tipoMovimiento, setTipoMovimiento] = useState('COMPRA');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito', texto: string } | null>(null);
  const searchTimeoutRef = useRef<any>(null);

  useEffect(() => { if (esIngreso) setTipoMovimiento('COMPRA'); else setTipoMovimiento('AJUSTE'); }, [esIngreso]);

  // MODIFICADO: Agregamos el parámetro page y leemos data.content
  const cargarMovimientos = async (page = 0) => {
    setCargandoLista(true);
    try { 
      const data = await apiFetch<any>(`/movimientos-stock?page=${page}&size=10`); 
      setMovimientos(data.content || []);
      setPaginaActual(data.number || 0);
      setTotalPaginas(data.totalPages || 0);
    } 
    catch (error) { console.error(error); } 
    finally { setCargandoLista(false); }
  };

  useEffect(() => { cargarMovimientos(0); }, []);

  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) { setResultadosBusqueda([]); return; }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      try { setResultadosBusqueda(await apiFetch<any[]>(`/productos/search?query=${query}`)); } 
      catch (error) { console.error(error); }
    }, 300);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [busquedaProd]);

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoSeleccionado || !cantidad || isNaN(Number(cantidad))) return;
    setGuardando(true); setMensaje(null);
    
    // Enviamos negocioId y usuarioId estáticos para pasar la validación @NotNull del DTO de Java. 
    // El Backend de todos modos los sobreescribe con los datos del Token JWT.
    const payload = {
      negocioId: 1, usuarioId: 1, productoId: productoSeleccionado.id,
      tipoMovimiento, esIngreso, cantidad: Number(cantidad), motivo
    };

    try {
      await apiFetch('/movimientos-stock', { method: 'POST', body: JSON.stringify(payload) });
      setMensaje({ tipo: 'exito', texto: 'Movimiento registrado correctamente.' });
      setProductoSeleccionado(null); setCantidad(''); setMotivo('');
      cargarMovimientos(0); // <-- Al registrar, volvemos a la página 0 para ver el nuevo registro
    } catch (error: any) {
      setMensaje({ tipo: 'error', texto: error.message || 'Error al registrar.' });
    } finally { setGuardando(false); }
  };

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

  const opcionesIngreso = [
    { value: 'COMPRA', label: 'COMPRA (A Proveedor)' },
    { value: 'AJUSTE', label: 'AJUSTE (Sobrante)' },
    { value: 'DEVOLUCION', label: 'DEVOLUCIÓN (Cliente)' }
  ];

  const opcionesEgreso = [
    { value: 'AJUSTE', label: 'AJUSTE (Merma/Rotura)' },
    { value: 'DEVOLUCION', label: 'DEVOLUCIÓN (A Proveedor)' }
  ];

  // La variable que usaremos en el componente Select
  const opcionesTipoMovimiento = esIngreso ? opcionesIngreso : opcionesEgreso;

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full animate-in fade-in duration-300">
      <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-bold text-slate-700 text-sm uppercase tracking-widest">Auditoría Reciente</h3>
        </div>
        <div className="overflow-y-auto flex-1">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 text-left text-[10px] font-black text-slate-400 uppercase">Fecha/Hora</th>
                <th className="px-6 py-3 text-left text-[10px] font-black text-slate-400 uppercase">Producto</th>
                <th className="px-6 py-3 text-center text-[10px] font-black text-slate-400 uppercase">Tipo</th>
                <th className="px-6 py-3 text-right text-[10px] font-black text-slate-400 uppercase">Cant.</th>
                <th className="px-6 py-3 text-right text-[10px] font-black text-slate-400 uppercase">Stock Final</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-50">
              {cargandoLista ? <tr><td colSpan={5} className="text-center py-8">Cargando...</td></tr> : movimientos.map((mov) => (
                <tr key={mov.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 text-xs text-slate-500">{new Date(mov.fecha).toLocaleString()}</td>
                  <td className="px-6 py-3">
                    <div className="text-sm font-bold text-slate-900">{mov.producto?.nombre || 'Eliminado'}</div>
                    <div className="text-[10px] text-slate-400 uppercase">{mov.motivo}</div>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded border text-[9px] font-black uppercase ${getColorEnum(mov.tipoMovimiento)}`}>
                      {mov.tipoMovimiento}
                    </span>
                  </td>
                  <td className={`px-6 py-3 text-right font-mono font-bold ${mov.cantidad > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {mov.cantidad > 0 ? '+' : ''}{mov.cantidad}
                  </td>
                  <td className="px-6 py-3 text-right font-mono font-black text-slate-500">{mov.stockResultante}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* NUEVO: COMPONENTE DE PAGINACIÓN */}
        <Paginacion 
          paginaActual={paginaActual} 
          totalPaginas={totalPaginas} 
          onCambiarPagina={(nuevaPagina) => cargarMovimientos(nuevaPagina)} 
        />
        
      </Card>

      <Card className="w-full lg:w-96 bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden">
        <div className="p-4 bg-slate-900 text-white"><h3 className="font-black text-lg tracking-tight">Registrar Movimiento</h3></div>
        <div className="p-6 flex-1 overflow-y-auto bg-slate-50">
          {mensaje && (
            <div className={`mb-6 p-3 border text-sm font-bold rounded-lg flex items-start gap-2 ${mensaje.tipo === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {mensaje.tipo === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />} <span>{mensaje.texto}</span>
            </div>
          )}
          {!productoSeleccionado ? (
            <div className="space-y-4 relative">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Paso 1: Buscar Producto</label>
              <div className="relative">
                <Search size={18} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="text" value={busquedaProd} onChange={(e) => setBusquedaProd(e.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg focus:ring-2 outline-none font-bold shadow-sm"
                />
              </div>
              {resultadosBusqueda.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                  {resultadosBusqueda.map(prod => (
                    <div key={prod.id} onClick={() => { setProductoSeleccionado(prod); setBusquedaProd(''); setResultadosBusqueda([]); }} className="p-3 border-b hover:bg-orange-50 cursor-pointer">
                      <div className="font-bold">{prod.nombre}</div>
                      <div className="text-xs text-slate-500">Stock: {prod.stockActual}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleRegistrar} className="space-y-5">
              <div className="p-3 bg-white border rounded-lg flex justify-between shadow-sm">
                <div>
                  <div className="text-xs font-black text-orange-600 uppercase">Producto Seleccionado</div>
                  <div className="font-bold text-slate-900">{productoSeleccionado.nombre}</div>
                </div>
                <button type="button" onClick={() => setProductoSeleccionado(null)} className="text-slate-400 hover:text-red-600 p-1"><RefreshCw size={18} /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div onClick={() => setEsIngreso(true)} className={`cursor-pointer p-3 rounded-lg border-2 text-center transition-all ${esIngreso ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 text-slate-400 hover:bg-slate-50'}`}>
                  <ArrowDownCircle size={24} className="mx-auto mb-1" />
                  <span className="font-black text-[11px] uppercase">Ingreso (+)</span>
                </div>
                <div onClick={() => setEsIngreso(false)} className={`cursor-pointer p-3 rounded-lg border-2 text-center transition-all ${!esIngreso ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 text-slate-400 hover:bg-slate-50'}`}>
                  <ArrowUpCircle size={24} className="mx-auto mb-1" />
                  <span className="font-black text-[11px] uppercase">Egreso (-)</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 w-full">
                <label className="text-slate-600 font-bold text-[10px] uppercase">Tipo de Registro *</label>
                <Select 
                  options={opcionesTipoMovimiento}
                  value={tipoMovimiento}
                  onChange={(valor) => setTipoMovimiento(valor)}
                  triggerClassName="flex items-center justify-between w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-bold text-sm text-slate-700 cursor-pointer hover:bg-orange-50 hover:border-orange-300 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 transition-all"
                />
              </div>
              <Input label="Cantidad *" type="number" step="0.01" required min="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="font-mono text-xl text-center h-12" autoFocus />
              <Input label="Motivo / Observación" value={motivo} onChange={(e) => setMotivo(e.target.value)} required />
              <Button type="submit" disabled={guardando || !cantidad} className="w-full h-12 text-lg">{guardando ? 'Procesando...' : 'Confirmar'}</Button>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
};