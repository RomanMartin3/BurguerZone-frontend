// src/components/caja/HistorialCajas.tsx
import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Card } from '../ui/Card';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const HistorialCajas = () => {
  const [historial, setHistorial] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    apiFetch<any[]>('/cajas')
      .then(setHistorial)
      .catch(console.error)
      .finally(() => setCargando(false));
  }, []);

  const formatearFecha = (fecha: any) => {
    try {
      if (!fecha) return '---';
      const d = Array.isArray(fecha) ? new Date(fecha[0], fecha[1]-1, fecha[2], fecha[3]||0, fecha[4]||0) : new Date(fecha);
      return isNaN(d.getTime()) ? '---' : format(d, "dd MMM yyyy - HH:mm 'hs'", {locale: es});
    } catch { return '---'; }
  };

  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);

  return (
    <Card className="flex-1 p-0 overflow-hidden flex flex-col mt-4 shadow-sm border-slate-200 animate-in fade-in duration-300">
      <div className="overflow-x-auto flex-1">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">Cajero</th>
              <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">Apertura</th>
              <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">Cierre</th>
              <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase">Inicial</th>
              <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase">Arqueo</th>
              <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase">Estado</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {cargando ? (
              <tr><td colSpan={6} className="text-center py-10 text-slate-400 font-bold">Cargando historial...</td></tr>
            ) : historial.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-slate-400 font-bold">No hay registros.</td></tr>
            ) : (
              historial.map((sesion) => (
                <tr key={sesion.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4"><div className="text-sm font-black">{sesion.usuario?.nombreCompleto}</div></td>
                  <td className="px-6 py-4 text-xs font-bold text-slate-500">{formatearFecha(sesion.fechaApertura)}</td>
                  <td className="px-6 py-4 text-xs font-bold text-slate-500">{formatearFecha(sesion.fechaCierre)}</td>
                  <td className="px-6 py-4 text-sm font-mono text-right">{formatDinero(sesion.montoInicial)}</td>
                  <td className="px-6 py-4 text-sm font-mono font-black text-right">{sesion.montoFinalReal ? formatDinero(sesion.montoFinalReal) : '---'}</td>
                  <td className="px-6 py-4 text-center">
                    {sesion.estado === 'ABIERTA' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-green-100 text-green-700">En Curso</span>
                    ) : (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black font-mono border ${sesion.diferencia === 0 ? 'bg-slate-100 text-slate-600' : sesion.diferencia < 0 ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {sesion.diferencia === 0 ? 'Exacto' : `${sesion.diferencia < 0 ? '-' : '+'}${formatDinero(Math.abs(sesion.diferencia))}`}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};