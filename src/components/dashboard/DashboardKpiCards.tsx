import { DollarSign, ShoppingBag, Receipt, TrendingUp, TrendingDown } from 'lucide-react';
import type { DashboardKpis } from '../../types/dashboard';
import { formatPrice } from '../../utils/formatters';

interface DashboardKpiCardsProps {
  kpis: DashboardKpis | null;
  loading: boolean;
}

export const DashboardKpiCards = ({ kpis, loading }: DashboardKpiCardsProps) => {
  if (loading || !kpis) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-surface-card border border-surface-line p-5 space-y-3"
          >
            <div className="h-4 w-36 bg-surface-line" />
            <div className="h-10 w-44 bg-surface-line" />
            <div className="h-4 w-28 bg-surface-line" />
          </div>
        ))}
      </div>
    );
  }

  const hasVariation = kpis.variationPercent !== null;
  const isPositive = (kpis.variationPercent ?? 0) >= 0;
  const variationFormatted = hasVariation
    ? `${isPositive ? '+' : ''}${kpis.variationPercent!.toFixed(1).replace('.', ',')}%`
    : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* KPI 1: Total Facturado */}
      <div className="bg-surface-card border border-surface-line p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
            Total facturado
          </span>
          <DollarSign size={18} className="text-brand-orange shrink-0" />
        </div>

        <div className="font-condensed font-bold text-4xl sm:text-5xl text-ink-primary tabular-nums leading-none">
          {formatPrice(kpis.totalFacturado)}
        </div>

        <div className="flex items-center justify-between gap-2 text-sm">
          {variationFormatted !== null ? (
            <span
              className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                isPositive ? 'text-brand-veggie' : 'text-brand-danger'
              }`}
            >
              {isPositive ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
              <span>{variationFormatted} vs período anterior</span>
            </span>
          ) : (
            <span className="text-ink-secondary">Sin base previa para comparar</span>
          )}
        </div>
      </div>

      {/* KPI 2: Cantidad de Pedidos */}
      <div className="bg-surface-card border border-surface-line p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
            Cantidad de pedidos
          </span>
          <ShoppingBag size={18} className="text-brand-cyan shrink-0" />
        </div>

        <div className="font-condensed font-bold text-4xl sm:text-5xl text-ink-primary tabular-nums leading-none">
          {kpis.cantidadPedidos.toLocaleString('es-AR')}
        </div>

        <div className="text-sm text-ink-secondary tabular-nums">
          {kpis.cantidadPedidos === 0
            ? 'Sin pedidos completados en el período'
            : `${kpis.entregadosCount} entregados · ${kpis.cantidadPedidos - kpis.entregadosCount} en curso`}
        </div>
      </div>

      {/* KPI 3: Ticket Promedio */}
      <div className="bg-surface-card border border-surface-line p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
            Ticket promedio
          </span>
          <Receipt size={18} className="text-brand-veggie shrink-0" />
        </div>

        <div className="font-condensed font-bold text-4xl sm:text-5xl text-ink-primary tabular-nums leading-none">
          {formatPrice(kpis.ticketPromedio)}
        </div>

        <div className="text-sm text-ink-secondary">
          Promedio por pedido cobrado (Take Away)
        </div>
      </div>
    </div>
  );
};
