import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCaja } from '../context/CajaContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Lock, AlertCircle, CheckCircle2, DollarSign } from 'lucide-react';

const CierreCaja = () => {
  const { cajaActual, cerrarCajaLocal } = useCaja();
  const navigate = useNavigate();

  const [montoFisico, setMontoFisico] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Guardamos el resultado del backend para mostrar el ticket final
  const [ticketCierre, setTicketCierre] = useState<any | null>(null);

  // Seguridad: Si intentan entrar por URL y no hay caja abierta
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

      // Guardamos la respuesta (que trae la diferencia calculada por Java)
      setTicketCierre(response);
      
      // DESTRUIMOS LA SESIÓN LOCAL: El sistema queda bloqueado a partir de este milisegundo
      cerrarCajaLocal();

    } catch (err: any) {
      setError(err.message || "Error al procesar el cierre de caja.");
    } finally {
      setCargando(false);
    }
  };

  const salirDelSistema = () => {
    // Al ir al dashboard sin caja, el CajaGuard lo pateará a la pantalla de Apertura
    navigate('/dashboard'); 
  };

  // --- VISTA 1: TICKET DE RESULTADO (Cierre Exitoso) ---
  if (ticketCierre) {
    const diferencia = ticketCierre.diferencia;
    const esFaltante = diferencia < 0;
    const esSobrante = diferencia > 0;
    const esPerfecto = diferencia === 0;

    return (
      <div className="h-full flex flex-col items-center justify-center animate-in zoom-in-95 duration-300">
        <Card className="w-full max-w-md p-8 border-slate-200 shadow-2xl flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 shadow-inner">
            <CheckCircle2 size={32} strokeWidth={3} />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-1">Turno Cerrado</h2>
          <p className="text-sm font-bold text-slate-500 mb-8 uppercase tracking-widest">
            Sesión #{ticketCierre.id} finalizada
          </p>

          <div className="w-full space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100 mb-8">
            <div className="flex justify-between text-sm font-bold">
              <span className="text-slate-500">Monto Declarado:</span>
              <span className="text-slate-900">${ticketCierre.montoFinalReal.toFixed(2)}</span>
            </div>
            
            <div className="border-t border-slate-200 my-2 pt-2 flex justify-between items-center">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Resultado de Arqueo</span>
              
              {esPerfecto && <span className="px-2 py-1 bg-green-100 text-green-700 font-black text-xs rounded uppercase">Caja Cuadrada</span>}
              {esFaltante && <span className="px-2 py-1 bg-red-100 text-red-700 font-black text-xs rounded uppercase">Faltante</span>}
              {esSobrante && <span className="px-2 py-1 bg-blue-100 text-blue-700 font-black text-xs rounded uppercase">Sobrante</span>}
            </div>
            
            {!esPerfecto && (
              <div className="text-right">
                <span className={`text-2xl font-black font-mono ${esFaltante ? 'text-red-600' : 'text-blue-600'}`}>
                  {esFaltante ? '-' : '+'}${Math.abs(diferencia).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <Button onClick={salirDelSistema} className="w-full h-12 text-lg">
            <Lock size={18} />
            Bloquear Terminal
          </Button>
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
            Cuente el dinero físico en el cajón e ingrese el total exacto para finalizar su turno.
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
                Efectivo Físico Contado ($)
              </label>
              <Input
                type="number"
                step="0.01"
                required
                value={montoFisico}
                onChange={(e) => setMontoFisico(e.target.value)}
                placeholder="0.00"
                className="h-16 text-3xl font-mono font-black text-center text-slate-900 bg-slate-50 focus:bg-white"
                autoFocus
              />
            </div>

            <Button 
              type="submit" 
              disabled={cargando || !montoFisico} 
              className="w-full h-14 text-lg bg-slate-900 hover:bg-slate-800 text-white shadow-lg"
            >
              {cargando ? 'Calculando...' : 'Confirmar y Cerrar Turno'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default CierreCaja;