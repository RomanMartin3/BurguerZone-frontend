import React, { useState } from 'react';
import { Calendar } from './Calendar'; // El componente que creaste antes
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';

interface DatePickerProps {
  value: Date;
  onChange: (date: Date) => void;
  className?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, className }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative w-full sm:w-auto">
      <div 
        className={`flex items-center px-3 py-1.5 bg-white border rounded-md cursor-pointer focus-within:border-orange-500 transition-colors ${className}`}
        onClick={() => setOpen(!open)}
      >
        <CalendarIcon size={14} className="text-slate-400 mr-2" />
        <span className="text-xs font-bold text-slate-700 select-none">
          {value ? format(value, 'dd/MM/yyyy') : 'Seleccionar...'}
        </span>
      </div>

      {open && (
        <div className="absolute top-full mt-1 z-50 right-0 sm:left-0">
          {/* Capa invisible para cerrar el calendario al hacer clic afuera */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)}></div>
          <div className="relative z-50">
            <Calendar 
              value={value} 
              onChange={(d) => {
                onChange(d);
                setOpen(false); // Cierra automáticamente al elegir fecha
              }} 
            />
          </div>
        </div>
      )}
    </div>
  );
};