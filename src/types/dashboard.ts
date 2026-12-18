import type { UnitOfMeasure } from './admin';
import type { OrderPaymentMethod } from './pos';

export type DashboardDatePreset = 'TODAY' | 'YESTERDAY' | 'LAST_7' | 'THIS_MONTH' | 'CUSTOM';

export type SalesGrouping = 'HOUR' | 'DAY';

export interface DashboardDateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

export interface DashboardKpis {
  totalFacturado: number;
  previousTotalFacturado: number | null;
  variationPercent: number | null;
  cantidadPedidos: number;
  entregadosCount: number;
  ticketPromedio: number;
}

export interface SalesPoint {
  label: string;
  total: number;
  pedidos: number;
}

export interface PaymentBreakdownPoint {
  method: OrderPaymentMethod;
  label: string;
  amount: number;
  percentage: number;
  count: number;
  colorVar: string;
}

export interface TopProductPoint {
  name: string;
  shortName: string;
  units: number;
  revenue: number;
  percentage: number;
}

export type StockSeverity = 'OUT_OF_STOCK' | 'CRITICAL' | 'LOW';

export interface CriticalStockItem {
  id: number;
  name: string;
  unitOfMeasure: UnitOfMeasure;
  currentStock: number;
  minStockAlert: number;
  relativeRatio: number;
  severity: StockSeverity;
}

export interface DashboardMetricsData {
  kpis: DashboardKpis;
  grouping: SalesGrouping;
  salesSeries: SalesPoint[];
  paymentBreakdown: PaymentBreakdownPoint[];
  topProducts: TopProductPoint[];
  source: 'api' | 'local';
}
