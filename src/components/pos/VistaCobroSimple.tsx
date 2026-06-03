import React, { useState, useEffect, useRef } from 'react';
import { X, Banknote, CreditCard } from 'lucide-react';
import { Button } from '../ui/Button';

interface VistaCobroSimpleProps {
  onClose: () => void;
  totalVenta: number;
  onConfirmar: (pagos: any[], clienteId: number | null) => void;
  cargando: boolean;
  onCambiarAPagoMultiple: () => void;
}

export const VistaCobroSimple = ({ onClose, totalVenta, onConfirmar, cargando, onCambiarAPagoMultiple }: VistaCobroSimpleProps) => {
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [pagoCliente, setPagoCliente] = useState('');
  const pagoInputRef = useRef<HTMLInputElement>(null);

  const montoIngresado = Number(pagoCliente);
  const vuelto = montoIngresado > 0 ? montoIngresado - totalVenta : 0;
  const esPagoInvalido = metodoPago === 'EFECTIVO' && montoIngresado > 0 && montoIngresado < totalVenta;

  useEffect(() => {
    if (metodoPago === 'EFECTIVO') {
      setTimeout(() => pagoInputRef.current?.focus(), 100);
    }
  }, [metodoPago]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault(); 
        if (!cargando && !esPagoInvalido) {
          onConfirmar([{ tipoPago: metodoPago, monto: totalVenta }], null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [metodoPago, totalVenta, cargando, esPagoInvalido, onConfirmar]);

  const handleSubmitSimple = (e: React.FormEvent) => {
    e.preventDefault();
    if (esPagoInvalido) return;
    onConfirmar([{ tipoPago: metodoPago, monto: totalVenta }], null);
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl z-10 w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
      <div className="bg-slate-900 px-6 py-4 flex justify-between items-center text-white border-b-4 border-orange-500">
        <h2 className="text-xl font-black uppercase tracking-wider flex items-center gap-2">Finalizar Venta</h2>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-white p-1 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors">
          <X size={20} strokeWidth={2.5} />
        </button>
      </div>
      
      <div className="p-8 flex gap-8 bg-slate-50">
        <div className="w-1/2 flex flex-col gap-3">
          {/* Se redujo de font-black a font-bold, texto oscurecido a slate-600 */}
          <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1 pl-1">Medio de Pago</label>
          <button 
            type="button"
            onClick={() => setMetodoPago('EFECTIVO')} 
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'EFECTIVO' ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-orange-300 text-slate-600'}`}
          >
            <Banknote size={28} strokeWidth={metodoPago === 'EFECTIVO' ? 2.5 : 2} />
            <span className="font-bold text-lg">Efectivo</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setMetodoPago('MERCADOPAGO')} 
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'MERCADOPAGO' ? 'border-[#009EE3] bg-[#009EE3]/10 text-[#009EE3] shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-[#009EE3]/50 text-slate-600'}`}
          >
            <img src="/logoMP.png" alt="MP" className="w-[52px] h-10 object-contain drop-shadow-sm" />
            <span className="font-bold text-lg">MercadoPago / QR</span>
          </button>
          
          <button 
            type="button"
            onClick={() => setMetodoPago('DEBITO')} 
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'DEBITO' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-indigo-300 text-slate-600'}`}
          >
            <CreditCard size={28} strokeWidth={metodoPago === 'DEBITO' ? 2.5 : 2} />
            <span className="font-bold text-lg">Tarjeta / Posnet</span>
          </button>
          
          <div className="mt-4 pt-4 border-t-2 border-dashed border-slate-200">
            <label className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors group border-2 border-transparent hover:border-slate-200">
              <input 
                type="checkbox" 
                checked={false} 
                onChange={onCambiarAPagoMultiple} 
                className="w-5 h-5 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer" 
              />
              <div>
                <span className="block text-sm font-bold text-slate-700 group-hover:text-orange-600 uppercase tracking-tight">Dividir pago / Fiar</span>
                {/* Ajustado de text-[10px] a text-xs, font-semibold */}
                <span className="block text-xs text-slate-500 font-semibold uppercase">Cuenta Corriente o Pagos Mixtos</span>
              </div>
            </label>
          </div>
        </div>
        
        <div className="w-1/2 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="bg-slate-900 text-white p-5 rounded-xl text-center shadow-inner relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-orange-400 to-orange-500"></div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Total a Cobrar</div>
              <div className="text-5xl font-black font-mono tracking-tighter">${totalVenta.toFixed(2)}</div>
            </div>
            
            <div className="min-h-[140px]">
              {metodoPago === 'EFECTIVO' ? (
                <form onSubmit={handleSubmitSimple} className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div>
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider pl-1">¿Con cuánto abona?</label>
                    <input 
                      ref={pagoInputRef} 
                      type="number" 
                      step="0.01" 
                      value={pagoCliente} 
                      onChange={(e) => setPagoCliente(e.target.value)} 
                      placeholder={totalVenta.toString()} 
                      className="w-full text-center text-3xl font-black font-mono border-2 border-slate-300 rounded-xl p-3 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 mt-1 transition-all" 
                    />
                  </div>
                  <div className={`flex justify-between items-center p-4 rounded-xl border-2 transition-colors ${vuelto > 0 ? 'bg-green-50 border-green-400 text-green-800 shadow-sm' : 'bg-slate-100 border-slate-200 text-slate-500'}`}>
                    <span className="font-bold uppercase text-xs tracking-wider">Vuelto a entregar:</span>
                    <span className="font-black font-mono text-3xl">${vuelto > 0 ? vuelto.toFixed(2) : '0.00'}</span>
                  </div>
                </form>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-white animate-in zoom-in-95 duration-300">
                  <span className="text-slate-800 font-bold text-lg mb-2 uppercase">Terminal Externa</span>
                  <p className="text-sm text-slate-500 font-medium">Verifique el pago en el Posnet o en su cuenta antes de confirmar.</p>
                </div>
              )}
            </div>
          </div>
          
          <Button 
            onClick={handleSubmitSimple} 
            disabled={cargando || esPagoInvalido} 
            className="w-full h-16 text-xl mt-6 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-black tracking-widest shadow-xl rounded-xl transition-all"
          >
            {cargando ? 'PROCESANDO...' : 'CONFIRMAR (ENTER)'}
          </Button>
        </div>
      </div>
    </div>
  );
};