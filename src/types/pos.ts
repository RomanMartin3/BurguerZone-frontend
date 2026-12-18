export type ModifierType = 'ADDITION' | 'REMOVAL' | 'CHOICE';

export type OrderStatus = 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'ANULADO';

export type OrderPaymentMethod =
  | 'EFECTIVO'
  | 'MERCADO_PAGO'
  | 'DEBITO'
  | 'CREDITO'
  | 'TRANSFERENCIA';

export type PrintStatus = 'PENDING' | 'PRINTED' | 'FAILED';

export type TicketBannerType = 'CAMBIO' | 'ANULADO' | 'REIMPRESIÓN' | null;

export type ChoiceGroup = 'PAN' | 'ADEREZO';

export interface ModifierOption {
  id: number;
  name: string;
  type: ModifierType;
  extraPrice: number;
  choiceGroup?: ChoiceGroup;
}

export interface MenuVariant {
  id: number;
  label: string;
  price: number;
  displayOrder: number;
}

export interface RequiredChoiceRule {
  group: ChoiceGroup;
  label: string;
  mode: 'SINGLE' | 'MULTI';
}

export interface MenuProduct {
  id: number;
  categoryId: number;
  categoryName?: string;
  name: string;
  description?: string;
  isVeggie: boolean;
  isCombo: boolean;
  displayOrder: number;
  variants: MenuVariant[];
  modifierIds: number[];
  requiredChoice?: RequiredChoiceRule;
}

export interface MenuCategory {
  id: number;
  name: string;
  displayOrder: number;
  items: MenuProduct[];
}

export interface MenuCatalogResponse {
  categories: MenuCategory[];
  modifiers: ModifierOption[];
  source: 'api' | 'local';
}

export interface CartLineItem {
  lineId: string;
  productId: number;
  variantId: number;
  productName: string;
  variantLabel: string;
  isVeggie: boolean;
  isCombo: boolean;
  unitPrice: number;
  quantity: number;
  modifiers: ModifierOption[];
}

export interface OrderItemModifierSnapshot {
  id: number;
  modifierId: number;
  modifierNameSnapshot: string;
  extraPriceSnapshot: number;
}

export interface OrderItemSnapshot {
  id: number;
  variantId: number;
  itemNameSnapshot: string;
  quantity: number;
  unitPriceSnapshot: number;
  lineTotal: number;
  modifiers: OrderItemModifierSnapshot[];
}

export interface SentOrder {
  id: number;
  sesionCajaId: number | null;
  orderNumber: number;
  customerName: string;
  kitchenNotes: string;
  status: OrderStatus;
  paymentMethod: OrderPaymentMethod;
  totalAmount: number;
  printStatus: PrintStatus;
  printAttempts: number;
  createdAt: string;
  items: OrderItemSnapshot[];
  syncedWithBackend: boolean;
}

export interface CreateOrderRequest {
  sesionCajaId: number | null;
  customerName: string;
  kitchenNotes: string;
  paymentMethod: OrderPaymentMethod;
  items: {
    variantId: number;
    quantity: number;
    modifierIds: number[];
  }[];
}

export interface KitchenPrintItem {
  quantity: number;
  itemName: string;
  modifiers: string[];
}

export interface KitchenPrintPayload {
  orderId: number;
  orderNumber: number;
  modality: string;
  headerBanner: string | null;
  createdAt: string;
  customerName: string | null;
  kitchenNotes: string | null;
  printAttempts: number;
  items: KitchenPrintItem[];
}
