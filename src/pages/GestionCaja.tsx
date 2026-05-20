// src/pages/GestionCaja.tsx
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Wallet, History, Activity } from 'lucide-react';
import { TurnoActual } from '../components/caja/TurnoActual';
import { HistorialCajas } from '../components/caja/HistorialCajas';

export const GestionCaja = () => {
  const location = useLocation();
  const requireAperturaMsg = location.state?.requireApertura;
  const [activeTab, setActiveTab] = useState<'actual' | 'historial'>('actual');

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-in fade-in duration-300">
      <div className="mb-2 shrink-0">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Wallet size={28} className="text-orange-600" /> Control de Caja
        </h1>
        <p className="text-sm font-medium text-slate-500 mt-1 mb-4">Gestione la apertura, arqueo y auditoría de la caja registradora.</p>
        
        <div className="flex gap-4 border-b border-slate-200">
          <button 
            onClick={() => setActiveTab('actual')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'actual' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Activity size={18} /> Turno Actual
          </button>
          <button 
            onClick={() => setActiveTab('historial')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'historial' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <History size={18} /> Historial de Turnos
          </button>
        </div>
      </div>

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