import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { History, Activity } from 'lucide-react';
import { TurnoActual } from '../components/caja/TurnoActual';
import { HistorialCajas } from '../components/caja/HistorialCajas';

interface CajaLocationState {
  requireApertura?: boolean;
}

export const GestionCaja = () => {
  const location = useLocation();
  const state = location.state as CajaLocationState | null;
  const requireAperturaMsg = state?.requireApertura;
  const [activeTab, setActiveTab] = useState<'actual' | 'historial'>('actual');

  return (
    <div className="h-full flex flex-col bg-surface-base text-ink-primary gap-4 overflow-hidden">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-surface-line pb-4 shrink-0">
        <div>
          <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
            Control de Caja
          </h1>
          <p className="text-base text-ink-secondary">
            Apertura de turno, retiros/ingresos, arqueo y auditoría de cierres.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('actual')}
            className={`px-4 py-2.5 border font-bold text-base flex items-center gap-2 ${
              activeTab === 'actual'
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            <Activity size={18} />
            <span>Turno actual</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('historial')}
            className={`px-4 py-2.5 border font-bold text-base flex items-center gap-2 ${
              activeTab === 'historial'
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            <History size={18} />
            <span>Historial de turnos</span>
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeTab === 'actual' ? (
          <TurnoActual requireAperturaMsg={requireAperturaMsg} />
        ) : (
          <HistorialCajas />
        )}
      </div>
    </div>
  );
};
