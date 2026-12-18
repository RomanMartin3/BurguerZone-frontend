import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
}

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
}: ConfirmModalProps) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="bg-surface-card border border-brand-danger w-full max-w-md flex flex-col"
      >
        <div className="p-4 flex items-start justify-between gap-3 border-b border-surface-line">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-brand-danger shrink-0 mt-0.5" size={22} />
            <div>
              <h2
                id="confirm-modal-title"
                className="font-condensed font-bold text-2xl text-ink-primary leading-tight"
              >
                {titulo}
              </h2>
              <p className="text-base text-ink-secondary mt-2 leading-snug">{mensaje}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
            aria-label="Cerrar confirmación"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 border border-surface-line bg-surface-base text-ink-primary font-bold text-base hover:border-ink-secondary"
          >
            Cancelar <span className="text-ink-secondary text-sm">[Esc]</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-3 px-4 bg-brand-danger text-ink-primary font-bold text-base hover:opacity-90"
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
};
