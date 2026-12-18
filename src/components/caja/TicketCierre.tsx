import { CheckCircle2, ArrowRight } from 'lucide-react';
import { formatPrice } from '../../utils/formatters';

export interface TicketCierreData {
  sesionId: number;
  montoInicial: number;
  totalVentasEfectivo: number;
  totalIngresosExtras: number;
  totalEgresos: number;
  montoEsperado: number;
  montoFinalInformado: number;
  diferencia: number;
}

interface TicketCierreProps {
  ticket: TicketCierreData;
  onNuevoTurno: () => void;
}

export const TicketCierre = ({ ticket, onNuevoTurno }: TicketCierreProps) => {
  const diferencia = Number(ticket.diferencia || 0);
  const esPerfecto = diferencia === 0;

  return (
    <div className="flex flex-col items-center py-6">
      <section className="w-full max-w-md bg-surface-card border border-surface-line p-6 space-y-5">
        <div className="flex flex-col items-center text-center border-b border-surface-line pb-4">
          <CheckCircle2 size={36} className="text-brand-veggie mb-2" />
          <h2 className="font-condensed font-bold text-3xl uppercase text-ink-primary">
            Turno finalizado
          </h2>
          <p className="text-sm font-bold text-ink-secondary uppercase tracking-wider mt-1">
            Sesión #{ticket.sesionId}
          </p>
        </div>

        <div className="bg-surface-base border border-surface-line p-4 space-y-2.5 text-base">
          <div className="flex justify-between">
            <span className="text-ink-secondary font-semibold">Fondo inicial</span>
            <span className="font-condensed font-bold text-xl text-ink-primary tabular-nums">
              {formatPrice(ticket.montoInicial)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-secondary font-semibold">Cobros efectivo</span>
            <span className="font-condensed font-bold text-xl text-ink-primary tabular-nums">
              + {formatPrice(ticket.totalVentasEfectivo)}
            </span>
          </div>
          {ticket.totalIngresosExtras > 0 && (
            <div className="flex justify-between text-brand-veggie">
              <span className="font-semibold">Ingresos manuales</span>
              <span className="font-condensed font-bold text-xl tabular-nums">
                + {formatPrice(ticket.totalIngresosExtras)}
              </span>
            </div>
          )}
          {ticket.totalEgresos > 0 && (
            <div className="flex justify-between text-brand-danger">
              <span className="font-semibold">Retiros (egresos)</span>
              <span className="font-condensed font-bold text-xl tabular-nums">
                - {formatPrice(ticket.totalEgresos)}
              </span>
            </div>
          )}

          <div className="border-t border-surface-line pt-3 flex justify-between items-baseline">
            <span className="text-sm font-bold uppercase text-ink-secondary">
              Sistema esperaba
            </span>
            <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
              {formatPrice(ticket.montoEsperado)}
            </span>
          </div>

          <div className="flex justify-between items-baseline bg-surface-card border border-surface-line p-2.5">
            <span className="text-sm font-bold uppercase text-ink-secondary">
              Declarado
            </span>
            <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
              {formatPrice(ticket.montoFinalInformado)}
            </span>
          </div>

          <div className="pt-3 border-t border-surface-line flex justify-between items-center">
            <span className="text-sm font-bold uppercase text-ink-secondary">Resultado</span>
            {esPerfecto && (
              <span className="px-2.5 py-1 border border-brand-veggie text-brand-veggie font-bold text-sm uppercase">
                Caja cuadrada
              </span>
            )}
            {diferencia < 0 && (
              <span className="px-2.5 py-1 border border-brand-danger text-brand-danger font-bold text-sm uppercase tabular-nums">
                Faltante -{formatPrice(Math.abs(diferencia))}
              </span>
            )}
            {diferencia > 0 && (
              <span className="px-2.5 py-1 border border-brand-cyan text-brand-cyan font-bold text-sm uppercase tabular-nums">
                Sobrante +{formatPrice(diferencia)}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onNuevoTurno}
          className="w-full py-3.5 px-4 bg-brand-orange text-surface-base font-condensed font-bold text-2xl uppercase tracking-wide flex items-center justify-center gap-2 hover:opacity-90"
        >
          <span>Abrir nuevo turno</span>
          <ArrowRight size={20} />
        </button>
      </section>
    </div>
  );
};
