import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCaja, type SesionCaja } from '../context/CajaContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Wallet, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';

const AperturaCaja = () => {
  const [montoInicial, setMontoInicial] = useState<string>('');
  const [cargandoEnvio, setCargandoEnvio] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { setearCajaAbierta } = useCaja();
  const navigate = useNavigate();

  // El backend sobreescribe esto con el Token (SecurityUtils), pero el DTO en Java 
  // exige que no viajen como Null, por lo que enviamos un 1 por convención.
  const DUMMY_ID = 1;

  const handleAbrirCaja = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!montoInicial || isNaN(Number(montoInicial))) return;
    
    setCargandoEnvio(true);
    setError(null);

    try {
      const sesionCaja = await apiFetch<SesionCaja>('/cajas/abrir', {
        method: 'POST',
        body: JSON.stringify({
          usuarioId: DUMMY_ID,
          negocioId: DUMMY_ID,
          montoInicial: Number(montoInicial)
        })
      });

      setearCajaAbierta(sesionCaja);
      navigate('/pos'); // Entramos directo a la terminal de ventas
      
    } catch (err: any) {
      const msg = err.message || "No se pudo conectar con el servidor.";
      
      // Auto-Corrección: Si hubo una desincronización y la caja ya estaba abierta en BD
      if (msg.toLowerCase().includes('abierta')) {
          setError("Ya tienes un turno de caja activo. Redirigiendo a la terminal...");
          setTimeout(() => navigate('/pos'), 1500);
      } else {
          setError(msg);
      }
    } finally {
      setCargandoEnvio(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 items-center justify-center p-4 relative">
      
      {/* Botón para abortar y volver al Dashboard */}
      <button 
        onClick={() => navigate('/dashboard')}
        className="absolute top-6 left-6 flex items-center gap-2 text-slate-500 hover:text-orange-600 font-bold transition-colors"
      >
        <ArrowLeft size={20} /> Volver al Panel
      </button>

      <Card className="w-full max-w-md bg-white border-slate-200 p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-orange-100 p-4 rounded-full border border-orange-200 mb-4 shadow-sm">
            <Wallet size={40} className="text-orange-600" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Apertura de Turno</h1>
          <p className="text-slate-500 text-sm mt-1 text-center font-medium">
            Declare el fondo de caja inicial en efectivo para comenzar a facturar.
          </p>
        </div>

        {error && (
          <div className={`p-3 rounded-lg flex items-start gap-3 mb-6 text-sm font-bold shadow-sm ${error.includes('activo') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAbrirCaja} className="space-y-6">
          <Input
            label="Efectivo Físico en Cajón ($)"
            type="number"
            min="0"
            step="0.01"
            required
            value={montoInicial}
            onChange={(e) => setMontoInicial(e.target.value)}
            placeholder="Ej: 5000.00"
            className="text-3xl h-16 font-mono text-slate-900 font-black text-center bg-slate-50 focus:bg-white border-2 border-slate-200 focus:border-orange-500"
            autoFocus
          />

          <Button 
            type="submit" 
            disabled={cargandoEnvio || !montoInicial} 
            className="w-full h-14 text-lg mt-4 shadow-lg bg-orange-600 hover:bg-orange-700 text-white"
          >
            {cargandoEnvio ? 'Procesando...' : (
              <>
                <ShieldCheck size={20} />
                CONFIRMAR APERTURA
              </>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default AperturaCaja;