import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { apiFetch } from '../services/api';

// 1. Tipamos la estructura exacta que nos devuelve Java
export interface SesionCaja {
  id: number;
  fechaApertura: string;
  montoInicial: number;
  estado: string;
}

// 2. Definimos qué va a exponer nuestro Contexto al resto de la app
interface CajaContextType {
  cajaActual: SesionCaja | null;
  cargando: boolean;
  setearCajaAbierta: (caja: SesionCaja) => void;
  cerrarCajaLocal: () => void;
}

const CajaContext = createContext<CajaContextType | undefined>(undefined);

export const CajaProvider = ({ children }: { children: ReactNode }) => {
  const [cajaActual, setCajaActual] = useState<SesionCaja | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);

  

  useEffect(() => {
    const verificarEstadoCaja = async () => {
      if (!localStorage.getItem('token')) {
        setCajaActual(null);
        setCargando(false);
        return;
      }
      try {
        // Magia del JWT: No hace falta pasarle ?usuarioId=1, el backend lo sabe solo.
        const caja = await apiFetch<SesionCaja>('/cajas/actual');
        setCajaActual(caja || null); 
      } catch (error) {
        console.error("Error al verificar la caja:", error);
        setCajaActual(null);
      } finally {
        setCargando(false);
      }
    };
    verificarEstadoCaja();
  }, []);

  const setearCajaAbierta = (caja: SesionCaja) => setCajaActual(caja);
  const cerrarCajaLocal = () => setCajaActual(null);

  return (
    <CajaContext.Provider value={{ cajaActual, cargando, setearCajaAbierta, cerrarCajaLocal }}>
      {children}
    </CajaContext.Provider>
  );
};

// 3. Custom Hook profesional para consumir el contexto fácilmente
export const useCaja = (): CajaContextType => {
  const context = useContext(CajaContext);
  if (context === undefined) {
    throw new Error('useCaja debe ser usado dentro de un CajaProvider');
  }
  return context;
};