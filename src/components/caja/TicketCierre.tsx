import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

interface TicketCierreProps {
  ticket: any;
  onNuevoTurno: () => void;
}

export const TicketCierre = ({ ticket, onNuevoTurno }: TicketCierreProps) => {
  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);
  const diferencia = ticket.diferencia;
  const esPerfecto = diferencia === 0;

  return (
    <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-300 py-6">
      <Card className="w-full max-w-md p-8 border-slate-200 shadow-2xl flex flex-col items-center text-center">
        <div className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center mb-4 shadow-inner">
          <CheckCircle2 size={32} strokeWidth={3} />
        </div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Turno Finalizado</h2>
        <p className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-widest">Sesión #{ticket.sesionId}</p>

        <div className="w-full space-y-2 bg-slate-50 p-5 rounded-lg border border-slate-200 mb-8 text-left shadow-sm">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 font-bold">Fondo Inicial:</span>
            <span className="font-mono font-bold text-slate-700">{formatDinero(ticket.montoInicial)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500 font-bold">Cobros Efectivo:</span>
            <span className="font-mono font-bold text-slate-700">+ {formatDinero(ticket.totalVentasEfectivo)}</span>
          </div>
          {ticket.totalIngresosExtras > 0 && (
            <div className="flex justify-between text-sm text-green-700">
              <span className="font-bold">Ingresos Manuales:</span>
              <span className="font-mono font-bold">+ {formatDinero(ticket.totalIngresosExtras)}</span>
            </div>
          )}
          {ticket.totalEgresos > 0 && (
            <div className="flex justify-between text-sm text-red-600">
              <span className="font-bold">Retiros (Egresos):</span>
              <span className="font-mono font-bold">- {formatDinero(ticket.totalEgresos)}</span>
            </div>
          )}
          <div className="border-t border-slate-300 my-3 pt-3 flex justify-between items-end">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Sistema Esperaba</span>
            <span className="font-mono font-black text-lg text-slate-900">{formatDinero(ticket.montoEsperado)}</span>
          </div>
          <div className="flex justify-between items-end bg-white p-2 rounded border border-slate-200 mt-2">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Usted Declaró</span>
            <span className="font-mono font-black text-lg text-slate-900">{formatDinero(ticket.montoFinalInformado)}</span>
          </div>
          <div className="mt-4 pt-4 border-t-2 border-dashed border-slate-300 flex justify-between items-center">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Resultado</span>
            {esPerfecto && <span className="px-3 py-1 bg-green-100 text-green-700 font-black text-xs rounded uppercase border border-green-200">Caja Cuadrada</span>}
            {diferencia < 0 && (
              <div className="text-right">
                <span className="px-2 py-1 bg-red-100 text-red-700 font-black text-[10px] rounded uppercase mr-2 border border-red-200">Faltante</span>
                <span className="text-xl font-black font-mono text-red-600">-{formatDinero(Math.abs(diferencia))}</span>
              </div>
            )}
            {diferencia > 0 && (
              <div className="text-right">
                <span className="px-2 py-1 bg-blue-100 text-blue-700 font-black text-[10px] rounded uppercase mr-2 border border-blue-200">Sobrante</span>
                <span className="text-xl font-black font-mono text-blue-600">+{formatDinero(Math.abs(diferencia))}</span>
              </div>
            )}
          </div>
        </div>
        <Button onClick={onNuevoTurno} className="w-full h-12 bg-slate-900 text-white">
          Nuevo Turno <ArrowRight size={16} className="ml-2"/>
        </Button>
      </Card>
    </div>
  );
};