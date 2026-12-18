import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatPrice } from '../../utils/formatters';

interface SesionHistorial {
  id: number;
  usuario?: {
    nombreCompleto?: string;
  };
  fechaApertura?: string | number[];
  fechaCierre?: string | number[];
  montoInicial: number;
  montoFinalReal?: number | null;
  diferencia?: number | null;
  estado: 'ABIERTA' | 'CERRADA' | string;
}

export const HistorialCajas = () => {
  const [historial, setHistorial] = useState<SesionHistorial[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SesionHistorial[]>('/cajas')
      .then((data) => setHistorial(data))
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el historial de turnos.');
      })
      .finally(() => setCargando(false));
  }, []);

  const formatearFecha = (fecha?: string | number[]) => {
    try {
      if (!fecha) return '---';
      const d = Array.isArray(fecha)
        ? new Date(fecha[0], fecha[1] - 1, fecha[2], fecha[3] || 0, fecha[4] || 0)
        : new Date(fecha);
      return Number.isNaN(d.getTime())
        ? '---'
        : format(d, "dd MMM yyyy - HH:mm 'hs'", { locale: es });
    } catch {
      return '---';
    }
  };

  return (
    <section className="h-full border border-surface-line bg-surface-card overflow-auto">
      {cargando ? (
        <div className="p-10 text-center text-ink-secondary text-base">
          Cargando historial de turnos...
        </div>
      ) : error ? (
        <div className="p-10 text-center text-brand-danger font-bold text-base">
          {error}
        </div>
      ) : historial.length === 0 ? (
        <div className="p-10 text-center text-ink-secondary text-base">
          No hay turnos registrados todavía.
        </div>
      ) : (
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
            <tr className="text-sm uppercase tracking-wider text-ink-secondary">
              <th className="px-4 py-3 text-left font-bold">Cajero</th>
              <th className="px-4 py-3 text-left font-bold">Apertura</th>
              <th className="px-4 py-3 text-left font-bold">Cierre</th>
              <th className="px-4 py-3 text-right font-bold">Inicial</th>
              <th className="px-4 py-3 text-right font-bold">Arqueo</th>
              <th className="px-4 py-3 text-left font-bold w-40">Estado / Dif.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-line">
            {historial.map((sesion) => {
              const dif = Number(sesion.diferencia ?? 0);
              return (
                <tr key={sesion.id} className="hover:bg-surface-base/50">
                  <td className="px-4 py-3 text-base font-bold text-ink-primary">
                    {sesion.usuario?.nombreCompleto || `Turno #${sesion.id}`}
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-secondary tabular-nums">
                    {formatearFecha(sesion.fechaApertura)}
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-secondary tabular-nums">
                    {formatearFecha(sesion.fechaCierre)}
                  </td>
                  <td className="px-4 py-3 font-condensed font-bold text-xl text-ink-primary text-right tabular-nums">
                    {formatPrice(sesion.montoInicial)}
                  </td>
                  <td className="px-4 py-3 font-condensed font-bold text-xl text-ink-primary text-right tabular-nums">
                    {sesion.montoFinalReal !== null && sesion.montoFinalReal !== undefined
                      ? formatPrice(sesion.montoFinalReal)
                      : '---'}
                  </td>
                  <td className="px-4 py-3">
                    {sesion.estado === 'ABIERTA' ? (
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase border border-brand-veggie text-brand-veggie">
                        En curso
                      </span>
                    ) : dif === 0 ? (
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase border border-surface-line text-ink-secondary">
                        Exacto
                      </span>
                    ) : dif < 0 ? (
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase border border-brand-danger text-brand-danger tabular-nums">
                        Faltante -{formatPrice(Math.abs(dif))}
                      </span>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase border border-brand-cyan text-brand-cyan tabular-nums">
                        Sobrante +{formatPrice(dif)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
};
