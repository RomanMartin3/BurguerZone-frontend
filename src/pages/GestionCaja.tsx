import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCaja, type SesionCaja } from '../context/CajaContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Lock, AlertCircle, CheckCircle2, DollarSign, Wallet, ShieldCheck, Clock, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const GestionCaja = () => {
  const { cajaActual, setearCajaAbierta, cerrarCajaLocal } = useCaja();
  const navigate = useNavigate();
  const location = useLocation();
  
  const requireAperturaMsg = location.state?.requireApertura;

  const [monto, setMonto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketCierre, setTicketCierre] = useState<any | null>(null);

  useEffect(() => { setMonto(''); setError(null); }, [cajaActual, ticketCierre]);

  // --- UTILERÍAS BLINDADAS (Evitan que React crashee) ---
  const formatearFechaSegura = (fecha: any) => {
    try {
        if (!fecha) return 'Turno actual';
        // Si Java manda la fecha como Array [Año, Mes, Día, Hora, Minuto]
        if (Array.isArray(fecha)) {
           const d = new Date(fecha[0], fecha[1]-1, fecha[2], fecha[3]||0, fecha[4]||0);
           return format(d, "HH:mm 'hs' - dd MMM", {locale: es});
        }
        // Si la manda como String
        const dateObj = new Date(fecha);
        if (isNaN(dateObj.getTime())) return 'Recientemente';
        return format(dateObj, "HH:mm 'hs' - dd MMM", {locale: es});
    } catch (e) {
        return 'Recientemente';
    }
  };

  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);

  // --- LÓGICA DE NEGOCIO ---
  const procesarApertura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(Number(monto))) return;
    setCargando(true); setError(null);

    try {
      const sesionCaja = await apiFetch<SesionCaja>('/cajas/abrir', {
        method: 'POST',
        body: JSON.stringify({ usuarioId: 0, negocioId: 0, montoInicial: Number(monto) })
      });
      setearCajaAbierta(sesionCaja);
      
      // UX PRO: Al abrir la caja exitosamente, te mandamos directo a vender
      navigate('/pos');

    } catch (err: any) {
      setError(err.message || "Error al abrir la caja.");
    } finally {
      setCargando(false);
    }
  };

  const procesarCierre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cajaActual || isNaN(Number(monto))) return;
    setCargando(true); setError(null);

    try {
      const response = await apiFetch('/cajas/cerrar', {
        method: 'POST',
        body: JSON.stringify({ sesionId: cajaActual.id, montoFinalInformado: Number(monto) })
      });
      setTicketCierre(response);
      cerrarCajaLocal(); 
    } catch (err: any) {
      setError(err.message || "Error al procesar el arqueo.");
    } finally {
      setCargando(false);
    }
  };


  // ---------------------------------------------------------------------------
  // VISTA 1: TICKET DE RESULTADO DE CIERRE
  // ---------------------------------------------------------------------------
  if (ticketCierre) {
    const diferencia = ticketCierre.diferencia;
    const esFaltante = diferencia < 0;
    const esSobrante = diferencia > 0;
    const esPerfecto = diferencia === 0;

    return (
      <div className="h-full flex flex-col items-center justify-center animate-in zoom-in-95 duration-300 pb-10">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-2xl flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-slate-900 text-white rounded-full flex items-center justify-center mb-4 shadow-inner">
            <CheckCircle2 size={32} strokeWidth={3} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Turno Finalizado</h2>
          <p className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-widest">Sesión #{ticketCierre.sesionId}</p>

          <div className="w-full space-y-2 bg-slate-50 p-5 rounded-lg border border-slate-200 mb-8 text-left shadow-sm">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500 font-bold">Fondo Inicial:</span>
              <span className="font-mono font-bold text-slate-700">{formatDinero(ticketCierre.montoInicial)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500 font-bold">Ventas en Efectivo:</span>
              <span className="font-mono font-bold text-slate-700">+ {formatDinero(ticketCierre.totalVentasEfectivo)}</span>
            </div>
            
            <div className="border-t border-slate-300 my-3 pt-3 flex justify-between items-end">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Sistema Esperaba</span>
              <span className="font-mono font-black text-lg text-slate-900">{formatDinero(ticketCierre.montoEsperado)}</span>
            </div>
            <div className="flex justify-between items-end bg-white p-2 rounded border border-slate-200 mt-2">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Usted Declaró</span>
              <span className="font-mono font-black text-lg text-slate-900">{formatDinero(ticketCierre.montoFinalInformado)}</span>
            </div>

            <div className="mt-4 pt-4 border-t-2 border-dashed border-slate-300 flex justify-between items-center">
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Resultado</span>
              {esPerfecto && <span className="px-3 py-1 bg-green-100 text-green-700 font-black text-xs rounded uppercase border border-green-200">Caja Cuadrada Exacta</span>}
              {esFaltante && (
                <div className="text-right">
                  <span className="px-2 py-1 bg-red-100 text-red-700 font-black text-[10px] rounded uppercase mr-2 border border-red-200">Faltante</span>
                  <span className="text-xl font-black font-mono text-red-600">-{formatDinero(Math.abs(diferencia))}</span>
                </div>
              )}
              {esSobrante && (
                <div className="text-right">
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 font-black text-[10px] rounded uppercase mr-2 border border-blue-200">Sobrante</span>
                  <span className="text-xl font-black font-mono text-blue-600">+{formatDinero(Math.abs(diferencia))}</span>
                </div>
              )}
            </div>
          </div>

          <div className="w-full flex gap-3">
             <Button onClick={() => navigate('/dashboard')} variant="secondary" className="flex-1 h-12 text-sm">Panel de Control</Button>
             <Button onClick={() => setTicketCierre(null)} className="flex-1 h-12 bg-slate-900 hover:bg-slate-800 text-white text-sm">Nuevo Turno <ArrowRight size={16}/></Button>
          </div>
        </Card>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // VISTA 2: ARQUEO DE CAJA (CERRAR TURNO EXISTENTE)
  // ---------------------------------------------------------------------------
  if (cajaActual) {
    return (
      <div className="h-full flex flex-col items-center justify-center animate-in fade-in duration-300 pb-10">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="inline-flex bg-slate-200 p-4 rounded-full mb-4 shadow-inner">
              <DollarSign size={32} className="text-slate-600" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Arqueo de Caja</h1>
            <p className="text-sm font-medium text-slate-500 mt-2">
              Cuente el dinero físico en el cajón e ingrese el total exacto para finalizar su turno.
            </p>
          </div>

          <Card className="p-6 border-slate-200 shadow-xl">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm">
                <AlertCircle size={20} className="shrink-0 mt-0.5" /><span>{error}</span>
              </div>
            )}
            
            {/* Info del turno actual PROTEGIDA CONTRA CRASHES */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-6 flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                 <span className="text-slate-500 font-bold flex items-center gap-1.5"><Clock size={16}/> Apertura:</span>
                 <span className="font-black text-slate-700">{formatearFechaSegura(cajaActual.fechaApertura)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                 <span className="text-slate-500 font-bold flex items-center gap-1.5"><Wallet size={16}/> Fondo Inicial:</span>
                 <span className="font-mono font-black text-slate-700 text-base">{formatDinero(cajaActual.montoInicial)}</span>
              </div>
            </div>

            <form onSubmit={procesarCierre} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                  Efectivo Físico Contado ($)
                </label>
                <Input
                  type="number" step="0.01" required autoFocus
                  value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej: 45500.00"
                  className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 focus:bg-white border-2 border-slate-200 focus:border-orange-500 transition-colors"
                />
              </div>
              <Button type="submit" disabled={cargando || !monto} className="w-full h-14 text-lg bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20">
                <Lock size={20} />
                {cargando ? 'Procesando...' : 'Declarar y Cerrar Caja'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // VISTA 3: APERTURA DE CAJA (NO HAY TURNO ACTIVO)
  // ---------------------------------------------------------------------------
  return (
    <div className="h-full flex flex-col items-center justify-center animate-in fade-in duration-300 pb-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="inline-flex bg-emerald-100 p-4 rounded-full mb-4 shadow-sm border border-emerald-200">
            <Wallet size={32} className="text-emerald-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Apertura de Turno</h1>
          <p className="text-sm font-medium text-slate-500 mt-2">
            Declare el fondo de caja inicial en efectivo para comenzar a facturar.
          </p>
        </div>

        {requireAperturaMsg && !error && (
          <div className="mb-6 p-4 bg-orange-50 border border-orange-200 text-orange-800 text-sm font-bold rounded-lg flex items-center gap-3 shadow-sm">
            <AlertCircle size={20} className="shrink-0" />
            <span>Debes abrir la caja antes de poder ingresar a la Terminal de Ventas.</span>
          </div>
        )}

        <Card className="p-6 border-slate-200 shadow-xl">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm">
              <AlertCircle size={20} className="shrink-0 mt-0.5" /><span>{error}</span>
            </div>
          )}
          
          <form onSubmit={procesarApertura} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                Efectivo Físico Inicial ($)
              </label>
              <Input
                type="number" min="0" step="0.01" required autoFocus
                value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej: 5000.00"
                className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 focus:bg-white border-2 border-emerald-200 focus:border-emerald-500 transition-colors"
              />
            </div>

            <Button type="submit" disabled={cargando || !monto} className="w-full h-14 text-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20">
              <ShieldCheck size={20} />
              {cargando ? 'Procesando...' : 'Confirmar Apertura'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};