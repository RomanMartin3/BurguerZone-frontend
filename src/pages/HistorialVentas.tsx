import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  ArrowUpDown,
  Printer,
  FileText,
  Receipt,
  Ban,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  fetchOrdersHistory,
  fetchPrintPayload,
  updateOrderStatusRemote,
} from '../services/posService';
import type {
  KitchenPrintPayload,
  OrderPaymentMethod,
  OrderStatus,
  SentOrder,
  TicketBannerType,
} from '../types/pos';
import {
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../utils/formatters';
import {
  printCustomerReceipt80mm,
  printKitchenTicket80mm,
} from '../utils/thermalPrinter';
import { KitchenTicketModal } from '../components/pos/KitchenTicketModal';
import { ConfirmModal } from '../components/ui/ConfirmModal';

const SENT_ORDERS_STORAGE_KEY = 'burguerzone_pos_sent_orders_v1';
const PAGE_SIZE = 20;

type DatePreset = 'TODAY' | 'LAST_7' | 'THIS_MONTH' | 'ALL';
type SortField = 'orderNumber' | 'createdAt' | 'paymentMethod' | 'status' | 'totalAmount';
type SortDir = 'asc' | 'desc';

const toIsoDateInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPresetRange = (preset: DatePreset): { from: string; to: string } => {
  const today = new Date();
  const to = toIsoDateInput(today);
  switch (preset) {
    case 'TODAY':
      return { from: to, to };
    case 'LAST_7': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      return { from: toIsoDateInput(start), to };
    }
    case 'THIS_MONTH': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: toIsoDateInput(start), to };
    }
    case 'ALL':
      return { from: '', to: '' };
  }
};

const getStatusBadgeClasses = (status: OrderStatus): string => {
  switch (status) {
    case 'EN_PREPARACION':
      return 'border-brand-cyan text-brand-cyan';
    case 'LISTO':
      return 'border-brand-veggie text-brand-veggie';
    case 'ENTREGADO':
      return 'border-surface-line text-ink-secondary';
    case 'ANULADO':
      return 'border-brand-danger text-brand-danger';
  }
};

export const HistorialVentas = () => {
  const initialRange = getPresetRange('LAST_7');
  const [datePreset, setDatePreset] = useState<DatePreset>('LAST_7');
  const [fromDate, setFromDate] = useState<string>(initialRange.from);
  const [toDate, setToDate] = useState<string>(initialRange.to);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'TODOS'>('TODOS');
  const [paymentFilter, setPaymentFilter] = useState<OrderPaymentMethod | 'TODOS'>('TODOS');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [orders, setOrders] = useState<SentOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState<number>(0);

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<SentOrder | null>(null);
  const [ticketState, setTicketState] = useState<{
    payload: KitchenPrintPayload;
    banner: TicketBannerType;
  } | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const remote = await fetchOrdersHistory({
        from: fromDate || null,
        to: toDate || null,
        status: statusFilter === 'TODOS' ? null : statusFilter,
        paymentMethod: paymentFilter === 'TODOS' ? null : paymentFilter,
      });

      if (remote) {
        setOrders(remote);
      } else {
        const saved = localStorage.getItem(SENT_ORDERS_STORAGE_KEY);
        const parsed = saved ? (JSON.parse(saved) as SentOrder[]) : [];
        const localFiltered = parsed.filter((o) => {
          if (statusFilter !== 'TODOS' && o.status !== statusFilter) return false;
          if (paymentFilter !== 'TODOS' && o.paymentMethod !== paymentFilter) return false;
          const day = toIsoDateInput(new Date(o.createdAt));
          if (fromDate && day < fromDate) return false;
          if (toDate && day > toDate) return false;
          return true;
        });
        setOrders(localFiltered);
      }
      setPage(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el historial de pedidos. Verificá tu conexión.'
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, statusFilter, paymentFilter]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const applyPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const range = getPresetRange(preset);
    setFromDate(range.from);
    setToDate(range.to);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'createdAt' || field === 'totalAmount' ? 'desc' : 'asc');
    }
    setPage(0);
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = orders.filter((order) => {
      if (!q) return true;
      const itemsText = order.items.map((i) => i.itemNameSnapshot).join(' ');
      const haystack = `#${order.orderNumber} ${order.orderNumber} ${order.customerName} ${itemsText} ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`.toLowerCase();
      return haystack.includes(q);
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'orderNumber':
          cmp = a.orderNumber - b.orderNumber;
          break;
        case 'createdAt':
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'paymentMethod':
          cmp = a.paymentMethod.localeCompare(b.paymentMethod);
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'totalAmount':
          cmp = a.totalAmount - b.totalAmount;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [orders, searchQuery, sortDir, sortField]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedOrders = useMemo(
    () => filteredAndSorted.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredAndSorted, safePage]
  );

  const selectedOrder = useMemo(() => {
    if (selectedOrderId === null) return pagedOrders[0] ?? null;
    return filteredAndSorted.find((o) => o.id === selectedOrderId) ?? pagedOrders[0] ?? null;
  }, [filteredAndSorted, pagedOrders, selectedOrderId]);

  const summary = useMemo(() => {
    let validCount = 0;
    let cancelledCount = 0;
    let totalCollected = 0;
    const byPayment: Partial<Record<OrderPaymentMethod, number>> = {};

    filteredAndSorted.forEach((o) => {
      if (o.status === 'ANULADO') {
        cancelledCount += 1;
      } else {
        validCount += 1;
        totalCollected += o.totalAmount;
        byPayment[o.paymentMethod] = (byPayment[o.paymentMethod] ?? 0) + o.totalAmount;
      }
    });

    return { validCount, cancelledCount, totalCollected, byPayment };
  }, [filteredAndSorted]);

  const handleOpenOrPrintKitchenTicket = async (
    order: SentOrder,
    banner: TicketBannerType,
    directPrint: boolean
  ) => {
    setActionError(null);
    try {
      const isReprint = banner === 'REIMPRESIÓN' || banner === 'ANULADO' || banner === 'CAMBIO';
      const payload = await fetchPrintPayload(order, isReprint, banner);

      if (directPrint) {
        const result = printKitchenTicket80mm(payload, banner);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  printStatus: result.printed ? 'PRINTED' : 'FAILED',
                  printAttempts: payload.printAttempts,
                }
              : o
          )
        );
        if (!result.printed) {
          setActionError(result.errorMessage ?? `No se imprimió la comanda ${order.orderNumber}.`);
        }
        return;
      }

      setTicketState({ payload, banner });
    } catch {
      setActionError(`No se imprimió la comanda ${order.orderNumber}. Intentá reimprimir.`);
    }
  };

  const handlePrintCustomerReceipt = (order: SentOrder) => {
    setActionError(null);
    const result = printCustomerReceipt80mm(order);
    if (!result.printed) {
      setActionError(
        result.errorMessage ?? `No se imprimió el comprobante del pedido ${order.orderNumber}.`
      );
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!orderToCancel) return;
    const target = orderToCancel;
    setOrderToCancel(null);
    setActionError(null);

    try {
      const updated = await updateOrderStatusRemote(
        target.id,
        'ANULADO',
        target.syncedWithBackend
      );
      const cancelledOrder: SentOrder = updated ?? { ...target, status: 'ANULADO' };
      setOrders((prev) => prev.map((o) => (o.id === target.id ? cancelledOrder : o)));

      const payload = await fetchPrintPayload(cancelledOrder, true, 'ANULADO');
      setTicketState({ payload, banner: 'ANULADO' });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo anular el pedido.'
      );
    }
  };

  const handleModalPrintResult = (
    orderId: number,
    success: boolean,
    _banner: TicketBannerType
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, printStatus: success ? 'PRINTED' : 'FAILED' } : o
      )
    );
  };

  return (
    <div className="h-full flex flex-col bg-surface-base text-ink-primary gap-4 overflow-hidden">
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-surface-line pb-3 shrink-0">
        <div>
          <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
            Historial de Pedidos
          </h1>
          <p className="text-base text-ink-secondary">
            Consultá pedidos por fecha, medio de pago o estado, reimprimí comandas o anulá pedidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          disabled={loading}
          className="px-3 py-2 border border-surface-line bg-surface-card text-ink-primary font-bold text-base flex items-center gap-2 hover:border-brand-cyan"
        >
          <RefreshCw size={16} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Filtros de fecha, estado, medio de pago y búsqueda */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {(
          [
            { id: 'TODAY', label: 'Hoy' },
            { id: 'LAST_7', label: 'Últimos 7 días' },
            { id: 'THIS_MONTH', label: 'Este mes' },
            { id: 'ALL', label: 'Todo' },
          ] as { id: DatePreset; label: string }[]
        ).map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className={`px-3 py-2 border text-sm font-bold ${
              datePreset === preset.id
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            {preset.label}
          </button>
        ))}

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setDatePreset('ALL');
              setFromDate(e.target.value);
            }}
            aria-label="Fecha desde"
            className="px-2.5 py-2 bg-surface-card border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
          />
          <span className="text-ink-secondary text-sm">a</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setDatePreset('ALL');
              setToDate(e.target.value);
            }}
            aria-label="Fecha hasta"
            className="px-2.5 py-2 bg-surface-card border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'TODOS')}
          aria-label="Filtrar por estado"
          className="px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-sm font-semibold focus:outline-none focus:border-brand-cyan"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="EN_PREPARACION">En preparación</option>
          <option value="LISTO">Listo</option>
          <option value="ENTREGADO">Entregado</option>
          <option value="ANULADO">Anulado</option>
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as OrderPaymentMethod | 'TODOS')}
          aria-label="Filtrar por medio de pago"
          className="px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-sm font-semibold focus:outline-none focus:border-brand-cyan"
        >
          <option value="TODOS">Todos los pagos</option>
          <option value="EFECTIVO">Efectivo</option>
          <option value="TRANSFERENCIA">Transferencia</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Buscar # orden, cliente o producto..."
            className="w-full pl-9 pr-8 py-2 bg-surface-card border border-surface-line text-ink-primary text-sm placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Resumen operativo compacto del período filtrado */}
      <div className="px-4 py-2.5 bg-surface-card border border-surface-line flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <span className="text-xs uppercase font-bold text-ink-secondary block">
              Total cobrado (válidos)
            </span>
            <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
              {formatPrice(summary.totalCollected)}
            </span>
          </div>

          <div className="border-l border-surface-line pl-6">
            <span className="text-xs uppercase font-bold text-ink-secondary block">
              Pedidos
            </span>
            <span className="text-base font-bold text-ink-primary tabular-nums">
              {summary.validCount} cobrados
              {summary.cancelledCount > 0 ? (
                <span className="text-brand-danger ml-2">
                  · {summary.cancelledCount} anulados
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          {(Object.entries(summary.byPayment) as [OrderPaymentMethod, number][]).map(
            ([method, amount]) => (
              <div key={method} className="text-right">
                <span className="text-ink-secondary block text-xs uppercase font-semibold">
                  {PAYMENT_METHOD_LABELS[method]}
                </span>
                <span className="font-condensed font-bold text-lg text-ink-primary tabular-nums">
                  {formatPrice(amount)}
                </span>
              </div>
            )
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-surface-card border border-brand-danger text-brand-danger font-semibold text-base flex items-center justify-between gap-2 shrink-0"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="p-1 border border-brand-danger"
            aria-label="Cerrar error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Cuerpo dividido: Tabla (izq) + Detalle del pedido seleccionado (der) */}
      <div className="flex-1 flex gap-4 overflow-hidden min-h-0">
        {/* PANEL IZQUIERDO: TABLA ORDENABLE CON PAGINACIÓN */}
        <section className="flex-1 flex flex-col border border-surface-line bg-surface-card overflow-hidden">
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
                Cargando historial de pedidos...
              </div>
            ) : error ? (
              <div className="h-full flex flex-col items-center justify-center p-8 gap-3 text-center">
                <p className="text-brand-danger font-bold text-base">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadHistory()}
                  className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Reintentar
                </button>
              </div>
            ) : pagedOrders.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <p className="text-ink-primary font-semibold text-base">
                  No se encontraron pedidos para los filtros seleccionados.
                </p>
                <p className="text-ink-secondary text-base mt-1">
                  Probá ampliar el rango de fechas o limpiar la búsqueda.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
                  <tr className="text-sm uppercase tracking-wider text-ink-secondary">
                    <th className="py-3 px-4 text-left w-24">
                      <button
                        type="button"
                        onClick={() => toggleSort('orderNumber')}
                        className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                      >
                        <span>Orden</span>
                        <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-left w-40">
                      <button
                        type="button"
                        onClick={() => toggleSort('createdAt')}
                        className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                      >
                        <span>Fecha / Hora</span>
                        <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-left">
                      <button
                        type="button"
                        onClick={() => toggleSort('paymentMethod')}
                        className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                      >
                        <span>Pago / Cliente</span>
                        <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-left w-36">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                      >
                        <span>Estado</span>
                        <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right w-32">
                      <button
                        type="button"
                        onClick={() => toggleSort('totalAmount')}
                        className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                      >
                        <span>Total</span>
                        <ArrowUpDown size={13} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-line">
                  {pagedOrders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    const fechaHora = new Date(order.createdAt).toLocaleString('es-AR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    });

                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`cursor-pointer border-l-4 ${
                          isSelected
                            ? 'border-l-brand-cyan bg-surface-base'
                            : 'border-l-transparent hover:bg-surface-base/50'
                        }`}
                      >
                        <td className="py-3 px-4 font-condensed font-bold text-2xl tabular-nums text-ink-primary">
                          #{order.orderNumber}
                        </td>
                        <td className="py-3 px-4 text-sm text-ink-secondary tabular-nums">
                          {fechaHora}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-base font-semibold text-ink-primary">
                            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                          </div>
                          {order.customerName && (
                            <div className="text-sm text-ink-secondary truncate max-w-[200px]">
                              {order.customerName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 text-xs font-bold uppercase border ${getStatusBadgeClasses(order.status)}`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-condensed font-bold text-2xl tabular-nums text-ink-primary">
                          {formatPrice(order.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Paginación */}
          {filteredAndSorted.length > PAGE_SIZE && (
            <div className="px-4 py-2.5 bg-surface-base border-t border-surface-line flex items-center justify-between text-sm shrink-0">
              <span className="text-ink-secondary tabular-nums">
                Página {safePage + 1} de {totalPages} · {filteredAndSorted.length} pedidos
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1.5 border border-surface-line bg-surface-card text-ink-primary font-bold flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2.5 py-1.5 border border-surface-line bg-surface-card text-ink-primary font-bold flex items-center gap-1 disabled:opacity-40"
                >
                  <span>Siguiente</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* PANEL DERECHO: DETALLE COMPLETO DEL PEDIDO SELECCIONADO */}
        <aside className="w-[430px] xl:w-[470px] border border-surface-line bg-surface-card flex flex-col shrink-0 overflow-hidden">
          {!selectedOrder ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-ink-secondary">
              <Receipt size={40} className="mb-3 opacity-50" />
              <p className="text-base font-semibold text-ink-primary">
                Seleccioná un pedido de la lista
              </p>
              <p className="text-sm mt-1">
                Vas a ver el detalle completo de ítems, modificadores y opciones de reimpresión o anulación.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-surface-line bg-surface-base shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-condensed font-bold text-3xl text-ink-primary tabular-nums">
                      Pedido #{selectedOrder.orderNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-sm font-bold uppercase border ${getStatusBadgeClasses(selectedOrder.status)}`}
                    >
                      {ORDER_STATUS_LABELS[selectedOrder.status]}
                    </span>
                  </div>
                  <span className="text-sm font-bold uppercase text-ink-secondary">
                    Take Away
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-ink-secondary">
                  <div>
                    Fecha:{' '}
                    <span className="text-ink-primary font-semibold tabular-nums">
                      {new Date(selectedOrder.createdAt).toLocaleString('es-AR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div>
                    Pago:{' '}
                    <span className="text-ink-primary font-semibold">
                      {PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}
                    </span>
                  </div>
                  {selectedOrder.customerName && (
                    <div>
                      Cliente:{' '}
                      <span className="text-ink-primary font-semibold">
                        {selectedOrder.customerName}
                      </span>
                    </div>
                  )}
                  {selectedOrder.sesionCajaId !== null && (
                    <div>
                      Turno caja:{' '}
                      <span className="text-ink-primary font-semibold tabular-nums">
                        #{selectedOrder.sesionCajaId}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Ítems y modificadores */}
              <div className="flex-1 overflow-y-auto p-4 divide-y divide-surface-line">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-condensed font-bold text-xl text-ink-primary leading-tight">
                          {item.quantity}x {item.itemNameSnapshot}
                        </div>
                        <div className="text-sm text-ink-secondary tabular-nums">
                          Unitario: {formatPrice(item.unitPriceSnapshot)}
                        </div>
                      </div>
                      <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums shrink-0">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>

                    {item.modifiers.length > 0 && (
                      <ul className="mt-1.5 pl-4 space-y-0.5 border-l border-surface-line text-sm">
                        {item.modifiers.map((mod) => (
                          <li
                            key={mod.id}
                            className="flex items-center justify-between text-ink-secondary font-semibold"
                          >
                            <span>{mod.modifierNameSnapshot}</span>
                            {mod.extraPriceSnapshot > 0 && (
                              <span className="tabular-nums text-ink-primary">
                                +{formatPrice(mod.extraPriceSnapshot)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}

                {selectedOrder.kitchenNotes && (
                  <div className="pt-3 mt-2">
                    <span className="text-xs uppercase font-bold text-ink-secondary block">
                      Nota de cocina
                    </span>
                    <p className="text-base text-ink-primary font-semibold mt-0.5">
                      {selectedOrder.kitchenNotes}
                    </p>
                  </div>
                )}
              </div>

              {/* Total + Acciones */}
              <div className="p-4 border-t border-surface-line bg-surface-base space-y-3 shrink-0">
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-bold uppercase text-ink-secondary">
                    Total del pedido
                  </span>
                  <span className="font-condensed font-bold text-4xl text-ink-primary tabular-nums">
                    {formatPrice(selectedOrder.totalAmount)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleOpenOrPrintKitchenTicket(selectedOrder, null, false)
                    }
                    className="py-2.5 px-3 border border-surface-line bg-surface-card text-ink-primary font-bold text-sm flex items-center justify-center gap-1.5 hover:border-brand-cyan hover:text-brand-cyan"
                  >
                    <FileText size={16} />
                    <span>Ver comanda</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void handleOpenOrPrintKitchenTicket(selectedOrder, 'REIMPRESIÓN', true)
                    }
                    className="py-2.5 px-3 border border-surface-line bg-surface-card text-ink-primary font-bold text-sm flex items-center justify-center gap-1.5 hover:border-brand-cyan hover:text-brand-cyan"
                  >
                    <Printer size={16} />
                    <span>Reimprimir comanda</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrintCustomerReceipt(selectedOrder)}
                    className="py-2.5 px-3 border border-surface-line bg-surface-card text-ink-primary font-bold text-sm flex items-center justify-center gap-1.5 hover:border-brand-cyan hover:text-brand-cyan col-span-2"
                  >
                    <Receipt size={16} />
                    <span>Imprimir comprobante cliente (80 mm)</span>
                  </button>
                </div>

                {selectedOrder.status !== 'ANULADO' && (
                  <button
                    type="button"
                    onClick={() => setOrderToCancel(selectedOrder)}
                    className="w-full py-2.5 px-4 border border-brand-danger text-brand-danger font-bold text-base flex items-center justify-center gap-2 hover:bg-brand-danger hover:text-ink-primary"
                  >
                    <Ban size={18} />
                    <span>Anular pedido</span>
                  </button>
                )}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Confirmación obligatoria antes de anular */}
      <ConfirmModal
        isOpen={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        onConfirm={() => void handleConfirmCancelOrder()}
        titulo={
          orderToCancel
            ? `¿Anular pedido #${orderToCancel.orderNumber}?`
            : '¿Anular pedido?'
        }
        mensaje="Se devolverá el stock de insumos descontado en la base de datos y se emitirá la comanda encabezada ANULADO."
        textoConfirmar="Sí, anular pedido"
      />

      {/* Vista previa e impresión 80 mm de Comanda de Cocina */}
      <KitchenTicketModal
        payload={ticketState?.payload ?? null}
        initialBanner={ticketState?.banner}
        onClose={() => setTicketState(null)}
        onPrintResult={handleModalPrintResult}
      />
    </div>
  );
};

export default HistorialVentas;
