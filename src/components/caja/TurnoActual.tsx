// src/components/caja/TurnoActual.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { useCaja, type SesionCaja } from '../../context/CajaContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { TicketCierre } from './TicketCierre';
import { ModalMovimiento } from './ModalMovimiento';
import { toast } from 'sonner';
import { Lock, AlertCircle, Wallet, ShieldCheck, Clock, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const TurnoActual = ({ requireAperturaMsg }: { requireAperturaMsg?: boolean }) => {
  const { cajaActual, setearCajaAbierta, cerrarCajaLocal } = useCaja();
  const navigate = useNavigate();

  const [monto, setMonto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketCierre, setTicketCierre] = useState<any | null>(null);

  // Estados del Modalnpm run build 
  
  const [isMovModalOpen, setIsMovModalOpen] = useState(false);
  const [tipoMov, setTipoMov] = useState<'EGRESO' | 'INGRESO'>('EGRESO');

  const formatearFecha = (fecha: any) => {
    try {
      if (!fecha) return '---';
      const d = Array.isArray(fecha) ? new Date(fecha[0], fecha[1]-1, fecha[2], fecha[3]||0, fecha[4]||0) : new Date(fecha);
      return isNaN(d.getTime()) ? '---' : format(d, "dd MMM yyyy - HH:mm 'hs'", {locale: es});
    } catch { return '---'; }
  };

  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);

  const procesarApertura = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true); setError(null);
    try {
      const sesion = await apiFetch<SesionCaja>('/cajas/abrir', { method: 'POST', body: JSON.stringify({ usuarioId: 0, negocioId: 0, montoInicial: Number(monto) }) });
      setearCajaAbierta(sesion);
      toast.success("Caja abierta. ¡Buen turno!");
      navigate('/pos');
    } catch (err: any) { setError(err.message || "Error al abrir."); } finally { setCargando(false); setMonto(''); }
  };

  const procesarCierre = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true); setError(null);
    try {
      const res = await apiFetch('/cajas/cerrar', { method: 'POST', body: JSON.stringify({ sesionId: cajaActual?.id, montoFinalInformado: Number(monto) }) });
      setTicketCierre(res);
      cerrarCajaLocal();
    } catch (err: any) { setError(err.message || "Error al cerrar."); } finally { setCargando(false); setMonto(''); }
  };

  if (ticketCierre) {
    return <TicketCierre ticket={ticketCierre} onNuevoTurno={() => setTicketCierre(null)} />;
  }

  if (cajaActual) {
    return (
      <div className="flex flex-col items-center justify-center animate-in fade-in duration-300 py-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex gap-2">
            <Button 
              onClick={() => { setTipoMov('EGRESO'); setIsMovModalOpen(true); }} 
              className="flex-1 bg-red-600 hover:bg-red-700 text-white border-none h-12 shadow-md font-black"
            >
              <ArrowDownCircle size={18} className="mr-2"/> Retirar Efectivo
            </Button>
            <Button 
              onClick={() => { setTipoMov('INGRESO'); setIsMovModalOpen(true); }} 
              className="flex-1 !bg-green-600 hover:bg-green-700 text-white border-none h-12 shadow-md font-black"
            >
              <ArrowUpCircle size={18} className="mr-2"/> Ingresar Efectivo
            </Button>
          </div>

          <Card className="p-6 border-slate-200 shadow-xl">
            <div className="mb-4 text-center">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Arqueo de Caja</h2>
              <p className="text-xs font-medium text-slate-500 mt-1">Cuente el dinero físico final y cierre el turno.</p>
            </div>
            {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg shadow-sm">{error}</div>}
            
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-6 flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 font-bold flex items-center gap-1.5"><Clock size={16}/> Apertura:</span>
                <span className="font-black text-slate-700">{formatearFecha(cajaActual.fechaApertura)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 font-bold flex items-center gap-1.5"><Wallet size={16}/> Fondo Inicial:</span>
                <span className="font-mono font-black text-slate-700 text-base">{formatDinero(cajaActual.montoInicial)}</span>
              </div>
            </div>

            <form onSubmit={procesarCierre} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Efectivo Físico Contado ($)</label>
                <Input type="number" step="0.01" required autoFocus value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej: 45500.00" className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 focus:bg-white border-2 border-slate-200 focus:border-orange-500" />
              </div>
              <Button type="submit" disabled={cargando || !monto} className="w-full h-14 text-lg bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20">
                <Lock size={20} />{cargando ? 'Procesando...' : 'Declarar y Cerrar Caja'}
              </Button>
            </form>
          </Card>
        </div>
        <ModalMovimiento isOpen={isMovModalOpen} onClose={() => setIsMovModalOpen(false)} tipo={tipoMov} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center animate-in fade-in duration-300 py-6">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="inline-flex bg-emerald-100 p-4 rounded-full mb-4 shadow-sm border border-emerald-200"><Wallet size={32} className="text-emerald-600" /></div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Apertura de Turno</h1>
          <p className="text-sm font-medium text-slate-500 mt-2">Declare el fondo de caja inicial para facturar.</p>
        </div>
        {requireAperturaMsg && <div className="mb-6 p-4 bg-orange-50 text-orange-800 text-sm font-bold rounded-lg flex items-center gap-3"><AlertCircle size={20}/><span>Debes abrir la caja antes de ingresar al POS.</span></div>}
        <Card className="p-6 border-slate-200 shadow-xl">
          {error && <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm font-bold rounded-lg">{error}</div>}
          <form onSubmit={procesarApertura} className="space-y-6">
            <Input type="number" min="0" step="0.01" required autoFocus value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej: 5000.00" className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 border-2 focus:border-emerald-500" />
            <Button type="submit" disabled={cargando || !monto} className="w-full h-14 text-lg bg-emerald-600 text-white"><ShieldCheck size={20} /> Confirmar Apertura</Button>
          </form>
        </Card>
      </div>
    </div>
  );
};