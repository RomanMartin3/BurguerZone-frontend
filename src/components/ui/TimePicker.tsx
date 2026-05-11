import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TimePickerProps {
  value: string; // Espera un string como "14:30"
  onChange: (time: string) => void;
}

export const TimePicker: React.FC<TimePickerProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  
  // Si no hay valor, por defecto ponemos 00:00
  const [horaSeleccionada, minutoSeleccionado] = value ? value.split(':') : ['00', '00'];

  // Generamos los arrays de horas (00-23) y minutos (00-59)
  const horas = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutos = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

  const handleHoraChange = (h: string) => onChange(`${h}:${minutoSeleccionado}`);
  const handleMinutoChange = (m: string) => onChange(`${horaSeleccionada}:${m}`);

  return (
    <div className="relative">
      {/* Botón Disparador (Se ve igual que tu input de antes) */}
      <div 
        onClick={() => setOpen(!open)}
        className="w-[110px] h-[40px] px-3 bg-white border border-slate-300 rounded-md flex items-center justify-between cursor-pointer focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500 shadow-sm transition-colors"
      >
        <span className="text-xs font-bold text-slate-700">{value || '00:00'}</span>
        <Clock size={14} className="text-slate-400" />
      </div>

      {/* Popover Desplegable (Diseño Naranja) */}
      <AnimatePresence>
        {open && (
          <div className="absolute top-full mt-2 left-0 z-50">
            {/* Capa invisible para cerrar al clickear afuera */}
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative z-50 bg-white border border-orange-100 shadow-xl rounded-lg p-3 flex gap-2 select-none"
            >
              {/* Columna de Horas */}
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 text-center mb-1 uppercase tracking-widest">Hora</span>
                {/* [scrollbar-width:none] oculta la barra de scroll nativa fea pero permite scrollear */}
                <div className="h-40 overflow-y-auto w-14 border border-slate-100 rounded-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {horas.map(h => (
                    <div
                      key={`h-${h}`}
                      onClick={() => handleHoraChange(h)}
                      className={`text-center py-2 text-xs font-bold cursor-pointer transition-colors ${
                        horaSeleccionada === h 
                          ? 'bg-orange-500 text-white shadow-inner' 
                          : 'text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                      }`}
                    >
                      {h}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center text-slate-200 font-bold">:</div>

              {/* Columna de Minutos */}
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 text-center mb-1 uppercase tracking-widest">Min</span>
                <div className="h-40 overflow-y-auto w-14 border border-slate-100 rounded-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {minutos.map(m => (
                    <div
                      key={`m-${m}`}
                      onClick={() => handleMinutoChange(m)}
                      className={`text-center py-2 text-xs font-bold cursor-pointer transition-colors ${
                        minutoSeleccionado === m 
                          ? 'bg-orange-500 text-white shadow-inner' 
                          : 'text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                      }`}
                    >
                      {m}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};