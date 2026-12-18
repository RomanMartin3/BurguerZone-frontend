import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMonto('');
    setMotivo('');
    setError(null);
  }, [isOpen, tipo]);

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

  if (!isOpen) return null;

  const isEgreso = tipo === 'EGRESO';

  const procesarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcesando(true);
    setError(null);
    try {
      await apiFetch('/cajas/actual/movimientos', {
        method: 'POST',
        body: JSON.stringify({
          monto: Number(monto),
          tipoMovimiento: tipo,
          motivo: motivo.trim(),
        }),
      });
      toast.success(isEgreso ? 'Retiro registrado' : 'Ingreso registrado');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al registrar movimiento';
      setError(msg);
      toast.error(msg);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full max-w-md bg-surface-card border flex flex-col ${
          isEgreso ? 'border-brand-danger' : 'border-brand-veggie'
        }`}
      >
        <div className="p-4 border-b border-surface-line bg-surface-base flex justify-between items-center">
          <h3
            className={`font-condensed font-bold text-2xl uppercase flex items-center gap-2 ${
              isEgreso ? 'text-brand-danger' : 'text-brand-veggie'
            }`}
          >
            {isEgreso ? (
              <>
                <ArrowDownCircle size={20} />
                <span>Retirar efectivo</span>
              </>
            ) : (
              <>
                <ArrowUpCircle size={20} />
                <span>Ingresar efectivo</span>
              </>
            )}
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

        <form onSubmit={(e) => void procesarMovimiento(e)} className="p-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 bg-surface-base border border-brand-danger text-brand-danger text-sm font-bold"
            >
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label
              htmlFor="mov-monto"
              className="block text-sm font-bold uppercase text-ink-secondary"
            >
              Monto ($) *
            </label>
            <input
              id="mov-monto"
              type="number"
              step="1"
              min="1"
              required
              autoFocus
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="Ej: 5000"
              className="w-full px-3 py-3 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-3xl text-right tabular-nums focus:outline-none focus:border-brand-cyan"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mov-motivo"
              className="block text-sm font-bold uppercase text-ink-secondary"
            >
              Motivo / Descripción *
            </label>
            <textarea
              id="mov-motivo"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={
                isEgreso ? 'Ej: Pago a proveedor, compra de hielo...' : 'Ej: Cambio extra'
              }
              className="w-full bg-surface-base border border-surface-line p-3 text-base text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan resize-none h-24"
            />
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
              disabled={procesando || !monto || !motivo.trim()}
              className={`flex-1 py-3 px-4 font-bold text-base uppercase disabled:opacity-50 ${
                isEgreso
                  ? 'bg-brand-danger text-ink-primary hover:opacity-90'
                  : 'bg-brand-orange text-surface-base hover:opacity-90'
              }`}
            >
              {procesando ? 'Registrando...' : 'Confirmar operación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
