import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string | number;
  onChange: (value: any) => void;
  placeholder?: string;
  className?: string; 
  triggerClassName?: string; 
  disabled?: boolean;
  prefix?: React.ReactNode; // <--- NUEVA PROPIEDAD PARA EL TEXTO "Categoría:"
}

export const Select: React.FC<SelectProps> = ({ 
  options, 
  value, 
  onChange, 
  placeholder = "Seleccione una opción...", 
  className = "",
  triggerClassName = "",
  disabled = false,
  prefix
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value.toString() === value.toString());

  // El hover normal ahora también es naranjita
  const baseTriggerClasses = triggerClassName || `flex items-center justify-between w-full px-3 py-2 bg-white border rounded-lg shadow-sm transition-all text-sm font-medium ${disabled ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' : 'border-slate-300 cursor-pointer hover:bg-orange-50 hover:border-orange-300 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 text-slate-700'}`;

  return (
    <div className={`relative ${className}`} ref={selectRef}>
      
      <div
        className={triggerClassName ? `cursor-pointer ${triggerClassName}` : baseTriggerClasses}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        {/* Contenedor que junta el Prefix con el Label */}
        <div className="flex items-center truncate">
          {prefix && <div className="mr-1.5 flex-shrink-0">{prefix}</div>}
          <span className={!selectedOption ? "text-slate-400 font-medium truncate" : "truncate pr-2 font-bold"}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown size={14} className={`transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180 text-orange-500' : ''} ${triggerClassName ? '' : 'text-slate-400'}`} />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200 min-w-max">
          <ul className="py-1">
            {options.length === 0 ? (
              <li className="px-3 py-3 text-sm text-slate-500 text-center font-medium">Sin opciones</li>
            ) : (
              options.map((option) => {
                const isSelected = value.toString() === option.value.toString();
                return (
                  <li
                    key={option.value}
                    // AQUI: El hover de la lista desplegable ahora es naranja
                    className={`flex items-center justify-between px-3 py-2.5 text-sm cursor-pointer transition-colors
                      ${isSelected 
                        ? 'bg-orange-50 text-orange-700 font-bold' 
                        : 'text-slate-700 hover:bg-orange-50 hover:text-orange-700 font-medium'
                      }
                    `}
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                  >
                    <span className="truncate pr-4">{option.label}</span>
                    {isSelected && <Check size={16} className="text-orange-600 flex-shrink-0" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};