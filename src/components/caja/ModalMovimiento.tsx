// src/components/caja/ModalMovimiento.tsx
import { useState } from 'react';
import { apiFetch } from '../../services/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ArrowDownCircle, ArrowUpCircle, X } from 'lucide-react';
import { toast } from 'sonner';

interface ModalMovimientoProps {
  isOpen: boolean;
  onClose: () => void;
  tipo: 'EGRESO' | 'INGRESO';
}

export const ModalMovimiento = ({ isOpen, onClose, tipo }: ModalMovimientoProps) => {
  const [monto, setMonto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [procesando, setProcesando] = useState(false);

  if (!isOpen) return null;

  const procesarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcesando(true);
    try {
      await apiFetch('/cajas/actual/movimientos', {
        method: 'POST',
        body: JSON.stringify({ monto: Number(monto), tipoMovimiento: tipo, motivo: motivo.trim() })
      });
      toast.success(tipo === 'EGRESO' ? "Retiro registrado" : "Ingreso registrado");
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Error al registrar movimiento");
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className={`p-4 flex justify-between items-center text-white ${tipo === 'EGRESO' ? 'bg-red-600' : 'bg-green-600'}`}>
          <h3 className="font-black text-lg flex items-center gap-2">
            {tipo === 'EGRESO' ? <><ArrowDownCircle size={20}/> Retirar Efectivo</> : <><ArrowUpCircle size={20}/> Ingresar Efectivo</>}
          </h3>
          <button onClick={onClose} className="text-white/70 hover:text-white"><X size={20} /></button>
        </div>
        <form onSubmit={procesarMovimiento} className="p-6 space-y-5">
          <Input label="Monto ($) *" type="number" step="0.01" required value={monto} onChange={(e) => setMonto(e.target.value)} />
          <div className="space-y-1">
            <label className="text-xs font-black text-slate-500 uppercase ml-1">Motivo / Descripción *</label>
            <textarea 
              required value={motivo} onChange={(e) => setMotivo(e.target.value)} 
              placeholder={tipo === 'EGRESO' ? "Ej: Pago a proveedor, viáticos..." : "Ej: Cambio extra"}
              className="w-full border-2 border-slate-200 rounded-lg p-3 text-sm focus:border-orange-500 outline-none resize-none h-24"
            />
          </div>
          <Button type="submit" disabled={procesando || !monto || !motivo} className={`w-full h-12 text-white font-black ${tipo === 'EGRESO' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}>
            {procesando ? 'Registrando...' : 'Confirmar Operación'}
          </Button>
        </form>
      </div>
    </div>
  );
};