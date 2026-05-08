import { useState, useEffect, useRef } from 'react';
import { X, Banknote, CreditCard } from 'lucide-react';
import { Button } from '../ui/Button';

interface CobroModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalVenta: number;
  onConfirmar: (metodoPago: string, montoPagado: number) => void;
  cargando: boolean;
}

export const CobroModal = ({ isOpen, onClose, totalVenta, onConfirmar, cargando }: CobroModalProps) => {
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [pagoCliente, setPagoCliente] = useState('');
  const pagoInputRef = useRef<HTMLInputElement>(null);

  const montoIngresado = Number(pagoCliente);
  const vuelto = montoIngresado > 0 ? montoIngresado - totalVenta : 0;
  const esPagoInvalido = metodoPago === 'EFECTIVO' && montoIngresado > 0 && montoIngresado < totalVenta;

  // Autofocus inteligente al abrir el modal o cambiar a efectivo
  useEffect(() => {
    if (isOpen && metodoPago === 'EFECTIVO') {
      setTimeout(() => pagoInputRef.current?.focus(), 100);
    }
  }, [isOpen, metodoPago]);

  // FIX: ESCUCHA GLOBAL DEL TECLADO PARA EL "ENTER"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Si presiona Enter
      if (e.key === 'Enter') {
        e.preventDefault(); // Evitamos que el navegador haga un doble click accidental
        // Si no está cargando y el pago es válido, confirmamos
        if (!cargando && !esPagoInvalido) {
          onConfirmar(metodoPago, montoIngresado);
        }
      }
    };

    // Solo activamos la escucha si el modal está abierto
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    // Limpiamos la escucha cuando el modal se cierra para no dejar "basura" en la memoria
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, metodoPago, montoIngresado, cargando, esPagoInvalido, onConfirmar]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (esPagoInvalido) return;
    onConfirmar(metodoPago, montoIngresado);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Fondo oscuro con blur */}
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      <div className="bg-white rounded-2xl shadow-2xl z-10 w-full max-w-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        
        {/* Cabecera */}
        <div className="bg-slate-900 px-6 py-4 flex justify-between items-center text-white border-b-4 border-orange-500">
          <h2 className="text-xl font-black uppercase tracking-widest flex items-center gap-2">
            Finalizar Venta
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1 bg-slate-800 rounded-full hover:bg-slate-700">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {/* Cuerpo del Modal */}
        <div className="p-8 flex gap-8 bg-slate-50">
          
          {/* Columna Izquierda: Métodos de Pago */}
          <div className="w-1/2 flex flex-col gap-3">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest mb-1 pl-1">Medio de Pago</label>
            
            <button 
              onClick={() => setMetodoPago('EFECTIVO')}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'EFECTIVO' ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-orange-300 text-slate-600'}`}
            >
              <Banknote size={28} strokeWidth={metodoPago === 'EFECTIVO' ? 2.5 : 2} />
              <span className="font-black text-lg">Efectivo</span>
            </button>

            <button 
              onClick={() => setMetodoPago('MERCADOPAGO')}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'MERCADOPAGO' ? 'border-[#009EE3] bg-[#009EE3]/10 text-[#009EE3] shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-[#009EE3]/50 text-slate-600'}`}
            >
              <img src="/logoMP.png" alt="Mercado Pago" className="w-13 h-10 object-contain drop-shadow-sm" />
              <span className="font-black text-lg">MercadoPago / QR</span>
            </button>

            <button 
              onClick={() => setMetodoPago('DEBITO')}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${metodoPago === 'DEBITO' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md scale-[1.02]' : 'border-slate-200 bg-white hover:border-indigo-300 text-slate-600'}`}
            >
              <CreditCard size={28} strokeWidth={metodoPago === 'DEBITO' ? 2.5 : 2} />
              <span className="font-black text-lg">Tarjeta / Posnet</span>
            </button>
          </div>

          {/* Columna Derecha: Totales y Calculadora */}
          <div className="w-1/2 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Display Total */}
              <div className="bg-slate-900 text-white p-5 rounded-xl text-center shadow-inner relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-orange-400 to-orange-500"></div>
                <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Total a Cobrar</div>
                <div className="text-5xl font-black font-mono tracking-tighter">${totalVenta.toFixed(2)}</div>
              </div>

              {/* Input Dinámico */}
              <div className="min-h-[140px]">
                {metodoPago === 'EFECTIVO' ? (
                  <form id="cobro-form" onSubmit={handleSubmit} className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <div>
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest pl-1">¿Con cuánto abona?</label>
                      <input
                        ref={pagoInputRef}
                        type="number"
                        step="0.01"
                        value={pagoCliente}
                        onChange={(e) => setPagoCliente(e.target.value)}
                        placeholder={totalVenta.toString()}
                        className="w-full text-center text-3xl font-black font-mono border-2 border-slate-300 rounded-xl p-3 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 transition-all mt-1 bg-white shadow-inner text-slate-900"
                      />
                    </div>
                    
                    <div className={`flex justify-between items-center p-4 rounded-xl border-2 transition-colors ${vuelto > 0 ? 'bg-green-50 border-green-400 text-green-800 shadow-sm' : 'bg-slate-100 border-slate-200 text-slate-400'}`}>
                      <span className="font-black uppercase text-xs tracking-widest">Vuelto a entregar:</span>
                      <span className="font-black font-mono text-3xl">${vuelto > 0 ? vuelto.toFixed(2) : '0.00'}</span>
                    </div>
                  </form>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-white animate-in fade-in zoom-in-95 duration-300">
                    <span className="text-slate-800 font-black text-lg mb-2 uppercase">Terminal Externa</span>
                    <p className="text-sm font-medium text-slate-500">Verifique que el pago haya sido aprobado en el dispositivo Posnet o en su cuenta de MercadoPago antes de confirmar.</p>
                  </div>
                )}
              </div>
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={cargando || esPagoInvalido}
              className="w-full h-16 text-xl mt-6 shadow-xl bg-orange-600 hover:bg-orange-700 rounded-xl"
            >
              {cargando ? 'PROCESANDO VENTA...' : 'CONFIRMAR (ENTER)'}
            </Button>
          </div>

        </div>
      </div>
    </div>
  );
};