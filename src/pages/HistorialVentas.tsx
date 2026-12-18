import { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Receipt, Search, Ban, Clock } from 'lucide-react';
import { Paginacion } from '../components/ui/Paginacion';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal'; // <-- IMPORTAMOS TU MODAL DE CONFIRMACIÓN

export const HistorialVentas = () => {
  const [ventas, setVentas] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  
  const [ventaSeleccionada, setVentaSeleccionada] = useState<any | null>(null);
  const [anulando, setAnulando] = useState(false);
  
  // NUEVO ESTADO PARA EL MODAL DE CONFIRMACIÓN
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const [paginaActual, setPaginaActual] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);

  const cargarVentas = async (page = 0) => {
    setCargando(true);
    try {
      const data = await apiFetch<any>(`/ventas?page=${page}&size=10`);
      
      setVentas(data.content || []);
      setPaginaActual(data.number || 0);
      setTotalPaginas(data.totalPages || 0);
    } catch (error) {
      console.error("Error al cargar historial", error);
      toast.error("Error de conexión al cargar el historial");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarVentas(0);
  }, []);

  // SEPARADA LA LÓGICA DE CONFIRMACIÓN DE LA LÓGICA DE ANULACIÓN
  const confirmarAnulacion = async () => {
    if (!ventaSeleccionada) return;

    setAnulando(true);
    try {
      await apiFetch(`/ventas/${ventaSeleccionada.id}/anular`, { method: 'POST' });
      cargarVentas(paginaActual);
      setVentaSeleccionada({ ...ventaSeleccionada, estado: 'ANULADA' });
      
      toast.success("Venta anulada correctamente. El stock ha sido restituido.");
    } catch (error: any) {
      toast.error(error.message || "Error al anular la venta. Inténtalo de nuevo.");
    } finally {
      setAnulando(false);
      setIsConfirmModalOpen(false); // Cerramos el modal al terminar (ya sea éxito o error)
    }
  };

  const formatearFecha = (fechaString: string) => {
    const fecha = new Date(fechaString);
    return fecha.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  };

  const filtradas = ventas.filter(v => v.numeroVenta.toString().includes(busqueda));

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      
      {/* HEADER */}
      <div className="flex justify-between items-end gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Receipt size={28} className="text-slate-600" />
            Historial de Ventas
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Revisá los tickets emitidos, reimprimí o anulá transacciones.
          </p>
        </div>
        <div className="relative w-64">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar # Ticket..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-orange-500 outline-none font-medium"
          />
        </div>
      </div>

      <div className="flex gap-6 flex-1 overflow-hidden">
        
        {/* PANEL IZQUIERDO: LISTA DE TICKETS */}
        <Card className="w-1/2 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
          <div className="overflow-y-auto flex-1">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Nº Ticket</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Fecha/Hora</th>
                  <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Estado</th>
                  <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Total</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {cargando ? (
                  <tr><td colSpan={4} className="text-center py-8 text-slate-400">Cargando ventas...</td></tr>
                ) : filtradas.map(venta => (
                  <tr 
                    key={venta.id} 
                    onClick={() => setVentaSeleccionada(venta)}
                    className={`cursor-pointer transition-colors ${ventaSeleccionada?.id === venta.id ? 'bg-orange-50' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-6 py-3 font-mono font-bold text-slate-900">#{venta.numeroVenta}</td>
                    <td className="px-6 py-3 text-sm text-slate-500 flex items-center gap-1">
                      <Clock size={14} /> {formatearFecha(venta.fechaVenta || venta.fecha)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {venta.estado === 'ANULADA' 
                        ? <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-black uppercase">Anulada</span>
                        : <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-[10px] font-black uppercase">Cobrada</span>
                      }
                    </td>
                    <td className="px-6 py-3 font-mono font-black text-slate-900 text-right">${(venta.totalVenta || venta.total)?.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <Paginacion 
            paginaActual={paginaActual} 
            totalPaginas={totalPaginas} 
            onCambiarPagina={(nuevaPagina) => cargarVentas(nuevaPagina)} 
          />
        </Card>

        {/* PANEL DERECHO: VISOR DEL TICKET */}
        <Card className="w-1/2 bg-slate-100 border-slate-200 shadow-inner flex flex-col p-0 overflow-hidden relative">
          {!ventaSeleccionada ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Receipt size={64} className="opacity-20 mb-4" />
              <p className="font-bold">Seleccioná un ticket para ver el detalle</p>
            </div>
          ) : (
            <div className="h-full flex flex-col">
              
              {/* TICKET ESTILO PAPEL */}
              <div className="flex-1 overflow-y-auto p-8">
                <div className="bg-white shadow-xl mx-auto max-w-sm rounded-sm p-6 relative">
                  
                  {ventaSeleccionada.estado === 'ANULADA' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-20">
                      <div className="border-4 border-red-600 text-red-600 px-6 py-2 text-4xl font-black uppercase rotate-[-35deg] tracking-widest">
                        ANULADA
                      </div>
                    </div>
                  )}

                  <div className="text-center mb-6 border-b-2 border-dashed border-slate-300 pb-4">
                    <h3 className="font-black text-xl tracking-tighter">BURGUER ZONE</h3>
                    <p className="text-xs text-slate-500 font-mono mt-1">TICKET Nº {ventaSeleccionada.numeroVenta}</p>
                    <p className="text-xs text-slate-500 font-mono">{formatearFecha(ventaSeleccionada.fechaVenta || ventaSeleccionada.fecha)}</p>
                  </div>

                  <div className="space-y-3 mb-6">
                    {(ventaSeleccionada.items || ventaSeleccionada.detalles)?.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-sm">
                        <div className="flex-1">
                          <span className="font-bold text-slate-800">{item.cantidad}x </span>
                          <span className="text-slate-600">{item.nombreProducto || item.producto?.nombre}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900">${(item.subTotal || item.subtotal)?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t-2 border-dashed border-slate-300 pt-4 text-right">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Total a Pagar</p>
                    <p className="text-3xl font-black font-mono text-slate-900">${(ventaSeleccionada.totalVenta || ventaSeleccionada.total)?.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* BARRA DE ACCIONES */}
              <div className="p-4 bg-white border-t border-slate-200 flex gap-3">
                <Button variant="secondary" className="flex-1">Reimprimir Ticket</Button>
                
                {ventaSeleccionada.estado !== 'ANULADA' && (
                  <Button 
                    onClick={() => setIsConfirmModalOpen(true)} // ABRIMOS EL MODAL EN LUGAR DE LLAMAR A LA API
                    disabled={anulando}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white shadow-red-500/20"
                  >
                    <Ban size={18} />
                    {anulando ? 'Anulando...' : 'Anular Venta'}
                  </Button>
                )}
              </div>

            </div>
          )}
        </Card>

      </div>

      {/* RENDERIZAMOS EL MODAL FUERA DE LA GRILLA VISUAL */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={confirmarAnulacion}
        titulo="¿Anular Venta?"
        mensaje={`¿Estás seguro de ANULAR la Venta #${ventaSeleccionada?.numeroVenta}? Los productos serán devueltos automáticamente al stock y la caja se actualizará.`}
        textoConfirmar="Sí, anular venta"
      />
      
    </div>
  );
};

export default HistorialVentas;