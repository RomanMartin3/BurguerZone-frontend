import React, { useState } from 'react';

interface CalendarProps {
  value?: Date | null;
  onChange: (date: Date) => void;
}

const daysOfWeek = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];
const monthNames = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const Calendar: React.FC<CalendarProps> = ({ value, onChange }) => {
  // Si no hay fecha seleccionada, mostramos el mes actual
  const [currentDate, setCurrentDate] = useState(value || new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Ajustamos para que la semana empiece en Lunes (0 = Lunes, 6 = Domingo)
  const firstDayOfMonth = (new Date(year, month, 1).getDay() + 6) % 7; 

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleDateClick = (day: number) => {
    const newDate = new Date(year, month, day);
    onChange(newDate);
  };

  const isSelected = (day: number) => {
    if (!value) return false;
    return value.getDate() === day && value.getMonth() === month && value.getFullYear() === year;
  };

  const isToday = (day: number) => {
    const today = new Date();
    return today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
  };

  return (
    <div className="w-72 bg-white rounded-xl shadow-lg border border-orange-100 p-4 font-sans select-none">
      {/* Cabecera: Mes y Año */}
      <div className="flex justify-between items-center mb-4">
        <button 
          onClick={handlePrevMonth} 
          type="button"
          className="p-1.5 rounded-full hover:bg-orange-50 text-orange-600 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 className="text-md font-bold text-gray-800">
          {monthNames[month]} <span className="font-medium text-gray-500">{year}</span>
        </h2>
        <button 
          onClick={handleNextMonth} 
          type="button"
          className="p-1.5 rounded-full hover:bg-orange-50 text-orange-600 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Días de la semana */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {daysOfWeek.map(day => (
          <div key={day} className="text-center text-xs font-bold text-orange-400">
            {day}
          </div>
        ))}
      </div>

      {/* Cuadrícula de días */}
      <div className="grid grid-cols-7 gap-1">
        {/* Espacios vacíos antes del primer día del mes */}
        {Array.from({ length: firstDayOfMonth }).map((_, index) => (
          <div key={`empty-${index}`} className="h-8 w-8" />
        ))}
        
        {/* Días del mes */}
        {Array.from({ length: daysInMonth }).map((_, index) => {
          const day = index + 1;
          const selected = isSelected(day);
          const today = isToday(day);

          return (
            <button
              key={day}
              onClick={() => handleDateClick(day)}
              type="button"
              className={`
                h-8 w-8 flex items-center justify-center rounded-full text-sm transition-all duration-200 mx-auto
                ${selected
                  ? 'bg-orange-500 text-white font-bold shadow-md shadow-orange-200 scale-105'
                  : today
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'text-gray-600 hover:bg-orange-100 hover:text-orange-700'
                }
              `}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
};