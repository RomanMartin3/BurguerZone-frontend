import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCaja } from '../context/CajaContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Lock, AlertCircle, CheckCircle2, DollarSign, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const CierreCaja = () => {
  const { cajaActual, cerrarCajaLocal } = useCaja();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [montoFisico, setMontoFisico] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guardamos el resultado detallado que nos manda el backend ahora
  const [ticketCierre, setTicketCierre] = useState<any | null>(null);

  if (!cajaActual && !ticketCierre) {
    return (
      <div className="h-full flex items-center justify-center">
        <h2 className="text-xl font-bold text-slate-400">No hay un turno de caja activo.</h2>
      </div>
    );
  }

  const handleArqueo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cajaActual || isNaN(Number(montoFisico))) return;

    setCargando(true);
    setError(null);

    try {
      const response = await apiFetch('/cajas/cerrar', {
        method: 'POST',
        body: JSON.stringify({
          sesionId: cajaActual.id,
          montoFinalInformado: Number(montoFisico)
        })
      });

      setTicketCierre(response);
      cerrarCajaLocal(); // Desvincula la caja en memoria
    } catch (err: any) {
      setError(err.message || "Error al procesar el cierre de caja.");
    } finally {
      setCargando(false);
    }
  };

  const salirDelSistema = () => {
    navigate('/dashboard'); 
  };

  const cerrarSesionTotal = () => {
    logout();
    navigate('/login');
  };

  // --- VISTA 1: TICKET DE RESULTADO (Detallado) ---
  if (ticketCierre) {
    const diferencia = ticketCierre.diferencia;
    const esFaltante = diferencia < 0;
    const esSobrante = diferencia > 0;
    const esPerfecto = diferencia === 0;

    return (
      <div className="h-full flex flex-col items-center justify-center animate-in zoom-in-95 duration-300">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-2xl flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center mb-4 shadow-inner">
            <CheckCircle2 size={32} strokeWidth={3} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Turno Finalizado</h2>
          <p className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-widest">
            Sesi n #{ticketCierre.sesionId}
          </p>

          <div className="w-full space-y-2 bg-slate-50 p-5 rounded-lg border border-slate-200 mb-8 text-left">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500 font-bold">Fondo Inicial (Apertura):</span>
              <span className="font-mono text-slate-700">${ticketCierre.montoInicial.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500 font-bold">Ventas en Efectivo:</span>
              <span className="font-mono text-slate-700">+ ${ticketCierre.totalVentasEfectivo.toFixed(2)}</span>
            </div>
            
            <div className="border-t border-slate-300 my-3 pt-3 flex justify-between items-end">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Sistema Esperaba</span>
              <span className="font-mono font-black text-lg text-slate-900">${ticketCierre.montoEsperado.toFixed(2)}</span>
            </div>

            <div className="flex justify-between items-end bg-white p-2 rounded border border-slate-200 mt-2">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Usted Declar </span>
              <span className="font-mono font-black text-lg text-slate-900">${ticketCierre.montoFinalInformado.toFixed(2)}</span>
            </div>

            <div className="mt-4 pt-4 border-t-2 border-dashed border-slate-300 flex justify-between items-center">
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Resultado</span>
              
              {esPerfecto && <span className="px-3 py-1 bg-green-100 text-green-700 font-black text-xs rounded uppercase">Caja Cuadrada Exacta</span>}
              
              {esFaltante && (
                <div className="text-right">
                  <span className="px-2 py-1 bg-red-100 text-red-700 font-black text-[10px] rounded uppercase mr-2">Faltante</span>
                  <span className="text-xl font-black font-mono text-red-600">-${Math.abs(diferencia).toFixed(2)}</span>
                </div>
              )}
              
              {esSobrante && (
                <div className="text-right">
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 font-black text-[10px] rounded uppercase mr-2">Sobrante</span>
                  <span className="text-xl font-black font-mono text-blue-600">+${Math.abs(diferencia).toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="w-full flex gap-3">
             <Button onClick={salirDelSistema} variant="secondary" className="flex-1 h-12">
              Ver Reportes
            </Button>
            <Button onClick={cerrarSesionTotal} className="flex-1 h-12 bg-slate-900 hover:bg-slate-800 text-white">
              <LogOut size={18} />
              Cerrar Sesión
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // --- VISTA 2: FORMULARIO DE CONTEO (Cierre Ciego) ---
  return (
    <div className="h-full flex flex-col items-center justify-center animate-in fade-in duration-300">
      <div className="w-full max-w-md">
        
        <div className="mb-6 text-center">
          <div className="inline-flex bg-slate-200 p-3 rounded-full mb-4">
            <DollarSign size={28} className="text-slate-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Arqueo de Caja</h1>
          <p className="text-sm font-medium text-slate-500 mt-2">
            Cuente el dinero f sico en el caj n e ingrese el total exacto para finalizar su turno.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Card className="p-6 border-slate-200 shadow-xl">
          <form onSubmit={handleArqueo} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                Efectivo F sico Contado ($)
              </label>
              <Input
                type="number"
                step="0.01"
                required
                value={montoFisico}
                onChange={(e) => setMontoFisico(e.target.value)}
                placeholder="0.00"
                className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 focus:bg-white border-2 border-slate-200 focus:border-orange-500"
                autoFocus
              />
            </div>

            <Button 
              type="submit" 
              disabled={cargando || !montoFisico} 
              className="w-full h-14 text-lg bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-500/30"
            >
              <Lock size={20} />
              {cargando ? 'Calculando Arqueo...' : 'Declarar y Cerrar Caja'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default CierreCaja;