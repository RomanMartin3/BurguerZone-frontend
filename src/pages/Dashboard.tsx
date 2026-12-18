import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Calendar, AlertCircle } from 'lucide-react';
import {
  fetchCriticalStockItems,
  fetchDashboardMetrics,
  getDashboardPresetRange,
} from '../services/dashboardService';
import type {
  CriticalStockItem,
  DashboardDatePreset,
  DashboardDateRange,
  DashboardMetricsData,
} from '../types/dashboard';
import { DashboardKpiCards } from '../components/dashboard/DashboardKpiCards';
import { SalesAndPaymentsRow } from '../components/dashboard/SalesAndPaymentsRow';
import { ProductsAndStockRow } from '../components/dashboard/ProductsAndStockRow';

const DATE_PRESETS: { id: DashboardDatePreset; label: string }[] = [
  { id: 'TODAY', label: 'Hoy' },
  { id: 'YESTERDAY', label: 'Ayer' },
  { id: 'LAST_7', label: 'Últimos 7 días' },
  { id: 'THIS_MONTH', label: 'Este mes' },
  { id: 'CUSTOM', label: 'Rango personalizado' },
];

export const Dashboard = () => {
  const [preset, setPreset] = useState<DashboardDatePreset>('TODAY');
  const [dateRange, setDateRange] = useState<DashboardDateRange>(() =>
    getDashboardPresetRange('TODAY')
  );

  const [metrics, setMetrics] = useState<DashboardMetricsData | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState<boolean>(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  // Stock crítico refleja siempre el estado actual (no depende del rango de fechas)
  const [lowStockItems, setLowStockItems] = useState<CriticalStockItem[]>([]);
  const [loadingStock, setLoadingStock] = useState<boolean>(true);
  const [stockError, setStockError] = useState<string | null>(null);

  const loadMetrics = useCallback(async (range: DashboardDateRange) => {
    if (!range.from || !range.to) return;
    if (range.from > range.to) {
      setMetricsError('La fecha "Desde" no puede ser posterior a la fecha "Hasta".');
      return;
    }

    setLoadingMetrics(true);
    setMetricsError(null);
    try {
      const data = await fetchDashboardMetrics(range);
      setMetrics(data);
    } catch (err) {
      setMetricsError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las métricas del período seleccionado.'
      );
    } finally {
      setLoadingMetrics(false);
    }
  }, []);

  const loadStock = useCallback(async () => {
    setLoadingStock(true);
    setStockError(null);
    try {
      const items = await fetchCriticalStockItems();
      setLowStockItems(items);
    } catch (err) {
      setStockError(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar el stock actual de insumos.'
      );
    } finally {
      setLoadingStock(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics(dateRange);
  }, [dateRange, loadMetrics]);

  useEffect(() => {
    void loadStock();
  }, [loadStock]);

  const handleSelectPreset = (nextPreset: DashboardDatePreset) => {
    setPreset(nextPreset);
    if (nextPreset !== 'CUSTOM') {
      setDateRange(getDashboardPresetRange(nextPreset));
    }
  };

  const handleRefreshAll = () => {
    void loadMetrics(dateRange);
    void loadStock();
  };

  const hasSales = Boolean(metrics && metrics.kpis.cantidadPedidos > 0);

  return (
    <div className="w-full max-w-full flex flex-col gap-5 pb-6 bg-surface-base text-ink-primary overflow-x-hidden">
      {/* Header + Barra global de filtros */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-surface-line pb-4">
        <div>
          <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
            Dashboard
          </h1>
          <p className="text-base text-ink-secondary">
            Resumen operativo y ventas · Take Away
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((item) => {
              const active = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPreset(item.id)}
                  className={`px-3 py-2 border text-sm font-bold ${
                    active
                      ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                      : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {preset === 'CUSTOM' && (
            <div className="flex flex-wrap items-center gap-2 bg-surface-card border border-surface-line px-2.5 py-1.5">
              <Calendar size={16} className="text-ink-secondary shrink-0" />
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) =>
                  setDateRange((prev) => ({ ...prev, from: e.target.value }))
                }
                aria-label="Fecha desde"
                className="bg-surface-base border border-surface-line px-2 py-1 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-brand-cyan"
              />
              <span className="text-sm text-ink-secondary">a</span>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) =>
                  setDateRange((prev) => ({ ...prev, to: e.target.value }))
                }
                aria-label="Fecha hasta"
                className="bg-surface-base border border-surface-line px-2 py-1 text-sm text-ink-primary tabular-nums focus:outline-none focus:border-brand-cyan"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={loadingMetrics && loadingStock}
            className="px-3 py-2 border border-surface-line bg-surface-card text-ink-primary font-bold text-sm inline-flex items-center justify-center gap-1.5 hover:border-brand-cyan"
          >
            <RefreshCw size={15} />
            <span>Actualizar</span>
          </button>
        </div>
      </header>

      {/* Error global de métricas */}
      {metricsError && (
        <div
          role="alert"
          className="p-3 bg-surface-card border border-brand-danger flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-brand-danger font-bold text-base">
            <AlertCircle size={18} />
            <span>{metricsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadMetrics(dateRange)}
            className="px-3 py-1.5 border border-brand-danger text-brand-danger font-bold text-sm hover:bg-brand-danger hover:text-ink-primary"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Fila 1: 3 KPIs principales */}
      <DashboardKpiCards
        kpis={metrics?.kpis ?? null}
        loading={loadingMetrics}
      />

      {/* Fila 2: Ventas (2/3) + Medios de Pago Dona (1/3) */}
      <SalesAndPaymentsRow
        salesSeries={metrics?.salesSeries ?? []}
        grouping={metrics?.grouping ?? 'HOUR'}
        paymentBreakdown={metrics?.paymentBreakdown ?? []}
        loading={loadingMetrics}
        hasSales={hasSales}
      />

      {/* Fila 3: Productos más vendidos (1/2) + Stock Crítico actual (1/2) */}
      <ProductsAndStockRow
        topProducts={metrics?.topProducts ?? []}
        loadingMetrics={loadingMetrics}
        lowStockItems={lowStockItems}
        loadingStock={loadingStock}
        stockError={stockError}
      />
    </div>
  );
};

export default Dashboard;
