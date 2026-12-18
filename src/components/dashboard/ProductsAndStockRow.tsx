import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import type {
  CriticalStockItem,
  StockSeverity,
  TopProductPoint,
} from '../../types/dashboard';
import { UNIT_SHORT_LABELS } from '../../types/admin';
import { formatPrice } from '../../utils/formatters';

interface ProductsAndStockRowProps {
  topProducts: TopProductPoint[];
  loadingMetrics: boolean;
  lowStockItems: CriticalStockItem[];
  loadingStock: boolean;
  stockError: string | null;
}

interface TopProductTooltipProps {
  active?: boolean;
  payload?: { payload?: TopProductPoint }[];
}

const TopProductTooltip = ({ active, payload }: TopProductTooltipProps) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const p = payload[0].payload;
  return (
    <div className="bg-surface-base border border-surface-line p-3 text-sm">
      <div className="font-bold text-ink-primary mb-1">{p.name}</div>
      <div className="font-condensed font-bold text-xl text-brand-cyan tabular-nums">
        {p.units} {p.units === 1 ? 'unidad' : 'unidades'} ({p.percentage.toFixed(1).replace('.', ',')}%)
      </div>
      <div className="text-ink-secondary tabular-nums">
        Recaudado: {formatPrice(p.revenue)}
      </div>
    </div>
  );
};

const TOP_PRODUCT_BAR_COLORS = [
  'var(--bz-chart-1)',
  'var(--bz-chart-2)',
  'var(--bz-chart-3)',
  'var(--bz-chart-4)',
  'var(--bz-chart-5)',
  'var(--bz-chart-6)',
  'var(--bz-chart-7)',
  'var(--bz-chart-8)',
];

const formatStockValue = (value: number, unit: CriticalStockItem['unitOfMeasure']): string => {
  const num =
    unit === 'UNIT' && Number.isInteger(value)
      ? value.toLocaleString('es-AR', { maximumFractionDigits: 0 })
      : value.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
  return `${num} ${UNIT_SHORT_LABELS[unit]}`;
};

const getSeverityBadge = (severity: StockSeverity): { label: string; className: string } => {
  switch (severity) {
    case 'OUT_OF_STOCK':
      return {
        label: 'Sin stock',
        className: 'border-brand-danger bg-brand-danger/15 text-brand-danger',
      };
    case 'CRITICAL':
      return {
        label: 'Crítico',
        className: 'border-brand-danger bg-brand-danger/15 text-brand-danger',
      };
    case 'LOW':
      return {
        label: 'Stock bajo',
        className: 'border-brand-warning bg-brand-warning/15 text-brand-warning',
      };
  }
};

export const ProductsAndStockRow = ({
  topProducts,
  loadingMetrics,
  lowStockItems,
  loadingStock,
  stockError,
}: ProductsAndStockRowProps) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Izquierda: Barras Horizontales — Productos más vendidos */}
      <section className="bg-surface-card border border-surface-line p-5 flex flex-col gap-4 min-w-0">
        <div className="flex items-baseline justify-between gap-2 border-b border-surface-line pb-3">
          <div>
            <h2 className="font-condensed font-bold text-2xl uppercase tracking-wide text-ink-primary">
              Productos más vendidos
            </h2>
            <p className="text-sm text-ink-secondary">
              Top {Math.max(5, topProducts.length)} por unidades vendidas en el período
            </p>
          </div>
          <span className="text-xs font-bold uppercase text-ink-secondary border border-surface-line px-2 py-1">
            Unidades
          </span>
        </div>

        <div className="h-80 w-full min-w-0">
          {loadingMetrics ? (
            <div className="h-full w-full bg-surface-base border border-surface-line flex items-center justify-center text-ink-secondary text-base">
              Cargando ranking de productos...
            </div>
          ) : topProducts.length === 0 ? (
            <div className="h-full w-full bg-surface-base border border-surface-line flex flex-col items-center justify-center p-6 text-center">
              <p className="text-ink-primary font-semibold text-base">
                No hay productos vendidos en el período
              </p>
              <p className="text-ink-secondary text-sm mt-1">
                Probá seleccionar otro rango de fechas para ver el ranking.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducts}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--bz-surface-line)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  stroke="var(--bz-ink-secondary)"
                  tick={{ fill: 'var(--bz-ink-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--bz-surface-line)' }}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={160}
                  stroke="var(--bz-ink-secondary)"
                  tick={{ fill: 'var(--bz-ink-primary)', fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bz-surface-line)', opacity: 0.35 }}
                  content={<TopProductTooltip />}
                />
                <Bar
                  dataKey="units"
                  barSize={22}
                  isAnimationActive={false}
                >
                  {topProducts.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={TOP_PRODUCT_BAR_COLORS[index % TOP_PRODUCT_BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Derecha: Tabla de Insumos con stock bajo (estado actual, independiente de fechas) */}
      <section className="bg-surface-card border border-surface-line p-5 flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-line pb-3">
          <div>
            <h2 className="font-condensed font-bold text-2xl uppercase tracking-wide text-ink-primary">
              Insumos con stock bajo
            </h2>
            <p className="text-sm text-ink-secondary">
              Estado actual en cocina (ordenados del más crítico al menos crítico)
            </p>
          </div>
          <Link
            to="/admin"
            className="text-sm font-bold text-brand-cyan inline-flex items-center gap-1 hover:underline shrink-0"
          >
            <span>Gestionar stock</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="h-80 overflow-auto border border-surface-line bg-surface-base">
          {loadingStock ? (
            <div className="h-full flex items-center justify-center text-ink-secondary text-base p-6">
              Consultando stock actual de insumos...
            </div>
          ) : stockError ? (
            <div className="h-full flex items-center justify-center text-brand-danger font-bold text-base p-6 text-center">
              {stockError}
            </div>
          ) : lowStockItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-2">
              <CheckCircle2 size={32} className="text-brand-veggie" />
              <p className="text-ink-primary font-bold text-base">
                Todos los insumos tienen stock suficiente
              </p>
              <p className="text-ink-secondary text-sm">
                Ningún insumo activo está por debajo o cerca de su mínimo de alerta.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-card border-b border-surface-line">
                <tr className="text-sm uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 px-4 text-left font-bold">Insumo</th>
                  <th className="py-2.5 px-4 text-right font-bold">Stock actual</th>
                  <th className="py-2.5 px-4 text-left font-bold w-36">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-line">
                {lowStockItems.map((item) => {
                  const badge = getSeverityBadge(item.severity);
                  return (
                    <tr key={item.id} className="hover:bg-surface-card/70">
                      <td className="py-3 px-4">
                        <div className="font-condensed font-bold text-xl text-ink-primary leading-tight">
                          {item.name}
                        </div>
                        <div className="text-xs text-ink-secondary tabular-nums">
                          Mínimo: {formatStockValue(item.minStockAlert, item.unitOfMeasure)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-condensed font-bold text-xl tabular-nums text-ink-primary">
                        {formatStockValue(item.currentStock, item.unitOfMeasure)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-bold uppercase border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
