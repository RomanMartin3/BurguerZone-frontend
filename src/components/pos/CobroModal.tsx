import { useState, useEffect } from 'react';
import { VistaCobroSimple } from './VistaCobroSimple';
import { VistaCobroMixto } from './VistaCobroMixto';

export interface PagoSeleccionado {
  tipoPago: string;
  monto: number;
}

interface CobroModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalVenta: number;
  onConfirmar: (pagos: PagoSeleccionado[], clienteId: number | null) => void;
  cargando: boolean;
}

export const CobroModal = ({ isOpen, onClose, totalVenta, onConfirmar, cargando }: CobroModalProps) => {
  const [isPagoMultiple, setIsPagoMultiple] = useState(false);

  // Cada vez que se vuelve a abrir el modal, se inicializa en la vista simple
  useEffect(() => {
    if (isOpen) {
      setIsPagoMultiple(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Fondo oscuro y difuminado común a ambas vistas. Mantenemos el contraste alto para enfocar la vista en el modal */}
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      {!isPagoMultiple ? (
        <VistaCobroSimple 
          onClose={onClose}
          totalVenta={totalVenta}
          onConfirmar={onConfirmar}
          cargando={cargando}
          onCambiarAPagoMultiple={() => setIsPagoMultiple(true)}
        />
      ) : (
        <VistaCobroMixto 
          onClose={onClose}
          totalVenta={totalVenta}
          onConfirmar={onConfirmar}
          cargando={cargando}
          onVolverASimple={() => setIsPagoMultiple(false)}
        />
      )}
    </div>
  );
};