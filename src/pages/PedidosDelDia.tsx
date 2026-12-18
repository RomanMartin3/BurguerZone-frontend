import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Printer,
  FileText,
  CheckCircle2,
  PackageCheck,
  Ban,
  AlertCircle,
  Edit3,
  X,
} from 'lucide-react';
import {
  fetchOrders,
  fetchPrintPayload,
  updateOrderStatusRemote,
} from '../services/posService';
import type {
  KitchenPrintPayload,
  OrderStatus,
  SentOrder,
  TicketBannerType,
} from '../types/pos';
import {
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../utils/formatters';
import { printKitchenTicket80mm } from '../utils/thermalPrinter';
import { KitchenTicketModal } from '../components/pos/KitchenTicketModal';
import { ConfirmModal } from '../components/ui/ConfirmModal';

const SENT_ORDERS_STORAGE_KEY = 'burguerzone_pos_sent_orders_v1';

type StatusFilter = 'TODOS' | OrderStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'EN_PREPARACION', label: 'En preparación' },
  { value: 'LISTO', label: 'Listo' },
  { value: 'ENTREGADO', label: 'Entregado' },
  { value: 'ANULADO', label: 'Anulado' },
];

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

const isSameLocalDay = (isoDate: string): boolean => {
  const date = new Date(isoDate);
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
};

export const PedidosDelDia = () => {
  const [orders, setOrders] = useState<SentOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('TODOS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyToday, setOnlyToday] = useState<boolean>(true);

  const [orderToCancel, setOrderToCancel] = useState<SentOrder | null>(null);
  const [ticketState, setTicketState] = useState<{
    payload: KitchenPrintPayload;
    banner: TicketBannerType;
  } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const remote = await fetchOrders(null);
      if (remote) {
        setOrders(remote);
        localStorage.setItem(SENT_ORDERS_STORAGE_KEY, JSON.stringify(remote));
      } else {
        const saved = localStorage.getItem(SENT_ORDERS_STORAGE_KEY);
        setOrders(saved ? (JSON.parse(saved) as SentOrder[]) : []);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los pedidos del día. Verificá tu conexión.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const baseOrders = useMemo(() => {
    if (!onlyToday) return orders;
    return orders.filter((o) => isSameLocalDay(o.createdAt));
  }, [orders, onlyToday]);

  const countsByStatus = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      TODOS: baseOrders.length,
      EN_PREPARACION: 0,
      LISTO: 0,
      ENTREGADO: 0,
      ANULADO: 0,
    };
    baseOrders.forEach((o) => {
      counts[o.status] += 1;
    });
    return counts;
  }, [baseOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseOrders.filter((order) => {
      if (statusFilter !== 'TODOS' && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const itemsText = order.items.map((i) => i.itemNameSnapshot).join(' ');
      const haystack = `#${order.orderNumber} ${order.orderNumber} ${order.customerName} ${itemsText}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [baseOrders, searchQuery, statusFilter]);

  const failedPrintOrders = useMemo(
    () => baseOrders.filter((o) => o.printStatus === 'FAILED' && o.status !== 'ANULADO'),
    [baseOrders]
  );

  const handleStatusChange = async (order: SentOrder, nextStatus: OrderStatus) => {
    setActionError(null);
    try {
      const updated = await updateOrderStatusRemote(
        order.id,
        nextStatus,
        order.syncedWithBackend
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? updated ?? { ...o, status: nextStatus } : o))
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo cambiar el estado del pedido.'
      );
    }
  };

  const handleOpenOrPrintTicket = async (
    order: SentOrder,
    banner: TicketBannerType,
    directPrint: boolean
  ) => {
    setActionError(null);
    try {
      const isReprint = banner === 'REIMPRESIÓN' || banner === 'CAMBIO' || banner === 'ANULADO';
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
          setActionError(result.errorMessage ?? `No se imprimió la comanda ${order.orderNumber}`);
        }
        return;
      }

      setTicketState({ payload, banner });
    } catch {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, printStatus: 'FAILED' } : o))
      );
      setActionError(`No se imprimió la comanda ${order.orderNumber}. Intentá reimprimir.`);
    }
  };

  const handleConfirmCancel = async () => {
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-line pb-4 shrink-0">
        <div>
          <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
            Pedidos del día
          </h1>
          <p className="text-base text-ink-secondary">
            Seguimiento de estados, cambio rápido, reimpresión y comandas de cocina (80 mm).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyToday((prev) => !prev)}
            className={`px-3 py-2 border text-base font-bold ${
              onlyToday
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            {onlyToday ? 'Mostrando: Hoy' : 'Mostrando: Historial completo'}
          </button>

          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="px-3 py-2 border border-surface-line bg-surface-card text-ink-primary font-bold text-base flex items-center gap-2 hover:border-brand-cyan"
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Aviso explícito si falló la impresión de alguna comanda */}
      {failedPrintOrders.length > 0 && (
        <div
          role="alert"
          className="p-3 bg-surface-card border border-brand-danger flex flex-wrap items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2 text-brand-danger font-bold text-base">
            <AlertCircle size={18} />
            <span>
              No se imprimió la comanda {failedPrintOrders[0].orderNumber}. Revisá la impresora térmica.
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              void handleOpenOrPrintTicket(failedPrintOrders[0], 'REIMPRESIÓN', true)
            }
            className="px-3 py-1.5 border border-brand-danger text-brand-danger font-bold text-sm flex items-center gap-1.5 hover:bg-brand-danger hover:text-ink-primary"
          >
            <Printer size={15} />
            <span>Reimprimir comanda {failedPrintOrders[0].orderNumber}</span>
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-3 bg-surface-card border border-brand-danger text-brand-danger font-semibold text-base flex items-center justify-between gap-3 shrink-0"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="p-1 border border-brand-danger"
            aria-label="Descartar aviso"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filtros de estado + búsqueda */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-2 border text-base font-bold flex items-center gap-2 ${
                  active
                    ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                    : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
                }`}
              >
                <span>{f.label}</span>
                <span className="tabular-nums text-sm opacity-80">
                  ({countsByStatus[f.value]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar # orden, cliente o producto..."
            className="w-full pl-10 pr-8 py-2 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
              aria-label="Limpiar búsqueda"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Tabla principal de pedidos */}
      <div className="flex-1 overflow-auto border border-surface-line bg-surface-card">
        {loading ? (
          <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
            Cargando pedidos...
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center p-8 gap-3 text-center">
            <p className="text-brand-danger font-bold text-base">{error}</p>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
            >
              Reintentar
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <p className="text-ink-primary font-semibold text-base">
              No hay pedidos para mostrar con los filtros actuales.
            </p>
            <p className="text-ink-secondary text-base mt-1">
              Los pedidos cobrados desde Caja aparecerán acá de inmediato.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
              <tr className="text-left text-sm uppercase tracking-wider text-ink-secondary">
                <th className="py-3 px-4 font-bold w-24">Orden</th>
                <th className="py-3 px-4 font-bold w-28">Hora</th>
                <th className="py-3 px-4 font-bold">Detalle y modificadores</th>
                <th className="py-3 px-4 font-bold w-40">Estado</th>
                <th className="py-3 px-4 font-bold text-right w-36">Total</th>
                <th className="py-3 px-4 font-bold text-right w-[360px]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-line">
              {filteredOrders.map((order) => {
                const hora = new Date(order.createdAt).toLocaleTimeString('es-AR', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const isCancelled = order.status === 'ANULADO';

                return (
                  <tr key={order.id} className="hover:bg-surface-base/50 align-top">
                    <td className="py-3 px-4">
                      <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
                        #{order.orderNumber}
                      </span>
                      <div className="text-sm text-ink-secondary">Take Away</div>
                    </td>

                    <td className="py-3 px-4 tabular-nums">
                      <div className="font-semibold text-base text-ink-primary">{hora}</div>
                      <div className="text-sm text-ink-secondary">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {order.customerName && (
                        <div className="text-sm text-ink-secondary mb-1">
                          Cliente:{' '}
                          <span className="text-ink-primary font-bold">{order.customerName}</span>
                        </div>
                      )}
                      <ul className="space-y-1">
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-condensed font-bold text-xl text-ink-primary">
                              {item.quantity}x {item.itemNameSnapshot}
                            </span>
                            {item.modifiers.length > 0 && (
                              <ul className="pl-4 text-sm text-ink-secondary font-semibold">
                                {item.modifiers.map((mod) => (
                                  <li key={mod.id}>{mod.modifierNameSnapshot}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                      {order.kitchenNotes && (
                        <div className="mt-1.5 text-sm font-semibold text-ink-secondary">
                          Nota: <span className="text-ink-primary">{order.kitchenNotes}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 text-sm font-bold uppercase border ${getStatusBadgeClasses(order.status)}`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                      {order.printStatus === 'FAILED' && (
                        <div className="mt-1.5 text-sm font-bold text-brand-danger">
                          Error de impresión
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
                        {formatPrice(order.totalAmount)}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {order.status === 'EN_PREPARACION' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(order, 'LISTO')}
                            className="px-2.5 py-1.5 border border-brand-veggie text-brand-veggie text-sm font-bold flex items-center gap-1 hover:bg-brand-veggie/15"
                          >
                            <CheckCircle2 size={15} />
                            <span>Listo</span>
                          </button>
                        )}

                        {order.status === 'LISTO' && (
                          <button
                            type="button"
                            onClick={() => void handleStatusChange(order, 'ENTREGADO')}
                            className="px-2.5 py-1.5 border border-brand-cyan text-brand-cyan text-sm font-bold flex items-center gap-1 hover:bg-brand-cyan/15"
                          >
                            <PackageCheck size={15} />
                            <span>Entregar</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleOpenOrPrintTicket(order, null, false)}
                          className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-primary text-sm font-semibold flex items-center gap-1 hover:border-ink-secondary"
                        >
                          <FileText size={15} />
                          <span>Comanda</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenOrPrintTicket(order, 'REIMPRESIÓN', true)}
                          className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-primary text-sm font-semibold flex items-center gap-1 hover:border-brand-cyan hover:text-brand-cyan"
                        >
                          <Printer size={15} />
                          <span>Reimprimir</span>
                        </button>

                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => void handleOpenOrPrintTicket(order, 'CAMBIO', false)}
                            className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-secondary text-sm font-semibold flex items-center gap-1 hover:border-brand-cyan hover:text-brand-cyan"
                          >
                            <Edit3 size={15} />
                            <span>Cambio</span>
                          </button>
                        )}

                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => setOrderToCancel(order)}
                            className="px-2.5 py-1.5 border border-brand-danger text-brand-danger text-sm font-bold flex items-center gap-1 hover:bg-brand-danger hover:text-ink-primary"
                          >
                            <Ban size={15} />
                            <span>Anular</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Confirmación obligatoria antes de anular pedido enviado */}
      <ConfirmModal
        isOpen={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        onConfirm={() => void handleConfirmCancel()}
        titulo={
          orderToCancel
            ? `¿Anular pedido #${orderToCancel.orderNumber}?`
            : '¿Anular pedido?'
        }
        mensaje="Se emitirá una comanda de cocina encabezada ANULADO y se restituirá el stock descontado."
        textoConfirmar="Sí, anular pedido"
      />

      {/* Vista previa e impresión 80 mm */}
      <KitchenTicketModal
        payload={ticketState?.payload ?? null}
        initialBanner={ticketState?.banner}
        onClose={() => setTicketState(null)}
        onPrintResult={handleModalPrintResult}
      />
    </div>
  );
};

export default PedidosDelDia;
