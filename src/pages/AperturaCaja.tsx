import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useCaja, type SesionCaja } from '../context/CajaContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Wallet, ShieldCheck, AlertCircle } from 'lucide-react';

const AperturaCaja = () => {
  const [montoInicial, setMontoInicial] = useState<string>('');
  const [cargandoEnvio, setCargandoEnvio] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const { setearCajaAbierta } = useCaja();
  const navigate = useNavigate();

  // TODO: Se reemplazarán por los datos del usuario logueado en el futuro
  const USUARIO_ID = 1;
  const NEGOCIO_ID = 1;

  const handleAbrirCaja = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!montoInicial || isNaN(Number(montoInicial))) return;
    
    setCargandoEnvio(true);
    setError(null);

    try {
      const sesionCaja = await apiFetch<SesionCaja>('/cajas/abrir', {
        method: 'POST',
        body: JSON.stringify({
          usuarioId: USUARIO_ID,
          negocioId: NEGOCIO_ID,
          montoInicial: Number(montoInicial)
        })
      });

      // Guardamos la sesión en el estado global y entramos al sistema
      setearCajaAbierta(sesionCaja);
      navigate('/dashboard'); 
    } catch (err: any) {
      setError(err.message || "No se pudo conectar con el servidor. Verifique que el Backend esté corriendo.");
    } finally {
      setCargandoEnvio(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-950 items-center justify-center p-4">
      <Card className="w-full max-w-md bg-gray-900 border-gray-800 p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-orange-600/10 p-4 rounded-full border border-orange-900 mb-4">
            <Wallet size={40} className="text-orange-500" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Apertura de Turno</h1>
          <p className="text-gray-400 text-sm mt-1 text-center">Declare el fondo de caja inicial para comenzar a operar en la terminal.</p>
        </div>

        {error && (
          <div className="bg-red-950/50 border border-red-900 text-red-400 p-3 rounded-md flex items-start gap-3 mb-6 text-sm">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAbrirCaja} className="space-y-6">
          <Input
            label="Efectivo en Caja ($)"
            type="number"
            min="0"
            step="0.01"
            required
            value={montoInicial}
            onChange={(e) => setMontoInicial(e.target.value)}
            placeholder="0.00"
            className="text-2xl h-14 font-mono text-orange-400 font-bold"
            autoFocus
          />

          <Button 
            type="submit" 
            disabled={cargandoEnvio || !montoInicial} 
            className="w-full h-12 text-lg mt-4"
          >
            {cargandoEnvio ? 'Procesando Apertura...' : (
              <>
                <ShieldCheck size={20} />
                CONFIRMAR Y ENTRAR
              </>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default AperturaCaja;