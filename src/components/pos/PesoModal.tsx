import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { toast } from 'sonner';

interface Producto {
  id: number;
  nombre: string;
  unidadMedida?: string;
  // ... (otros campos que uses)
}

interface PesoModalProps {
  isOpen: boolean;
  producto: Producto | null;
  onClose: () => void;
  onConfirm: (peso: number) => void;
}

export const PesoModal: React.FC<PesoModalProps> = ({ isOpen, producto, onClose, onConfirm }) => {
  const [pesoIngresado, setPesoIngresado] = useState<string>('');
  const inputPesoRef = useRef<HTMLInputElement>(null);

  // Enfocar el input cuando se abre el modal y limpiar el valor anterior
  useEffect(() => {
    if (isOpen) {
      setPesoIngresado('');
      setTimeout(() => inputPesoRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen || !producto) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const peso = parseFloat(pesoIngresado);
    if (isNaN(peso) || peso <= 0) {
      toast.error("Ingrese un peso válido mayor a 0");
      inputPesoRef.current?.focus();
      return;
    }
    onConfirm(peso);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-sm p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <h2 className="text-xl font-black text-slate-900 mb-1">Pesar Producto</h2>
        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6">
          {producto.nombre}
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
              Cantidad en {producto.unidadMedida}
            </label>
            <div className="relative">
              <input
                ref={inputPesoRef}
                type="number"
                step="0.001"
                min="0.001"
                value={pesoIngresado}
                onChange={(e) => setPesoIngresado(e.target.value)}
                className="w-full h-16 bg-slate-50 border-2 border-orange-400 text-slate-900 text-center rounded-lg focus:outline-none focus:ring-4 focus:ring-orange-500/20 font-black text-4xl"
                placeholder="Ej: 1.500"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                }}
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                {producto.unidadMedida}
              </div>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
              Cancelar (Esc)
            </Button>
            <Button type="submit" className="flex-1 bg-orange-600 hover:bg-orange-700 text-white">
              Confirmar (Enter)
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};