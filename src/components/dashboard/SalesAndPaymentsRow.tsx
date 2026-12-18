import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type {
  PaymentBreakdownPoint,
  SalesGrouping,
  SalesPoint,
} from '../../types/dashboard';
import { formatPrice } from '../../utils/formatters';

interface SalesAndPaymentsRowProps {
  salesSeries: SalesPoint[];
  grouping: SalesGrouping;
  paymentBreakdown: PaymentBreakdownPoint[];
  loading: boolean;
  hasSales: boolean;
}

interface SalesTooltipProps {
  active?: boolean;
  label?: string;
  payload?: { payload?: SalesPoint }[];
}

const SalesChartTooltip = ({ active, label, payload }: SalesTooltipProps) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const point = payload[0].payload;
  return (
    <div className="bg-surface-base border border-surface-line p-3 text-sm">
      <div className="font-bold text-ink-primary mb-1">{label}</div>
      <div className="font-condensed font-bold text-xl text-brand-orange tabular-nums">
        {formatPrice(point.total)}
      </div>
      <div className="text-ink-secondary tabular-nums">
        {point.pedidos} {point.pedidos === 1 ? 'pedido' : 'pedidos'}
      </div>
    </div>
  );
};

interface PaymentTooltipProps {
  active?: boolean;
  payload?: { payload?: PaymentBreakdownPoint }[];
}

const PaymentChartTooltip = ({ active, payload }: PaymentTooltipProps) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const item = payload[0].payload;
  return (
    <div className="bg-surface-base border border-surface-line p-3 text-sm">
      <div className="font-bold text-ink-primary">{item.label}</div>
      <div className="font-condensed font-bold text-xl text-ink-primary tabular-nums mt-0.5">
        {formatPrice(item.amount)}
      </div>
      <div className="text-ink-secondary tabular-nums">
        {item.percentage.toFixed(1).replace('.', ',')}% · {item.count}{' '}
        {item.count === 1 ? 'pedido' : 'pedidos'}
      </div>
    </div>
  );
};

export const SalesAndPaymentsRow = ({
  salesSeries,
  grouping,
  paymentBreakdown,
  loading,
  hasSales,
}: SalesAndPaymentsRowProps) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Izquierda (2/3): Ventas por hora / día */}
      <section className="lg:col-span-2 bg-surface-card border border-surface-line p-5 flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-surface-line pb-3">
          <div>
            <h2 className="font-condensed font-bold text-2xl uppercase tracking-wide text-ink-primary">
              {grouping === 'HOUR' ? 'Ventas por hora' : 'Ventas por día'}
            </h2>
            <p className="text-sm text-ink-secondary">
              {grouping === 'HOUR'
                ? 'Facturación acumulada por franja horaria del día seleccionado'
                : 'Evolución diaria de facturación en el período seleccionado'}
            </p>
          </div>
          <span className="text-xs font-bold uppercase text-ink-secondary border border-surface-line px-2 py-1">
            {grouping === 'HOUR' ? 'Agrupado por hora' : 'Agrupado por día'}
          </span>
        </div>

        <div className="h-72 w-full min-w-0">
          {loading ? (
            <div className="h-full w-full bg-surface-base border border-surface-line flex items-center justify-center text-ink-secondary text-base">
              Cargando evolución de ventas...
            </div>
          ) : !hasSales ? (
            <div className="h-full w-full bg-surface-base border border-surface-line flex flex-col items-center justify-center p-6 text-center">
              <p className="text-ink-primary font-semibold text-base">
                Sin ventas registradas en este rango
              </p>
              <p className="text-ink-secondary text-sm mt-1">
                Cuando se cobren pedidos en el período elegido aparecerán aquí.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={salesSeries}
                margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--bz-surface-line)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--bz-ink-secondary)"
                  tick={{ fill: 'var(--bz-ink-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--bz-surface-line)' }}
                />
                <YAxis
                  stroke="var(--bz-ink-secondary)"
                  tick={{ fill: 'var(--bz-ink-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`
                  }
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bz-surface-line)', opacity: 0.35 }}
                  content={<SalesChartTooltip />}
                />
                <Bar
                  dataKey="total"
                  fill="var(--bz-brand-orange)"
                  maxBarSize={40}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Derecha (1/3): Donut Chart de Medios de Pago */}
      <section className="lg:col-span-1 bg-surface-card border border-surface-line p-5 flex flex-col gap-4 min-w-0">
        <div className="border-b border-surface-line pb-3">
          <h2 className="font-condensed font-bold text-2xl uppercase tracking-wide text-ink-primary">
            Medios de pago
          </h2>
          <p className="text-sm text-ink-secondary">
            Distribución por monto cobrado
          </p>
        </div>

        {loading ? (
          <div className="h-72 bg-surface-base border border-surface-line flex items-center justify-center text-ink-secondary text-base">
            Cargando medios de pago...
          </div>
        ) : paymentBreakdown.length === 0 ? (
          <div className="h-72 bg-surface-base border border-surface-line flex flex-col items-center justify-center p-6 text-center">
            <p className="text-ink-primary font-semibold text-base">
              Sin cobros en este rango
            </p>
            <p className="text-ink-secondary text-sm mt-1">
              El desglose por medio de pago aparecerá al registrar pedidos.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 flex-1 justify-between">
            <div className="h-48 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentBreakdown}
                    dataKey="amount"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="var(--bz-surface-card)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {paymentBreakdown.map((entry) => (
                      <Cell key={entry.method} fill={entry.colorVar} />
                    ))}
                  </Pie>
                  <Tooltip content={<PaymentChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Leyenda clara debajo con porcentaje y monto */}
            <div className="divide-y divide-surface-line border-t border-surface-line">
              {paymentBreakdown.map((entry) => (
                <div
                  key={entry.method}
                  className="py-2 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 shrink-0 border border-surface-line"
                      style={{ backgroundColor: entry.colorVar }}
                    />
                    <span className="font-bold text-ink-primary truncate">
                      {entry.label}
                    </span>
                    <span className="text-ink-secondary tabular-nums">
                      ({entry.percentage.toFixed(1).replace('.', ',')}%)
                    </span>
                  </div>
                  <span className="font-condensed font-bold text-lg text-ink-primary tabular-nums shrink-0">
                    {formatPrice(entry.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
