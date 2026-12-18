import type { CartLineItem, ModifierOption, OrderPaymentMethod, OrderStatus } from '../types/pos';

export const formatPrice = (amount: number): string => {
  return `$${Math.round(amount).toLocaleString('es-AR')}`;
};

export const getLineUnitTotal = (item: Pick<CartLineItem, 'unitPrice' | 'modifiers'>): number => {
  const extras = item.modifiers.reduce((sum, mod) => sum + mod.extraPrice, 0);
  return item.unitPrice + extras;
};

export const getLineSubtotal = (item: CartLineItem): number => {
  return getLineUnitTotal(item) * item.quantity;
};

export const formatDisplayProductName = (item: Pick<CartLineItem, 'productName' | 'variantLabel' | 'isVeggie'>): string => {
  const veggieSuffix = item.isVeggie ? ' VEGGIE' : '';
  const showVariant = item.variantLabel !== 'UNICA';
  const variantPart = showVariant ? ` (${item.variantLabel})` : '';
  return `${item.productName}${veggieSuffix}${variantPart}`;
};

export const formatModifierKitchenLabel = (modifier: ModifierOption): string => {
  const upper = modifier.name.toUpperCase();
  if (modifier.type === 'REMOVAL') {
    return upper.startsWith('SIN ') ? upper : `SIN ${upper}`;
  }
  if (modifier.type === 'ADDITION') {
    return upper.startsWith('EXTRA ') ? upper : `EXTRA ${upper}`;
  }
  return upper;
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo',
  ENTREGADO: 'Entregado',
  ANULADO: 'Anulado',
};

export const PAYMENT_METHOD_LABELS: Record<OrderPaymentMethod, string> = {
  EFECTIVO: 'Efectivo',
  MERCADO_PAGO: 'Mercado Pago',
  DEBITO: 'Débito',
  CREDITO: 'Crédito',
  TRANSFERENCIA: 'Transferencia',
};
