import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginacionProps {
  paginaActual: number;
  totalPaginas: number;
  onCambiarPagina: (nuevaPagina: number) => void;
}

export const Paginacion = ({ paginaActual, totalPaginas, onCambiarPagina }: PaginacionProps) => {
  if (totalPaginas <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-8 px-6 py-5 border-t border-slate-100 bg-white mt-auto shrink-0 w-full">
      
      {/* Botón Anterior - Estilo Circular ML */}
      <button
        onClick={() => onCambiarPagina(paginaActual - 1)}
        disabled={paginaActual === 0}
        title="Anterior"
        className={`flex items-center justify-center w-10 h-10 rounded-full transition-all ${
          paginaActual === 0
            ? 'text-slate-200 cursor-not-allowed'
            : 'text-orange-600 hover:bg-orange-50 active:scale-90 border border-transparent hover:border-orange-100'
        }`}
      >
        <ChevronLeft size={24} strokeWidth={2.5} />
      </button>

      {/* Indicador de Páginas - Minimalismo puro */}
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-bold text-slate-900">
          {paginaActual + 1}
        </span>
        <span className="text-sm font-medium text-slate-400">
          de
        </span>
        <span className="text-sm font-medium text-slate-400">
          {totalPaginas}
        </span>
      </div>

      {/* Botón Siguiente - Estilo Circular ML */}
      <button
        onClick={() => onCambiarPagina(paginaActual + 1)}
        disabled={paginaActual >= totalPaginas - 1}
        title="Siguiente"
        className={`flex items-center justify-center w-10 h-10 rounded-full transition-all ${
          paginaActual >= totalPaginas - 1
            ? 'text-slate-200 cursor-not-allowed'
            : 'text-orange-600 hover:bg-orange-50 active:scale-90 border border-transparent hover:border-orange-100'
        }`}
      >
        <ChevronRight size={24} strokeWidth={2.5} />
      </button>
      
    </div>
  );
};