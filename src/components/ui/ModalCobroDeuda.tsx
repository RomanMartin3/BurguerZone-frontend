import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Banknote, X } from 'lucide-react';
import { toast } from 'sonner';

interface Cliente {
  id: number;
  nombre: string;
  saldoDeuda: number;
}

interface ModalCobroDeudaProps {
  isOpen: boolean;
  onClose: () => void;
  cliente: Cliente | null;
  onPagoExitoso: () => void;
}

export default function ModalCobroDeuda({ isOpen, onClose, cliente, onPagoExitoso }: ModalCobroDeudaProps) {
  const [montoPago, setMontoPago] = useState('');
  const [medioPago, setMedioPago] = useState('EFECTIVO');
  const [procesandoPago, setProcesandoPago] = useState(false);

  // Reiniciar el formulario cada vez que se abre el modal con un nuevo cliente
  useEffect(() => {
    if (isOpen && cliente) {
      setMontoPago(cliente.saldoDeuda.toString());
      setMedioPago('EFECTIVO');
    }
  }, [isOpen, cliente]);

  if (!isOpen || !cliente) return null;

  const handlePagoDeuda = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcesandoPago(true);
    
    try {
      await apiFetch(`/clientes/${cliente.id}/pagar-deuda`, {
        method: 'POST',
        body: JSON.stringify({
          monto: Number(montoPago),
          medioPago: medioPago
        })
      });
      toast.success("Pago registrado e impactado en caja");
      onPagoExitoso();
    } catch (error: any) {
      toast.error(error.message || "Error al procesar el pago");
    } finally {
      setProcesandoPago(false);
    }
  };

  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="bg-green-600 p-4 flex justify-between items-center text-white">
          <h3 className="font-black text-lg flex items-center gap-2"><Banknote size={20} /> Cobrar Deuda</h3>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors"><X size={20} /></button>
        </div>
        
        <form onSubmit={handlePagoDeuda} className="p-6 space-y-5">
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase">Cliente</p>
            <p className="text-xl font-black text-slate-900">{cliente.nombre}</p>
            <div className="mt-2 text-sm text-slate-500">Deuda actual: <span className="font-bold text-red-600">{formatDinero(cliente.saldoDeuda)}</span></div>
          </div>

          <Input 
            label="Monto a cobrar ($)" 
            type="number" 
            step="0.01" 
            max={cliente.saldoDeuda} 
            value={montoPago} 
            onChange={(e) => setMontoPago(e.target.value)} 
            required 
          />
          
          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Medio de Pago</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMedioPago('EFECTIVO')} className={`flex-1 py-3 px-4 rounded-lg font-black text-sm transition-all border-2 ${medioPago === 'EFECTIVO' ? 'border-green-600 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>Efectivo</button>
              <button type="button" onClick={() => setMedioPago('MERCADOPAGO')} className={`flex-1 py-3 px-4 rounded-lg font-black text-sm transition-all border-2 ${medioPago === 'MERCADOPAGO' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>Mercado Pago</button>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={procesandoPago || Number(montoPago) <= 0 || Number(montoPago) > cliente.saldoDeuda} className="w-full bg-green-600 hover:bg-green-700 text-white font-black h-12">
              {procesandoPago ? 'Procesando...' : 'Confirmar Cobro'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}