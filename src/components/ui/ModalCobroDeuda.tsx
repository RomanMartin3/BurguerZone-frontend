import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Banknote, X, DollarSign, ArrowLeftRight } from 'lucide-react';
import { toast } from 'sonner';
import { formatPrice } from '../../utils/formatters';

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

export default function ModalCobroDeuda({
  isOpen,
  onClose,
  cliente,
  onPagoExitoso,
}: ModalCobroDeudaProps) {
  const [montoPago, setMontoPago] = useState('');
  const [medioPago, setMedioPago] = useState<'EFECTIVO' | 'MERCADOPAGO'>('EFECTIVO');
  const [procesandoPago, setProcesandoPago] = useState(false);

  useEffect(() => {
    if (isOpen && cliente) {
      setMontoPago(String(cliente.saldoDeuda));
      setMedioPago('EFECTIVO');
    }
  }, [isOpen, cliente]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !cliente) return null;

  const handlePagoDeuda = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcesandoPago(true);

    try {
      await apiFetch(`/clientes/${cliente.id}/pagar-deuda`, {
        method: 'POST',
        body: JSON.stringify({
          monto: Number(montoPago),
          medioPago,
        }),
      });
      toast.success('Pago registrado e impactado en caja');
      onPagoExitoso();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al procesar el pago');
    } finally {
      setProcesandoPago(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-surface-card border border-surface-line w-full max-w-md flex flex-col"
      >
        <div className="p-4 border-b border-surface-line bg-surface-base flex justify-between items-center">
          <h3 className="font-condensed font-bold text-2xl uppercase text-ink-primary flex items-center gap-2">
            <Banknote size={20} className="text-brand-veggie" />
            <span>Cobrar deuda</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handlePagoDeuda(e)} className="p-5 space-y-4">
          <div className="bg-surface-base p-4 border border-surface-line text-center">
            <p className="text-xs font-bold text-ink-secondary uppercase">Cliente</p>
            <p className="font-condensed font-bold text-2xl text-ink-primary uppercase mt-0.5">
              {cliente.nombre}
            </p>
            <div className="mt-2 text-sm text-ink-secondary">
              Deuda actual:{' '}
              <span className="font-condensed font-bold text-xl text-brand-danger tabular-nums">
                {formatPrice(cliente.saldoDeuda)}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="pago-deuda-monto"
              className="block text-sm font-bold uppercase text-ink-secondary"
            >
              Monto a cobrar ($)
            </label>
            <input
              id="pago-deuda-monto"
              type="number"
              step="1"
              min="1"
              max={cliente.saldoDeuda}
              value={montoPago}
              onChange={(e) => setMontoPago(e.target.value)}
              required
              className="w-full px-3 py-3 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-3xl text-right tabular-nums focus:outline-none focus:border-brand-cyan"
            />
          </div>

          <div>
            <span className="block text-sm font-bold text-ink-secondary uppercase mb-2">
              Medio de pago
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMedioPago('EFECTIVO')}
                className={`py-2.5 px-3 border-2 font-bold text-base flex items-center justify-center gap-2 ${
                  medioPago === 'EFECTIVO'
                    ? 'border-payment-cash bg-payment-cash text-surface-base'
                    : 'border-payment-cash/60 bg-surface-base text-payment-cash hover:bg-payment-cash/15'
                }`}
              >
                <DollarSign size={18} />
                <span>Efectivo</span>
              </button>
              <button
                type="button"
                onClick={() => setMedioPago('MERCADOPAGO')}
                className={`py-2.5 px-3 border-2 font-bold text-base flex items-center justify-center gap-2 ${
                  medioPago === 'MERCADOPAGO'
                    ? 'border-payment-transfer bg-payment-transfer text-surface-base'
                    : 'border-payment-transfer/60 bg-surface-base text-payment-transfer hover:bg-payment-transfer/15'
                }`}
              >
                <ArrowLeftRight size={18} />
                <span>Transferencia</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-surface-line flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                procesandoPago || Number(montoPago) <= 0 || Number(montoPago) > cliente.saldoDeuda
              }
              className="flex-1 py-3 px-4 bg-brand-orange text-surface-base font-condensed font-bold text-xl uppercase hover:opacity-90 disabled:opacity-50"
            >
              {procesandoPago ? 'Procesando...' : 'Confirmar cobro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
