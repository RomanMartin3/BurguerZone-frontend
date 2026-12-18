import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useCaja, type SesionCaja } from '../../context/CajaContext';
import { TicketCierre, type TicketCierreData } from './TicketCierre';
import { ModalMovimiento } from './ModalMovimiento';
import { toast } from 'sonner';
import {
  Lock,
  AlertCircle,
  Wallet,
  ShieldCheck,
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatPrice } from '../../utils/formatters';

export const TurnoActual = ({ requireAperturaMsg }: { requireAperturaMsg?: boolean }) => {
  const { cajaActual, setearCajaAbierta, cerrarCajaLocal } = useCaja();
  const navigate = useNavigate();

  const [monto, setMonto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketCierre, setTicketCierre] = useState<TicketCierreData | null>(null);

  const [isMovModalOpen, setIsMovModalOpen] = useState(false);
  const [tipoMov, setTipoMov] = useState<'EGRESO' | 'INGRESO'>('EGRESO');

  const formatearFecha = (fecha: string | number[] | undefined) => {
    try {
      if (!fecha) return '---';
      const d = Array.isArray(fecha)
        ? new Date(fecha[0], fecha[1] - 1, fecha[2], fecha[3] || 0, fecha[4] || 0)
        : new Date(fecha);
      return Number.isNaN(d.getTime())
        ? '---'
        : format(d, "dd MMM yyyy - HH:mm 'hs'", { locale: es });
    } catch {
      return '---';
    }
  };

  const procesarApertura = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const sesion = await apiFetch<SesionCaja>('/cajas/abrir', {
        method: 'POST',
        body: JSON.stringify({ usuarioId: 0, negocioId: 0, montoInicial: Number(monto) }),
      });
      setearCajaAbierta(sesion);
      toast.success('Caja abierta correctamente.');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir la caja.');
    } finally {
      setCargando(false);
      setMonto('');
    }
  };

  const procesarCierre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cajaActual) return;
    setCargando(true);
    setError(null);
    try {
      const res = await apiFetch<TicketCierreData>('/cajas/cerrar', {
        method: 'POST',
        body: JSON.stringify({ sesionId: cajaActual.id, montoFinalInformado: Number(monto) }),
      });
      setTicketCierre(res);
      cerrarCajaLocal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cerrar la caja.');
    } finally {
      setCargando(false);
      setMonto('');
    }
  };

  if (ticketCierre) {
    return <TicketCierre ticket={ticketCierre} onNuevoTurno={() => setTicketCierre(null)} />;
  }

  if (cajaActual) {
    return (
      <div className="flex flex-col items-center py-4">
        <div className="w-full max-w-lg space-y-4">
          {/* Movimientos rápidos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTipoMov('EGRESO');
                setIsMovModalOpen(true);
              }}
              className="py-3 px-4 border border-brand-danger bg-surface-card text-brand-danger font-bold text-base flex items-center justify-center gap-2 hover:bg-brand-danger hover:text-ink-primary"
            >
              <ArrowDownCircle size={18} />
              <span>Retirar efectivo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTipoMov('INGRESO');
                setIsMovModalOpen(true);
              }}
              className="py-3 px-4 border border-brand-veggie bg-surface-card text-brand-veggie font-bold text-base flex items-center justify-center gap-2 hover:bg-brand-veggie/15"
            >
              <ArrowUpCircle size={18} />
              <span>Ingresar efectivo</span>
            </button>
          </div>

          {/* Arqueo de cierre */}
          <section className="bg-surface-card border border-surface-line p-6 space-y-5">
            <div className="border-b border-surface-line pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
                  Arqueo y cierre de caja
                </h2>
                <p className="text-sm text-ink-secondary mt-0.5">
                  Contá el efectivo físico disponible y cerrá el turno.
                </p>
              </div>
              <span className="px-2.5 py-1 text-xs font-bold uppercase border border-brand-veggie text-brand-veggie shrink-0">
                Turno abierto
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 bg-surface-base border border-brand-danger text-brand-danger text-sm font-bold"
              >
                {error}
              </div>
            )}

            <div className="bg-surface-base border border-surface-line p-4 space-y-2.5">
              <div className="flex items-center justify-between text-base">
                <span className="text-ink-secondary font-semibold flex items-center gap-2">
                  <Clock size={16} />
                  <span>Apertura</span>
                </span>
                <span className="font-bold text-ink-primary tabular-nums">
                  {formatearFecha(cajaActual.fechaApertura)}
                </span>
              </div>
              <div className="flex items-center justify-between text-base">
                <span className="text-ink-secondary font-semibold flex items-center gap-2">
                  <Wallet size={16} />
                  <span>Fondo inicial</span>
                </span>
                <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
                  {formatPrice(cajaActual.montoInicial)}
                </span>
              </div>
            </div>

            <form onSubmit={(e) => void procesarCierre(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="monto-cierre"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  Efectivo físico contado ($)
                </label>
                <input
                  id="monto-cierre"
                  type="number"
                  step="1"
                  min="0"
                  required
                  autoFocus
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  placeholder="Ej: 45500"
                  className="w-full py-4 px-4 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-4xl text-right tabular-nums placeholder:text-ink-secondary/50 focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <button
                type="submit"
                disabled={cargando || !monto}
                className="w-full py-3.5 px-4 bg-brand-danger text-ink-primary font-condensed font-bold text-2xl uppercase tracking-wide flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
              >
                <Lock size={20} />
                <span>{cargando ? 'Cerrando caja...' : 'Declarar y cerrar caja'}</span>
              </button>
            </form>
          </section>
        </div>

        <ModalMovimiento
          isOpen={isMovModalOpen}
          onClose={() => setIsMovModalOpen(false)}
          tipo={tipoMov}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center py-6">
      <div className="w-full max-w-lg space-y-4">
        {requireAperturaMsg && (
          <div
            role="alert"
            className="p-3 bg-surface-card border border-brand-orange text-brand-orange text-base font-bold flex items-center gap-2.5"
          >
            <AlertCircle size={20} className="shrink-0" />
            <span>Abrí la caja antes de registrar cobros en el turno.</span>
          </div>
        )}

        <section className="bg-surface-card border border-surface-line p-6 space-y-5">
          <div className="border-b border-surface-line pb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-condensed font-bold text-3xl uppercase text-ink-primary">
                Apertura de turno
              </h2>
              <p className="text-base text-ink-secondary mt-1">
                Declará el fondo inicial en efectivo para comenzar a cobrar.
              </p>
            </div>
            <Wallet size={28} className="text-brand-veggie shrink-0" />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 bg-surface-base border border-brand-danger text-brand-danger text-sm font-bold"
            >
              {error}
            </div>
          )}

          <form onSubmit={(e) => void procesarApertura(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="monto-apertura"
                className="block text-sm font-bold uppercase text-ink-secondary"
              >
                Fondo inicial ($)
              </label>
              <input
                id="monto-apertura"
                type="number"
                min="0"
                step="1"
                required
                autoFocus
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="Ej: 15000"
                className="w-full py-4 px-4 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-4xl text-right tabular-nums placeholder:text-ink-secondary/50 focus:outline-none focus:border-brand-cyan"
              />
            </div>

            <button
              type="submit"
              disabled={cargando || !monto}
              className="w-full py-3.5 px-4 bg-brand-orange text-surface-base font-condensed font-bold text-2xl uppercase tracking-wide flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              <ShieldCheck size={20} />
              <span>{cargando ? 'Abriendo turno...' : 'Confirmar apertura'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
