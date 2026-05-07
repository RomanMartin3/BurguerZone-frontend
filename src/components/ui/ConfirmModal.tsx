import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
}

export const ConfirmModal = ({ isOpen, onClose, onConfirm, titulo, mensaje, textoConfirmar = "Confirmar" }: ConfirmModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      
      <div className="bg-white rounded-2xl shadow-2xl z-10 w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-slate-100">
        
        <div className="p-6 pb-0 flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0 border border-red-200">
            <AlertTriangle className="text-red-600" size={24} strokeWidth={2.5} />
          </div>
          <div className="pt-1">
            <h2 className="text-lg font-black text-slate-900 tracking-tight leading-none">{titulo}</h2>
            <p className="text-sm font-medium text-slate-500 mt-2 leading-relaxed">{mensaje}</p>
          </div>
        </div>

        <div className="p-6 pt-6 flex gap-3 w-full">
          <Button onClick={onClose} variant="secondary" className="flex-1 h-12 text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-700">
            Cancelar
          </Button>
          <Button onClick={() => { onConfirm(); onClose(); }} className="flex-1 h-12 text-sm font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-500/20 active:scale-95 transition-all">
            {textoConfirmar}
          </Button>
        </div>

        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors">
          <X size={20} />
        </button>
      </div>
    </div>
  );
};