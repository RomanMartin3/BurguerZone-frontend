import { fetchIngredients } from './adminService';
import { fetchOrdersHistory } from './posService';
import type {
  CriticalStockItem,
  DashboardDatePreset,
  DashboardDateRange,
  DashboardMetricsData,
  PaymentBreakdownPoint,
  SalesGrouping,
  SalesPoint,
  StockSeverity,
  TopProductPoint,
} from '../types/dashboard';
import type { OrderPaymentMethod, SentOrder } from '../types/pos';
import { PAYMENT_METHOD_LABELS } from '../utils/formatters';

const SENT_ORDERS_STORAGE_KEY = 'burguerzone_pos_sent_orders_v1';

const PAYMENT_COLOR_VARS: Record<OrderPaymentMethod, string> = {
  EFECTIVO: 'var(--bz-payment-cash)',
  TRANSFERENCIA: 'var(--bz-payment-transfer)',
  MERCADO_PAGO: 'var(--bz-brand-cyan)',
  DEBITO: 'var(--bz-brand-orange)',
  CREDITO: 'var(--bz-brand-veggie)',
};

export const toLocalDateInput = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const parseLocalDateInput = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const getDashboardPresetRange = (preset: DashboardDatePreset): DashboardDateRange => {
  const today = new Date();
  const todayStr = toLocalDateInput(today);

  switch (preset) {
    case 'TODAY':
      return { from: todayStr, to: todayStr };
    case 'YESTERDAY': {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = toLocalDateInput(yesterday);
      return { from: yStr, to: yStr };
    }
    case 'LAST_7': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { from: toLocalDateInput(start), to: todayStr };
    }
    case 'THIS_MONTH': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: toLocalDateInput(start), to: todayStr };
    }
    case 'CUSTOM':
      return { from: todayStr, to: todayStr };
  }
};

const getPreviousRange = (range: DashboardDateRange): DashboardDateRange => {
  const fromDate = parseLocalDateInput(range.from);
  const toDate = parseLocalDateInput(range.to);
  const msPerDay = 24 * 60 * 60 * 1000;
  const spanDays = Math.max(
    1,
    Math.round((toDate.getTime() - fromDate.getTime()) / msPerDay) + 1
  );

  const prevTo = new Date(fromDate);
  prevTo.setDate(prevTo.getDate() - 1);

  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - (spanDays - 1));

  return {
    from: toLocalDateInput(prevFrom),
    to: toLocalDateInput(prevTo),
  };
};

const readLocalOrdersForRange = (range: DashboardDateRange): SentOrder[] => {
  try {
    const saved = localStorage.getItem(SENT_ORDERS_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as SentOrder[];
    return parsed.filter((o) => {
      const day = toLocalDateInput(new Date(o.createdAt));
      return day >= range.from && day <= range.to;
    });
  } catch {
    return [];
  }
};

const buildHourlySeries = (validOrders: SentOrder[]): SalesPoint[] => {
  const buckets = new Map<number, { total: number; pedidos: number }>();

  let minHour = 10;
  let maxHour = 23;

  validOrders.forEach((order) => {
    const hour = new Date(order.createdAt).getHours();
    if (hour < minHour) minHour = hour;
    if (hour > maxHour) maxHour = hour;
    const prev = buckets.get(hour) ?? { total: 0, pedidos: 0 };
    buckets.set(hour, {
      total: prev.total + order.totalAmount,
      pedidos: prev.pedidos + 1,
    });
  });

  const points: SalesPoint[] = [];
  for (let h = minHour; h <= maxHour; h++) {
    const data = buckets.get(h) ?? { total: 0, pedidos: 0 };
    points.push({
      label: `${String(h).padStart(2, '0')}:00`,
      total: data.total,
      pedidos: data.pedidos,
    });
  }
  return points;
};

const buildDailySeries = (
  validOrders: SentOrder[],
  range: DashboardDateRange
): SalesPoint[] => {
  const buckets = new Map<string, { total: number; pedidos: number }>();

  validOrders.forEach((order) => {
    const dayKey = toLocalDateInput(new Date(order.createdAt));
    const prev = buckets.get(dayKey) ?? { total: 0, pedidos: 0 };
    buckets.set(dayKey, {
      total: prev.total + order.totalAmount,
      pedidos: prev.pedidos + 1,
    });
  });

  const start = parseLocalDateInput(range.from);
  const end = parseLocalDateInput(range.to);
  const points: SalesPoint[] = [];

  const cursor = new Date(start);
  let guard = 0;
  while (cursor <= end && guard < 366) {
    const key = toLocalDateInput(cursor);
    const data = buckets.get(key) ?? { total: 0, pedidos: 0 };
    const dd = String(cursor.getDate()).padStart(2, '0');
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    points.push({
      label: `${dd}/${mm}`,
      total: data.total,
      pedidos: data.pedidos,
    });
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }

  return points;
};

const aggregateOrdersToMetrics = (
  currentOrders: SentOrder[],
  previousOrders: SentOrder[] | null,
  range: DashboardDateRange,
  source: 'api' | 'local'
): DashboardMetricsData => {
  // Excluimos pedidos anulados (modalidad Take Away 100% prepago)
  const validCurrent = currentOrders.filter((o) => o.status !== 'ANULADO');
  const entregadosCount = validCurrent.filter((o) => o.status === 'ENTREGADO').length;

  const totalFacturado = validCurrent.reduce((sum, o) => sum + o.totalAmount, 0);
  const cantidadPedidos = validCurrent.length;
  const ticketPromedio = cantidadPedidos > 0 ? totalFacturado / cantidadPedidos : 0;

  let previousTotalFacturado: number | null = null;
  let variationPercent: number | null = null;

  if (previousOrders !== null) {
    const validPrev = previousOrders.filter((o) => o.status !== 'ANULADO');
    previousTotalFacturado = validPrev.reduce((sum, o) => sum + o.totalAmount, 0);
    if (previousTotalFacturado > 0) {
      variationPercent =
        ((totalFacturado - previousTotalFacturado) / previousTotalFacturado) * 100;
    } else if (totalFacturado > 0) {
      variationPercent = 100;
    }
  }

  const grouping: SalesGrouping = range.from === range.to ? 'HOUR' : 'DAY';
  const salesSeries =
    grouping === 'HOUR'
      ? buildHourlySeries(validCurrent)
      : buildDailySeries(validCurrent, range);

  // Desglose por medio de pago
  const paymentMap = new Map<OrderPaymentMethod, { amount: number; count: number }>();
  validCurrent.forEach((order) => {
    const prev = paymentMap.get(order.paymentMethod) ?? { amount: 0, count: 0 };
    paymentMap.set(order.paymentMethod, {
      amount: prev.amount + order.totalAmount,
      count: prev.count + 1,
    });
  });

  const paymentBreakdown: PaymentBreakdownPoint[] = Array.from(paymentMap.entries())
    .map(([method, data]) => ({
      method,
      label: PAYMENT_METHOD_LABELS[method] ?? method,
      amount: data.amount,
      count: data.count,
      percentage: totalFacturado > 0 ? (data.amount / totalFacturado) * 100 : 0,
      colorVar: PAYMENT_COLOR_VARS[method] ?? 'var(--bz-brand-cyan)',
    }))
    .sort((a, b) => b.amount - a.amount);

  // Top productos más vendidos (Top 8)
  const productMap = new Map<string, { units: number; revenue: number }>();
  let totalUnitsSold = 0;

  validCurrent.forEach((order) => {
    order.items.forEach((item) => {
      totalUnitsSold += item.quantity;
      const key = item.itemNameSnapshot;
      const prev = productMap.get(key) ?? { units: 0, revenue: 0 };
      productMap.set(key, {
        units: prev.units + item.quantity,
        revenue: prev.revenue + item.lineTotal,
      });
    });
  });

  const topProducts: TopProductPoint[] = Array.from(productMap.entries())
    .map(([name, data]) => ({
      name,
      shortName: name.length > 26 ? `${name.slice(0, 24)}…` : name,
      units: data.units,
      revenue: data.revenue,
      percentage: totalUnitsSold > 0 ? (data.units / totalUnitsSold) * 100 : 0,
    }))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, 8);

  return {
    kpis: {
      totalFacturado,
      previousTotalFacturado,
      variationPercent,
      cantidadPedidos,
      entregadosCount,
      ticketPromedio,
    },
    grouping,
    salesSeries,
    paymentBreakdown,
    topProducts,
    source,
  };
};

export const fetchDashboardMetrics = async (
  range: DashboardDateRange
): Promise<DashboardMetricsData> => {
  const prevRange = getPreviousRange(range);
  const hasToken = Boolean(localStorage.getItem('token'));

  if (!hasToken) {
    const localCurr = readLocalOrdersForRange(range);
    const localPrev = readLocalOrdersForRange(prevRange);
    return aggregateOrdersToMetrics(localCurr, localPrev, range, 'local');
  }

  const [currRemote, prevRemote] = await Promise.all([
    fetchOrdersHistory({ from: range.from, to: range.to }),
    fetchOrdersHistory({ from: prevRange.from, to: prevRange.to }),
  ]);

  return aggregateOrdersToMetrics(currRemote ?? [], prevRemote ?? [], range, 'api');
};

export const fetchCriticalStockItems = async (): Promise<CriticalStockItem[]> => {
  if (!localStorage.getItem('token')) {
    return [];
  }

  const activeIngredients = await fetchIngredients(true);

  const items: CriticalStockItem[] = [];
  for (const ing of activeIngredients) {
    const min = ing.minStockAlert;
    const stock = ing.currentStock;

    let severity: StockSeverity | null = null;
    let relativeRatio = 1;

    if (stock <= 0) {
      severity = 'OUT_OF_STOCK';
      relativeRatio = -1;
    } else if (min > 0) {
      relativeRatio = stock / min;
      if (relativeRatio <= 0.5) {
        severity = 'CRITICAL';
      } else if (relativeRatio <= 1.15) {
        severity = 'LOW';
      }
    }

    if (severity) {
      items.push({
        id: ing.id,
        name: ing.name,
        unitOfMeasure: ing.unitOfMeasure,
        currentStock: stock,
        minStockAlert: min,
        relativeRatio,
        severity,
      });
    }
  }

  return items.sort(
    (a, b) => a.relativeRatio - b.relativeRatio || a.currentStock - b.currentStock
  );
};
