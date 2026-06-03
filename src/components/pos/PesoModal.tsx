import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { toast } from 'sonner';
import { Scale, Calculator } from 'lucide-react';

interface Producto {
  id: number;
  nombre: string;
  unidadMedida?: string;
  precioVentaActual: number; // Usaremos esto para calcular en vivo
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

  // Cálculo en vivo para que el cajero vea cuánto dinero representa ese peso
  const pesoNumerico = parseFloat(pesoIngresado) || 0;
  const subtotalSimulado = pesoNumerico * producto.precioVentaActual;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-0 shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden border-orange-500/30">
        
        {/* Header del Modal */}
        <div className="bg-slate-900 px-6 py-4 flex items-center gap-3 border-b-4 border-orange-500">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <Scale className="text-orange-500" size={24} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white uppercase tracking-wider">Balanza</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest truncate max-w-[250px]">
              {producto.nombre}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 bg-white">
          
          {/* Display Tipo "Balanza Digital" */}
          <div className="bg-slate-900 rounded-xl p-6 relative overflow-hidden shadow-inner flex flex-col items-center justify-center">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 text-center w-full">
              Ingrese el peso exacto
            </label>
            
            <div className="relative w-full flex items-center justify-center">
              <input
                ref={inputPesoRef}
                type="number"
                step="0.001"
                min="0.001"
                value={pesoIngresado}
                onChange={(e) => setPesoIngresado(e.target.value)}
                className="w-full bg-transparent text-white text-center focus:outline-none font-mono font-black text-6xl tracking-tight placeholder:text-slate-700/50 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                placeholder="0.000"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                }}
              />
              <div className="absolute right-4 bottom-2 text-orange-500 font-black text-xl uppercase">
                {producto.unidadMedida}
              </div>
            </div>
          </div>

          {/* Tarjeta de Cálculo en Vivo (Evita confusiones) */}
          <div className="flex justify-between items-center bg-orange-50 p-4 rounded-xl border border-orange-100">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black text-orange-600/60 uppercase tracking-widest flex items-center gap-1">
                <Calculator size={12} /> Precio Unitario
              </span>
              <span className="font-mono font-bold text-orange-800">
                ${producto.precioVentaActual.toFixed(2)} <span className="text-xs text-orange-600/70">/ {producto.unidadMedida}</span>
              </span>
            </div>
            
            <div className="text-right flex flex-col gap-1">
              <span className="text-[10px] font-black text-orange-600/60 uppercase tracking-widest">
                Subtotal a Cobrar
              </span>
              <span className="font-mono font-black text-2xl text-orange-600 leading-none">
                ${subtotalSimulado.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Botonera */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 h-14 font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 border-none" onClick={onClose}>
              CANCELAR (ESC)
            </Button>
            <Button type="submit" disabled={pesoNumerico <= 0} className="flex-1 h-14 bg-orange-600 hover:bg-orange-700 text-white font-black tracking-widest disabled:opacity-50 disabled:cursor-not-allowed">
              CONFIRMAR
            </Button>
          </div>

        </form>
      </Card>
    </div>
  );
};