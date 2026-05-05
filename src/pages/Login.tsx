import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { ShoppingCart, LogIn, AlertCircle } from 'lucide-react';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);

    try {
      const response = await apiFetch<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      login(response.token, {
        nombreUsuario: response.nombreUsuario,
        rol: response.rol,
        negocioId: response.negocioId
      });
      
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'El email o la contraseña son incorrectos.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 items-center justify-center p-4">
      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-300">
        
        <div className="flex flex-col items-center mb-8">
          <div className="bg-orange-100 p-4 rounded-full mb-4 shadow-sm border border-orange-200">
            <ShoppingCart size={40} className="text-orange-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-1">
            TIN<span className="text-orange-600">MARKET</span>
          </h1>
          <p className="text-slate-500 text-sm mt-2 font-bold tracking-widest uppercase">
            Acceso al Sistema
          </p>
        </div>

        <Card className="p-8 border-slate-200 shadow-2xl bg-white">
          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* INPUTS LIMPIOS SIN PLACEHOLDERS CONFUSOS */}
            <Input 
              label="Correo Electrónico"
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              autoFocus
            />
            
            <Input 
              label="Contraseña"
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />

            <Button type="submit" disabled={cargando} className="w-full h-12 mt-4 text-white font-black tracking-widest uppercase shadow-md">
              {cargando ? 'Verificando...' : <><LogIn size={18} /> Iniciar Sesión</>}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};