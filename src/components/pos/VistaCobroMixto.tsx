import { useState, useEffect } from 'react';
import { ArrowLeft, Banknote, CreditCard, User, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { toast } from 'sonner';
import { apiFetch } from '../../services/api';
import type { PagoSeleccionado } from './CobroModal';

interface Cliente {
  id: number;
  nombre: string;
  saldoDeuda: number;
}

interface VistaCobroMixtoProps {
  onClose: () => void;
  totalVenta: number;
  onConfirmar: (pagos: PagoSeleccionado[], clienteId: number | null) => void;
  cargando: boolean;
  onVolverASimple: () => void;
}

export const VistaCobroMixto = ({ totalVenta, onConfirmar, cargando, onVolverASimple }: VistaCobroMixtoProps) => {
  const [pagos, setPagos] = useState<PagoSeleccionado[]>([]);
  const [montoInput, setMontoInput] = useState<string>(totalVenta.toString());
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [clientesResultados, setClientesResultados] = useState<Cliente[]>([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null);
  const [buscandoClientes, setBuscandoClientes] = useState(false);

  const montoPagado = pagos.reduce((acc, p) => acc + p.monto, 0);
  const faltante = totalVenta - montoPagado;

  useEffect(() => {
    const buscar = async () => {
      if (busquedaCliente.trim().length > 2 && !clienteSeleccionado) {
        setBuscandoClientes(true);
        try {
          const res = await apiFetch<Cliente[]>(`/clientes/search?query=${busquedaCliente}`);
          setClientesResultados(res);
        } catch (error) { 
          setClientesResultados([]); 
        } finally { 
          setBuscandoClientes(false); 
        }
      } else { 
        setClientesResultados([]); 
      }
    };
    const timeoutId = setTimeout(buscar, 300);
    return () => clearTimeout(timeoutId);
  }, [busquedaCliente, clienteSeleccionado]);

  const handleAgregarPagoMultiple = (tipoPago: string) => {
    const monto = parseFloat(montoInput);
    if (isNaN(monto) || monto <= 0) { toast.error("Ingrese un monto válido"); return; }
    if (monto > faltante && tipoPago !== 'EFECTIVO') { toast.error("No exceda el faltante"); return; }
    if (tipoPago === 'CTA_CORRIENTE' && !clienteSeleccionado) { toast.error("Seleccione un cliente para fiar"); return; }

    const nuevosPagos = [...pagos, { tipoPago, monto: Math.min(monto, faltante) }];
    setPagos(nuevosPagos);
    
    const nuevoFaltante = totalVenta - nuevosPagos.reduce((acc, p) => acc + p.monto, 0);
    setMontoInput(nuevoFaltante > 0 ? nuevoFaltante.toString() : '');
  };

  const eliminarPagoMultiple = (index: number) => {
    const nuevosPagos = pagos.filter((_, i) => i !== index);
    setPagos(nuevosPagos);
    const nuevoFaltante = totalVenta - nuevosPagos.reduce((acc, p) => acc + p.monto, 0);
    setMontoInput(nuevoFaltante.toString());
  };

  const renderIconoMenu = (tipo: string, classNames: string) => {
    switch(tipo) {
      case 'EFECTIVO': return <Banknote className={classNames} />;
      case 'MERCADOPAGO': return <img src="/logoMP.png" alt="MP" className={`${classNames.replace('text-', '')} object-contain opacity-90`} />;
      case 'DEBITO': return <CreditCard className={classNames} />;
      case 'CTA_CORRIENTE': return <User className={classNames} />;
      default: return <Banknote className={classNames} />;
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl z-10 w-full max-w-4xl overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-200 min-h-[500px]">
      <div className="flex-1 p-8 border-r-2 border-slate-100 bg-slate-50 flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <button type="button" onClick={onVolverASimple} className="p-2 bg-slate-200 hover:bg-slate-300 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-wider">Pago Mixto / Fiado</h2>
        </div>
        
        <div className="mb-6">
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 pl-1">Monto a ingresar</label>
          <input 
            type="number" 
            value={montoInput} 
            onChange={(e) => setMontoInput(e.target.value)} 
            disabled={faltante <= 0} 
            placeholder="0.00" 
            className="w-full text-4xl font-black font-mono text-center border-2 border-slate-300 rounded-xl p-4 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 shadow-sm transition-all disabled:opacity-50 disabled:bg-slate-100" 
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button 
            type="button"
            className="h-20 w-full flex items-center justify-start px-4 gap-4 border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 rounded-xl bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed group" 
            onClick={() => handleAgregarPagoMultiple('EFECTIVO')} 
            disabled={faltante <= 0}
          >
            {renderIconoMenu('EFECTIVO', 'w-8 h-8 text-emerald-600')}
            <span className="text-sm font-bold uppercase tracking-wider text-slate-700 group-hover:text-emerald-700">Efectivo</span>
          </button>

          <button 
            type="button"
            className="h-20 w-full flex items-center justify-start px-4 gap-4 border-2 border-slate-200 hover:border-[#009EE3] hover:bg-[#009EE3]/5 rounded-xl bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed group" 
            onClick={() => handleAgregarPagoMultiple('MERCADOPAGO')} 
            disabled={faltante <= 0}
          >
            {renderIconoMenu('MERCADOPAGO', 'w-10 h-10')}
            <span className="text-sm font-bold uppercase tracking-wider text-slate-700 group-hover:text-[#009EE3]">Mercado Pago</span>
          </button>

          <button 
            type="button"
            className="h-20 w-full flex items-center justify-start px-4 gap-4 border-2 border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 rounded-xl bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed group" 
            onClick={() => handleAgregarPagoMultiple('DEBITO')} 
            disabled={faltante <= 0}
          >
            {renderIconoMenu('DEBITO', 'w-8 h-8 text-indigo-600')}
            <span className="text-sm font-bold uppercase tracking-wider text-slate-700 group-hover:text-indigo-700">Débito</span>
          </button>

          <button 
            type="button"
            className="h-20 w-full flex items-center justify-start px-4 gap-4 border-2 border-slate-200 hover:border-orange-500 hover:bg-orange-50 rounded-xl bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed group" 
            onClick={() => handleAgregarPagoMultiple('CTA_CORRIENTE')} 
            disabled={faltante <= 0 || !clienteSeleccionado}
          >
            {renderIconoMenu('CTA_CORRIENTE', 'w-8 h-8 text-orange-600')}
            <span className="text-sm font-bold uppercase tracking-wider text-left leading-tight text-slate-700 group-hover:text-orange-700">Cta.<br/>Corriente</span>
          </button>
        </div>
        
        <div className="mt-auto">
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 pl-1">Asociar Cliente (Requerido para fiar)</label>
          {clienteSeleccionado ? (
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border-2 border-orange-400 shadow-sm">
              <div>
                <span className="font-bold text-lg block uppercase text-slate-800">{clienteSeleccionado.nombre}</span>
                <span className="text-xs text-orange-600 font-bold uppercase tracking-wider">Deuda Actual: ${clienteSeleccionado.saldoDeuda}</span>
              </div>
              <button type="button" onClick={() => setClienteSeleccionado(null)} className="text-xs font-bold bg-orange-100 text-orange-700 px-3 py-2 rounded-lg hover:bg-orange-200 uppercase transition-colors">Cambiar</button>
            </div>
          ) : (
            <div className="relative">
              <input type="text" placeholder="Buscar cliente..." value={busquedaCliente} onChange={(e) => setBusquedaCliente(e.target.value)} className="w-full text-base font-medium bg-white border-2 border-slate-300 rounded-xl p-4 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all" />
              {buscandoClientes && <span className="absolute right-4 top-4 text-xs text-orange-500 font-bold animate-pulse uppercase">Buscando...</span>}
              {clientesResultados.length > 0 && (
                <div className="absolute bottom-full mb-2 left-0 right-0 bg-white border-2 border-slate-200 shadow-2xl rounded-xl max-h-48 overflow-y-auto z-50">
                  {clientesResultados.map(cli => (
                    <div key={cli.id} onClick={() => { setClienteSeleccionado(cli); setBusquedaCliente(''); setClientesResultados([]); }} className="p-4 border-b hover:bg-orange-50 cursor-pointer flex justify-between items-center transition-colors">
                      <span className="font-semibold uppercase text-slate-800">{cli.nombre}</span>
                      <span className="text-xs text-red-600 font-mono font-bold bg-red-50 px-2 py-1 rounded-md">Deuda: ${cli.saldoDeuda}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      <div className="w-full md:w-96 bg-white p-8 flex flex-col">
        {/* Mejorado el contraste de slate-400 a slate-500 */}
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Detalle de Ingresos</h3>
        <div className="flex-1 overflow-y-auto space-y-3 mb-6 pr-2">
          {pagos.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-60">
              <Banknote className="w-16 h-16 mb-3 text-slate-400" />
              <p className="text-sm font-bold text-slate-500 uppercase">Lista Vacía</p>
            </div>
          )}
          {pagos.map((p, idx) => (
            <div key={idx} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border-2 border-slate-200">
              <div className="flex items-center gap-3">
                {renderIconoMenu(p.tipoPago, 'w-6 h-6 text-slate-500')}
                <span className="text-xs font-bold uppercase text-slate-700 tracking-wider">{p.tipoPago === 'CTA_CORRIENTE' ? 'FIADO' : p.tipoPago}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono font-black text-lg text-slate-800">${p.monto.toFixed(2)}</span>
                {/* Ícono de basurero ahora es visible (slate-400) */}
                <button type="button" onClick={() => eliminarPagoMultiple(idx)} className="text-slate-400 hover:text-red-500 p-1 transition-colors">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        
        <div className="bg-slate-900 rounded-xl p-5 shadow-inner relative overflow-hidden mb-6">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-orange-400 to-orange-500"></div>
          <div className="flex justify-between items-end border-b border-slate-700 pb-3 mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Venta</span>
            <span className="font-mono text-xl font-bold text-slate-300">${totalVenta.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-end">
            <span className={`text-xs font-bold uppercase tracking-wider ${faltante <= 0 ? 'text-emerald-400' : 'text-orange-400'}`}>
              {faltante < 0 ? 'Vuelto' : 'Faltante'}
            </span>
            <span className={`font-mono text-4xl font-black tracking-tighter ${faltante <= 0 ? 'text-emerald-400' : 'text-orange-400'}`}>
              ${Math.abs(faltante).toFixed(2)}
            </span>
          </div>
        </div>
        
        <Button 
          className="w-full h-16 text-xl bg-orange-600 hover:bg-orange-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-black tracking-widest shadow-xl rounded-xl transition-all" 
          disabled={faltante > 0 || cargando} 
          onClick={() => onConfirmar(pagos, clienteSeleccionado ? clienteSeleccionado.id : null)}
        >
          {cargando ? 'PROCESANDO...' : 'CONFIRMAR VENTA'}
        </Button>
      </div>
    </div>
  );
};