import { apiFetch } from './api';
import type {
  CartLineItem,
  ChoiceGroup,
  CreateOrderRequest,
  KitchenPrintPayload,
  MenuCatalogResponse,
  MenuCategory,
  MenuProduct,
  ModifierOption,
  OrderItemSnapshot,
  OrderPaymentMethod,
  OrderStatus,
  RequiredChoiceRule,
  SentOrder,
  TicketBannerType,
} from '../types/pos';
import {
  formatDisplayProductName,
  formatModifierKitchenLabel,
  getLineSubtotal,
  getLineUnitTotal,
} from '../utils/formatters';

interface ApiModifierDTO {
  id: number;
  name: string;
  type: ModifierOption['type'];
  extraPrice: number;
}

interface ApiVariantDTO {
  id: number;
  label: string;
  price: number;
  displayOrder: number;
}

interface ApiMenuItemDTO {
  id: number;
  categoryId: number;
  categoryName?: string;
  name: string;
  description?: string | null;
  isVeggie: boolean;
  isCombo: boolean;
  displayOrder: number;
  variants: ApiVariantDTO[];
  modifierIds?: number[];
  modifiers?: ApiModifierDTO[];
}

interface ApiCatalogCategoryDTO {
  id: number;
  name: string;
  displayOrder: number;
  items: ApiMenuItemDTO[];
}

interface ApiMenuCatalogDTO {
  categories: ApiCatalogCategoryDTO[];
  modifiers: ApiModifierDTO[];
}

interface ApiOrderResponseDTO {
  id: number;
  sesionCajaId: number;
  orderNumber: number;
  customerName: string | null;
  status: OrderStatus;
  paymentMethod: SentOrder['paymentMethod'];
  totalAmount: number;
  kitchenNotes: string | null;
  printStatus: SentOrder['printStatus'];
  printAttempts: number;
  createdAt: string;
  items: OrderItemSnapshot[];
}

const inferChoiceGroup = (mod: Pick<ModifierOption, 'name' | 'type'>): ChoiceGroup | undefined => {
  if (mod.type !== 'CHOICE') return undefined;
  const upper = mod.name.toUpperCase();
  if (upper.includes('PAN ')) return 'PAN';
  return 'ADEREZO';
};

const inferRequiredChoice = (
  modifierIds: number[],
  modifierMap: Map<number, ModifierOption>
): RequiredChoiceRule | undefined => {
  const mods = modifierIds
    .map((id) => modifierMap.get(id))
    .filter((m): m is ModifierOption => Boolean(m));

  if (mods.some((m) => m.choiceGroup === 'PAN')) {
    return {
      group: 'PAN',
      label: 'Elegir pan obligatorio',
      mode: 'SINGLE',
    };
  }

  if (mods.some((m) => m.choiceGroup === 'ADEREZO')) {
    return {
      group: 'ADEREZO',
      label: 'Elegir aderezos (o Sin aderezos)',
      mode: 'MULTI',
    };
  }

  return undefined;
};

const mapApiCatalog = (raw: ApiMenuCatalogDTO): MenuCatalogResponse => {
  const modifiers: ModifierOption[] = (raw.modifiers ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    type: m.type,
    extraPrice: Number(m.extraPrice ?? 0),
    choiceGroup: inferChoiceGroup(m),
  }));

  const modifierMap = new Map<number, ModifierOption>(modifiers.map((m) => [m.id, m]));

  const categories: MenuCategory[] = (raw.categories ?? []).map((cat) => ({
    id: cat.id,
    name: cat.name,
    displayOrder: cat.displayOrder,
    items: (cat.items ?? []).map((item): MenuProduct => {
      const modIds =
        item.modifierIds ??
        (item.modifiers ? item.modifiers.map((m) => m.id) : []);

      return {
        id: item.id,
        categoryId: item.categoryId,
        categoryName: item.categoryName ?? cat.name,
        name: item.name,
        description: item.description ?? undefined,
        isVeggie: Boolean(item.isVeggie),
        isCombo: Boolean(item.isCombo),
        displayOrder: item.displayOrder,
        variants: (item.variants ?? []).map((v) => ({
          id: v.id,
          label: v.label,
          price: Number(v.price),
          displayOrder: v.displayOrder,
        })),
        modifierIds: modIds,
        requiredChoice: inferRequiredChoice(modIds, modifierMap),
      };
    }),
  }));

  return {
    categories,
    modifiers,
    source: 'api',
  };
};

const mapApiOrder = (raw: ApiOrderResponseDTO): SentOrder => ({
  id: raw.id,
  sesionCajaId: raw.sesionCajaId,
  orderNumber: raw.orderNumber,
  customerName: raw.customerName ?? '',
  kitchenNotes: raw.kitchenNotes ?? '',
  status: raw.status,
  paymentMethod: raw.paymentMethod,
  totalAmount: Number(raw.totalAmount),
  printStatus: raw.printStatus,
  printAttempts: raw.printAttempts,
  createdAt: raw.createdAt,
  items: (raw.items ?? []).map((item) => ({
    ...item,
    unitPriceSnapshot: Number(item.unitPriceSnapshot),
    lineTotal: Number(item.lineTotal),
    modifiers: (item.modifiers ?? []).map((mod) => ({
      ...mod,
      extraPriceSnapshot: Number(mod.extraPriceSnapshot),
    })),
  })),
  syncedWithBackend: true,
});

const LOCAL_MODIFIERS: ModifierOption[] = [
  { id: 1, name: 'PAN FRANCÉS', type: 'CHOICE', extraPrice: 0, choiceGroup: 'PAN' },
  { id: 2, name: 'PAN ÁRABE', type: 'CHOICE', extraPrice: 0, choiceGroup: 'PAN' },
  { id: 3, name: 'MAYONESA', type: 'CHOICE', extraPrice: 0, choiceGroup: 'ADEREZO' },
  { id: 4, name: 'KETCHUP', type: 'CHOICE', extraPrice: 0, choiceGroup: 'ADEREZO' },
  { id: 5, name: 'MOSTAZA', type: 'CHOICE', extraPrice: 0, choiceGroup: 'ADEREZO' },
  { id: 6, name: 'CHIMICHURRI', type: 'CHOICE', extraPrice: 0, choiceGroup: 'ADEREZO' },
  { id: 7, name: 'SALSA CRIOLLA', type: 'CHOICE', extraPrice: 0, choiceGroup: 'ADEREZO' },
  { id: 8, name: 'SIN CEBOLLA', type: 'REMOVAL', extraPrice: 0 },
  { id: 9, name: 'SIN TOMATE', type: 'REMOVAL', extraPrice: 0 },
  { id: 10, name: 'SIN LECHUGA', type: 'REMOVAL', extraPrice: 0 },
  { id: 11, name: 'SIN ADEREZOS', type: 'REMOVAL', extraPrice: 0 },
  { id: 12, name: 'AGREGADO DE PAPAS', type: 'ADDITION', extraPrice: 2000 },
];

const BURGER_MODIFIER_IDS = [8, 9, 10, 11, 12];
const LOMO_CLASICO_MODIFIER_IDS = [1, 2, 8, 9, 10, 11, 12];
const LOMO_PALTA_MODIFIER_IDS = [8, 9, 10, 11, 12];
const CHORI_MODIFIER_IDS = [3, 4, 5, 6, 7, 11, 12];

const LOCAL_CATEGORIES: MenuCategory[] = [
  {
    id: 1,
    name: 'Burgers',
    displayOrder: 1,
    items: [
      {
        id: 1,
        categoryId: 1,
        name: 'Clásica',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 101, label: 'SIMPLE', price: 8000, displayOrder: 1 },
          { id: 102, label: 'DOBLE', price: 10000, displayOrder: 2 },
        ],
      },
      {
        id: 2,
        categoryId: 1,
        name: 'Zone',
        isVeggie: false,
        isCombo: false,
        displayOrder: 2,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 103, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 104, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
      {
        id: 3,
        categoryId: 1,
        name: 'Tropical',
        isVeggie: false,
        isCombo: false,
        displayOrder: 3,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 105, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 106, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
      {
        id: 4,
        categoryId: 1,
        name: 'Napolitana',
        isVeggie: false,
        isCombo: false,
        displayOrder: 4,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 107, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 108, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
      {
        id: 5,
        categoryId: 1,
        name: 'Chesse',
        isVeggie: false,
        isCombo: false,
        displayOrder: 5,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 109, label: 'SIMPLE', price: 6500, displayOrder: 1 },
          { id: 110, label: 'DOBLE', price: 8500, displayOrder: 2 },
        ],
      },
      {
        id: 6,
        categoryId: 1,
        name: 'Libra',
        isVeggie: false,
        isCombo: false,
        displayOrder: 6,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 111, label: 'SIMPLE', price: 8000, displayOrder: 1 },
          { id: 112, label: 'DOBLE', price: 10000, displayOrder: 2 },
        ],
      },
      {
        id: 7,
        categoryId: 1,
        name: 'Candy Fort',
        isVeggie: false,
        isCombo: false,
        displayOrder: 7,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 113, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 114, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
      {
        id: 8,
        categoryId: 1,
        name: 'Burger XL',
        isVeggie: false,
        isCombo: false,
        displayOrder: 8,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 115, label: 'UNICA', price: 8000, displayOrder: 1 }],
      },
      {
        id: 9,
        categoryId: 1,
        name: 'Especial XL',
        isVeggie: false,
        isCombo: false,
        displayOrder: 9,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 116, label: 'UNICA', price: 9000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 2,
    name: 'Veggie',
    displayOrder: 2,
    items: [
      {
        id: 10,
        categoryId: 2,
        name: 'Clásica',
        description: 'Medallón de lenteja',
        isVeggie: true,
        isCombo: false,
        displayOrder: 1,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 201, label: 'SIMPLE', price: 8000, displayOrder: 1 },
          { id: 202, label: 'DOBLE', price: 10000, displayOrder: 2 },
        ],
      },
      {
        id: 11,
        categoryId: 2,
        name: 'Tropical',
        description: 'Medallón de lenteja',
        isVeggie: true,
        isCombo: false,
        displayOrder: 2,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 203, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 204, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
      {
        id: 12,
        categoryId: 2,
        name: 'Napolitana',
        description: 'Medallón de lenteja',
        isVeggie: true,
        isCombo: false,
        displayOrder: 3,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [
          { id: 205, label: 'SIMPLE', price: 8500, displayOrder: 1 },
          { id: 206, label: 'DOBLE', price: 10500, displayOrder: 2 },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'Lomos',
    displayOrder: 3,
    items: [
      {
        id: 13,
        categoryId: 3,
        name: 'Lomo Clásico',
        description: 'Elegir pan francés o árabe',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: LOMO_CLASICO_MODIFIER_IDS,
        requiredChoice: {
          group: 'PAN',
          label: 'Elegir pan obligatorio',
          mode: 'SINGLE',
        },
        variants: [{ id: 301, label: 'UNICA', price: 14000, displayOrder: 1 }],
      },
      {
        id: 14,
        categoryId: 3,
        name: 'Lomo Palta',
        isVeggie: false,
        isCombo: false,
        displayOrder: 2,
        modifierIds: LOMO_PALTA_MODIFIER_IDS,
        variants: [{ id: 302, label: 'UNICA', price: 15000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 4,
    name: 'Choripán',
    displayOrder: 4,
    items: [
      {
        id: 15,
        categoryId: 4,
        name: 'Chori',
        description: 'Elegir aderezos o sin aderezos',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: CHORI_MODIFIER_IDS,
        requiredChoice: {
          group: 'ADEREZO',
          label: 'Elegir aderezos (o Sin aderezos)',
          mode: 'MULTI',
        },
        variants: [{ id: 401, label: 'UNICA', price: 9000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 5,
    name: 'Pizzas',
    displayOrder: 5,
    items: [
      {
        id: 16,
        categoryId: 5,
        name: 'Muzzarella',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: [],
        variants: [{ id: 501, label: 'UNICA', price: 9000, displayOrder: 1 }],
      },
      {
        id: 17,
        categoryId: 5,
        name: 'Especial',
        isVeggie: false,
        isCombo: false,
        displayOrder: 2,
        modifierIds: [],
        variants: [{ id: 502, label: 'UNICA', price: 10000, displayOrder: 1 }],
      },
      {
        id: 18,
        categoryId: 5,
        name: 'Super especial',
        isVeggie: false,
        isCombo: false,
        displayOrder: 3,
        modifierIds: [],
        variants: [{ id: 503, label: 'UNICA', price: 10500, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 6,
    name: 'Papas',
    displayOrder: 6,
    items: [
      {
        id: 19,
        categoryId: 6,
        name: 'Papas Fritas',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: [],
        variants: [
          { id: 601, label: 'CHICAS', price: 4000, displayOrder: 1 },
          { id: 602, label: 'GRANDES', price: 7000, displayOrder: 2 },
        ],
      },
      {
        id: 20,
        categoryId: 6,
        name: 'Agregado de papas',
        isVeggie: false,
        isCombo: false,
        displayOrder: 2,
        modifierIds: [],
        variants: [{ id: 603, label: 'UNICA', price: 2000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 7,
    name: 'Empanadas',
    displayOrder: 7,
    items: [
      {
        id: 21,
        categoryId: 7,
        name: 'Carne',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: [],
        variants: [{ id: 701, label: 'UNICA', price: 10000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 8,
    name: 'Zone Kids',
    displayOrder: 8,
    items: [
      {
        id: 22,
        categoryId: 8,
        name: 'Zone Kids',
        isVeggie: false,
        isCombo: false,
        displayOrder: 1,
        modifierIds: [8, 9, 10, 11],
        variants: [{ id: 801, label: 'UNICA', price: 10000, displayOrder: 1 }],
      },
    ],
  },
  {
    id: 9,
    name: 'Promos Club Zone',
    displayOrder: 9,
    items: [
      {
        id: 23,
        categoryId: 9,
        name: 'Promo Clásica c/ Chesse',
        description: 'Clásica SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 1,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 901, label: 'UNICA', price: 13500, displayOrder: 1 }],
      },
      {
        id: 24,
        categoryId: 9,
        name: 'Promo Zone c/ Chesse',
        description: 'Zone SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 2,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 902, label: 'UNICA', price: 14000, displayOrder: 1 }],
      },
      {
        id: 25,
        categoryId: 9,
        name: 'Promo Tropical c/ Chesse',
        description: 'Tropical SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 3,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 903, label: 'UNICA', price: 14000, displayOrder: 1 }],
      },
      {
        id: 26,
        categoryId: 9,
        name: 'Promo Napolitana c/ Chesse',
        description: 'Napolitana SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 4,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 904, label: 'UNICA', price: 14000, displayOrder: 1 }],
      },
      {
        id: 27,
        categoryId: 9,
        name: 'Promo Libra c/ Chesse',
        description: 'Libra SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 5,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 905, label: 'UNICA', price: 13500, displayOrder: 1 }],
      },
      {
        id: 28,
        categoryId: 9,
        name: 'Promo Candy Fort c/ Chesse',
        description: 'Candy Fort SIMPLE + Chesse SIMPLE',
        isVeggie: false,
        isCombo: true,
        displayOrder: 6,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 906, label: 'UNICA', price: 14000, displayOrder: 1 }],
      },
      {
        id: 29,
        categoryId: 9,
        name: 'Promo Clásica c/ Papas Chicas',
        description: 'Clásica SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 7,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 907, label: 'UNICA', price: 11000, displayOrder: 1 }],
      },
      {
        id: 30,
        categoryId: 9,
        name: 'Promo Zone c/ Papas Chicas',
        description: 'Zone SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 8,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 908, label: 'UNICA', price: 11500, displayOrder: 1 }],
      },
      {
        id: 31,
        categoryId: 9,
        name: 'Promo Tropical c/ Papas Chicas',
        description: 'Tropical SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 9,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 909, label: 'UNICA', price: 11500, displayOrder: 1 }],
      },
      {
        id: 32,
        categoryId: 9,
        name: 'Promo Napolitana c/ Papas Chicas',
        description: 'Napolitana SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 10,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 910, label: 'UNICA', price: 11500, displayOrder: 1 }],
      },
      {
        id: 33,
        categoryId: 9,
        name: 'Promo Libra c/ Papas Chicas',
        description: 'Libra SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 11,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 911, label: 'UNICA', price: 11000, displayOrder: 1 }],
      },
      {
        id: 34,
        categoryId: 9,
        name: 'Promo Candy Fort c/ Papas Chicas',
        description: 'Candy Fort SIMPLE + Papas Chicas',
        isVeggie: false,
        isCombo: true,
        displayOrder: 12,
        modifierIds: BURGER_MODIFIER_IDS,
        variants: [{ id: 912, label: 'UNICA', price: 11500, displayOrder: 1 }],
      },
    ],
  },
];

export const fetchMenuCatalog = async (): Promise<MenuCatalogResponse> => {
  if (!localStorage.getItem('token')) {
    return {
      categories: LOCAL_CATEGORIES,
      modifiers: LOCAL_MODIFIERS,
      source: 'local',
    };
  }

  const response = await apiFetch<ApiMenuCatalogDTO>('/v1/menu');
  if (!response || !Array.isArray(response.categories)) {
    throw new Error('Respuesta inválida al cargar la carta desde el servidor.');
  }
  return mapApiCatalog(response);
};

export interface OrderHistoryFilters {
  sesionCajaId?: number | null;
  status?: OrderStatus | null;
  paymentMethod?: OrderPaymentMethod | null;
  from?: string | null;
  to?: string | null;
}

export const fetchOrders = async (sesionCajaId?: number | null): Promise<SentOrder[] | null> => {
  return fetchOrdersHistory({ sesionCajaId });
};

export const fetchOrdersHistory = async (
  filters: OrderHistoryFilters = {}
): Promise<SentOrder[] | null> => {
  if (!localStorage.getItem('token')) {
    return null;
  }

  const params = new URLSearchParams();
  if (filters.sesionCajaId) params.set('sesionCajaId', String(filters.sesionCajaId));
  if (filters.status) params.set('status', filters.status);
  if (filters.paymentMethod) params.set('paymentMethod', filters.paymentMethod);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await apiFetch<ApiOrderResponseDTO[]>(`/v1/orders${query}`);
  return response.map(mapApiOrder);
};

export const submitOrder = async (
  payload: CreateOrderRequest,
  cartItems: CartLineItem[],
  totalAmount: number,
  nextLocalNumber: number
): Promise<{ order: SentOrder; printPayload: KitchenPrintPayload | null; printError: boolean }> => {
  const hasToken = Boolean(localStorage.getItem('token'));

  if (hasToken) {
    const created = await apiFetch<ApiOrderResponseDTO>('/v1/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const mappedOrder = mapApiOrder(created);

    try {
      const printPayload = await apiFetch<KitchenPrintPayload>(
        `/v1/orders/${mappedOrder.id}/print-payload?reprint=false`
      );
      return {
        order: {
          ...mappedOrder,
          printStatus: 'PRINTED',
          printAttempts: printPayload.printAttempts,
        },
        printPayload,
        printError: false,
      };
    } catch {
      return {
        order: {
          ...mappedOrder,
          printStatus: 'FAILED',
        },
        printPayload: null,
        printError: true,
      };
    }
  }

  // Modo sin sesión iniciada (pruebas locales sin token)
  const localItems: OrderItemSnapshot[] = cartItems.map((line, index) => ({
    id: index + 1,
    variantId: line.variantId,
    itemNameSnapshot: formatDisplayProductName(line),
    quantity: line.quantity,
    unitPriceSnapshot: getLineUnitTotal(line),
    lineTotal: getLineSubtotal(line),
    modifiers: line.modifiers.map((mod, mIdx) => ({
      id: mIdx + 1,
      modifierId: mod.id,
      modifierNameSnapshot: formatModifierKitchenLabel(mod),
      extraPriceSnapshot: mod.extraPrice,
    })),
  }));

  const localOrder: SentOrder = {
    id: Date.now(),
    sesionCajaId: payload.sesionCajaId,
    orderNumber: nextLocalNumber,
    customerName: payload.customerName,
    kitchenNotes: payload.kitchenNotes,
    status: 'EN_PREPARACION',
    paymentMethod: payload.paymentMethod,
    totalAmount,
    printStatus: 'PRINTED',
    printAttempts: 1,
    createdAt: new Date().toISOString(),
    items: localItems,
    syncedWithBackend: false,
  };

  const localPrintPayload: KitchenPrintPayload = {
    orderId: localOrder.id,
    orderNumber: localOrder.orderNumber,
    modality: 'TAKE AWAY',
    headerBanner: null,
    createdAt: localOrder.createdAt,
    customerName: localOrder.customerName || null,
    kitchenNotes: localOrder.kitchenNotes || null,
    printAttempts: 1,
    items: localItems.map((item) => ({
      quantity: item.quantity,
      itemName: item.itemNameSnapshot,
      modifiers: item.modifiers.map((m) => m.modifierNameSnapshot),
    })),
  };

  return {
    order: localOrder,
    printPayload: localPrintPayload,
    printError: false,
  };
};

export const updateOrderStatusRemote = async (
  orderId: number,
  status: OrderStatus,
  syncedWithBackend: boolean
): Promise<SentOrder | null> => {
  if (!syncedWithBackend || !localStorage.getItem('token')) return null;

  const updated = await apiFetch<ApiOrderResponseDTO>(`/v1/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return mapApiOrder(updated);
};

export const fetchPrintPayload = async (
  order: SentOrder,
  reprint: boolean,
  overrideBanner?: TicketBannerType
): Promise<KitchenPrintPayload> => {
  if (order.syncedWithBackend && localStorage.getItem('token')) {
    const data = await apiFetch<KitchenPrintPayload>(
      `/v1/orders/${order.id}/print-payload?reprint=${reprint ? 'true' : 'false'}`
    );
    return {
      ...data,
      headerBanner: overrideBanner !== undefined ? overrideBanner : data.headerBanner,
    };
  }

  const headerBanner =
    overrideBanner !== undefined
      ? overrideBanner
      : order.status === 'ANULADO'
      ? 'ANULADO'
      : reprint
      ? 'REIMPRESIÓN'
      : null;

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    modality: 'TAKE AWAY',
    headerBanner,
    createdAt: order.createdAt,
    customerName: order.customerName || null,
    kitchenNotes: order.kitchenNotes || null,
    printAttempts: order.printAttempts + 1,
    items: order.items.map((item) => ({
      quantity: item.quantity,
      itemName: item.itemNameSnapshot,
      modifiers: item.modifiers.map((m) => m.modifierNameSnapshot),
    })),
  };
};
