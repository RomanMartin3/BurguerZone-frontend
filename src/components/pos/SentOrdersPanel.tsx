import { Printer, Ban, FileText, CheckCircle2, PackageCheck, Edit3 } from 'lucide-react';
import type { OrderStatus, SentOrder } from '../../types/pos';
import {
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/formatters';

interface SentOrdersPanelProps {
  orders: SentOrder[];
  loading: boolean;
  onChangeStatus: (orderId: number, status: OrderStatus) => void;
  onRequestCancel: (order: SentOrder) => void;
  onReprint: (order: SentOrder) => void;
  onPrintChange: (order: SentOrder) => void;
  onInspectTicket: (order: SentOrder) => void;
}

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

export const SentOrdersPanel = ({
  orders,
  loading,
  onChangeStatus,
  onRequestCancel,
  onReprint,
  onPrintChange,
  onInspectTicket,
}: SentOrdersPanelProps) => {
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-ink-secondary text-base">
        Cargando pedidos del turno...
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-ink-primary font-semibold text-base">
          Todavía no hay pedidos enviados en este turno
        </p>
        <p className="text-ink-secondary text-base mt-1">
          Cuando cobres un pedido aparecerá acá para seguimiento, reimpresión o anulación.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-surface-line">
      {orders.map((order) => {
        const hora = new Date(order.createdAt).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const isCancelled = order.status === 'ANULADO';

        return (
          <div key={order.id} className="p-3 space-y-2">
            {order.printStatus === 'FAILED' && (
              <div
                role="alert"
                className="p-2 border border-brand-danger bg-surface-base flex items-center justify-between gap-2"
              >
                <span className="text-brand-danger text-sm font-semibold">
                  No se imprimió la comanda {order.orderNumber}
                </span>
                <button
                  type="button"
                  onClick={() => onReprint(order)}
                  className="px-2 py-1 border border-brand-danger text-brand-danger text-sm font-bold hover:bg-brand-danger hover:text-ink-primary"
                >
                  Reimprimir
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums">
                  #{order.orderNumber}
                </span>
                <span
                  className={`px-2 py-0.5 text-sm font-bold uppercase border ${getStatusBadgeClasses(order.status)}`}
                >
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>
              <div className="text-right">
                <span className="font-condensed font-bold text-xl text-ink-primary tabular-nums">
                  {formatPrice(order.totalAmount)}
                </span>
                <p className="text-sm text-ink-secondary">
                  {hora} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </p>
              </div>
            </div>

            {order.customerName && (
              <p className="text-sm text-ink-secondary">
                Cliente: <span className="text-ink-primary font-semibold">{order.customerName}</span>
              </p>
            )}

            <ul className="space-y-1 text-base">
              {order.items.map((item) => (
                <li key={item.id} className="text-ink-primary leading-snug">
                  <span className="font-condensed font-bold">{item.quantity}x </span>
                  <span className="font-condensed font-bold">{item.itemNameSnapshot}</span>
                  {item.modifiers.length > 0 && (
                    <ul className="pl-4 text-sm text-ink-secondary">
                      {item.modifiers.map((mod) => (
                        <li key={mod.id}>{mod.modifierNameSnapshot}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              {order.status === 'EN_PREPARACION' && (
                <button
                  type="button"
                  onClick={() => onChangeStatus(order.id, 'LISTO')}
                  className="px-3 py-1.5 border border-brand-veggie text-brand-veggie text-sm font-bold flex items-center gap-1.5 hover:bg-brand-veggie/15"
                >
                  <CheckCircle2 size={15} />
                  <span>Marcar Listo</span>
                </button>
              )}

              {order.status === 'LISTO' && (
                <button
                  type="button"
                  onClick={() => onChangeStatus(order.id, 'ENTREGADO')}
                  className="px-3 py-1.5 border border-brand-cyan text-brand-cyan text-sm font-bold flex items-center gap-1.5 hover:bg-brand-cyan/15"
                >
                  <PackageCheck size={15} />
                  <span>Entregar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onInspectTicket(order)}
                className="px-3 py-1.5 border border-surface-line text-ink-primary text-sm font-semibold flex items-center gap-1.5 hover:border-ink-secondary"
              >
                <FileText size={15} />
                <span>Comanda</span>
              </button>

              <button
                type="button"
                onClick={() => onReprint(order)}
                className="px-3 py-1.5 border border-surface-line text-ink-primary text-sm font-semibold flex items-center gap-1.5 hover:border-ink-secondary"
              >
                <Printer size={15} />
                <span>Reimprimir</span>
              </button>

              {!isCancelled && (
                <button
                  type="button"
                  onClick={() => onPrintChange(order)}
                  className="px-3 py-1.5 border border-surface-line text-ink-secondary text-sm font-semibold flex items-center gap-1.5 hover:border-brand-cyan hover:text-brand-cyan"
                >
                  <Edit3 size={15} />
                  <span>Cambio</span>
                </button>
              )}

              {!isCancelled && (
                <button
                  type="button"
                  onClick={() => onRequestCancel(order)}
                  className="px-3 py-1.5 border border-brand-danger text-brand-danger text-sm font-bold flex items-center gap-1.5 ml-auto hover:bg-brand-danger hover:text-ink-primary"
                >
                  <Ban size={15} />
                  <span>Anular pedido</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
