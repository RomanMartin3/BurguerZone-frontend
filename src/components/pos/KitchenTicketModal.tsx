import { useEffect, useState } from 'react';
import { Printer, X, AlertCircle } from 'lucide-react';
import type { KitchenPrintPayload, TicketBannerType } from '../../types/pos';
import { printKitchenTicket80mm } from '../../utils/thermalPrinter';

interface KitchenTicketModalProps {
  payload: KitchenPrintPayload | null;
  initialBanner?: TicketBannerType;
  onClose: () => void;
  onPrintResult?: (orderId: number, success: boolean, banner: TicketBannerType) => void;
}

const BANNER_OPTIONS: { value: TicketBannerType; label: string }[] = [
  { value: null, label: 'Normal' },
  { value: 'REIMPRESIÓN', label: 'REIMPRESIÓN' },
  { value: 'CAMBIO', label: 'CAMBIO' },
  { value: 'ANULADO', label: 'ANULADO' },
];

export const KitchenTicketModal = ({
  payload,
  initialBanner,
  onClose,
  onPrintResult,
}: KitchenTicketModalProps) => {
  const [selectedBanner, setSelectedBanner] = useState<TicketBannerType>(null);
  const [printError, setPrintError] = useState<string | null>(null);

  useEffect(() => {
    if (!payload) return;
    const resolved: TicketBannerType =
      initialBanner !== undefined
        ? initialBanner
        : payload.headerBanner === 'CAMBIO' ||
          payload.headerBanner === 'ANULADO' ||
          payload.headerBanner === 'REIMPRESIÓN'
        ? payload.headerBanner
        : null;
    setSelectedBanner(resolved);
    setPrintError(null);
  }, [payload, initialBanner]);

  useEffect(() => {
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  if (!payload) return null;

  const hora = new Date(payload.createdAt).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleSendToPrinter = () => {
    setPrintError(null);
    const result = printKitchenTicket80mm(payload, selectedBanner);
    if (!result.printed) {
      setPrintError(
        result.errorMessage ?? `No se imprimió la comanda ${payload.orderNumber}`
      );
      onPrintResult?.(payload.orderId, false, selectedBanner);
      return;
    }
    onPrintResult?.(payload.orderId, true, selectedBanner);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Comanda de cocina ${payload.orderNumber}`}
        className="w-full max-w-md bg-surface-card border border-surface-line flex flex-col max-h-[92vh]"
      >
        {/* Encabezado del modal */}
        <div className="flex items-center justify-between p-4 border-b border-surface-line shrink-0">
          <div>
            <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
              Comanda de cocina · 80 mm
            </h2>
            <p className="text-sm text-ink-secondary">
              Sin precios, sin logo ni frases de cortesía
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 border border-surface-line text-ink-secondary hover:text-ink-primary"
            aria-label="Cerrar comanda"
          >
            <X size={18} />
          </button>
        </div>

        {/* Selector de encabezado de comanda (Normal / REIMPRESIÓN / CAMBIO / ANULADO) */}
        <div className="px-4 py-3 border-b border-surface-line bg-surface-base shrink-0">
          <span className="block text-sm font-bold uppercase text-ink-secondary mb-2">
            Encabezado de impresión
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {BANNER_OPTIONS.map((opt) => {
              const active = selectedBanner === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSelectedBanner(opt.value)}
                  className={`py-1.5 px-2 border text-sm font-bold text-center ${
                    active
                      ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                      : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Aviso explícito si falló la impresión */}
        {printError && (
          <div
            role="alert"
            className="px-4 py-2.5 bg-surface-base border-b border-brand-danger flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 text-brand-danger text-sm font-bold">
              <AlertCircle size={16} />
              <span>{printError}</span>
            </div>
            <button
              type="button"
              onClick={handleSendToPrinter}
              className="px-2.5 py-1 border border-brand-danger text-brand-danger text-sm font-bold hover:bg-brand-danger hover:text-ink-primary"
            >
              Reimprimir
            </button>
          </div>
        )}

        {/* Vista previa plana en blanco y negro de 80 mm */}
        <div className="p-4 overflow-y-auto flex-1">
          <div className="bg-ink-primary text-surface-base p-4 font-mono border border-surface-line mx-auto max-w-[320px]">
            {selectedBanner && (
              <div className="text-center font-bold text-2xl tracking-wider border-2 border-surface-base py-1 mb-3">
                *** {selectedBanner} ***
              </div>
            )}

            {/* Número y modalidad en letra doble */}
            <div className="flex items-baseline justify-between border-b-2 border-surface-base pb-2 mb-3">
              <span className="font-condensed font-bold text-4xl tabular-nums leading-none">
                #{payload.orderNumber}
              </span>
              <span className="font-condensed font-bold text-3xl uppercase leading-none">
                {payload.modality}
              </span>
            </div>

            <div className="border-b border-dashed border-surface-base pb-2 mb-3 text-base">
              <div>Hora: {hora}</div>
              {payload.customerName && (
                <div>
                  Cliente: <strong>{payload.customerName}</strong>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {payload.items.map((item, idx) => (
                <div key={`${item.itemName}-${idx}`}>
                  <div className="font-condensed font-bold text-2xl leading-tight">
                    {item.quantity}x {item.itemName}
                  </div>
                  {item.modifiers.length > 0 && (
                    <ul className="pl-5 mt-1 space-y-0.5 text-base font-bold">
                      {item.modifiers.map((mod, mIdx) => (
                        <li key={`${mod}-${mIdx}`}>{mod}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {payload.kitchenNotes && payload.kitchenNotes.trim().length > 0 && (
              <div className="mt-4 pt-2 border-t-2 border-surface-base text-base font-bold">
                NOTA: {payload.kitchenNotes}
              </div>
            )}
          </div>
        </div>

        {/* Acciones */}
        <div className="p-4 border-t border-surface-line flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 border border-surface-line bg-surface-base text-ink-primary font-semibold text-base"
          >
            Cerrar <span className="text-ink-secondary text-sm">[Esc]</span>
          </button>
          <button
            type="button"
            onClick={handleSendToPrinter}
            className="px-4 py-2.5 bg-brand-orange text-surface-base font-bold text-base flex items-center gap-2 hover:opacity-90"
          >
            <Printer size={18} />
            <span>
              {selectedBanner ? `Imprimir (${selectedBanner})` : 'Imprimir comanda'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
