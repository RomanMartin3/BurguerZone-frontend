import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Minus,
  X,
  RotateCcw,
  AlertCircle,
  Printer,
  ClipboardList,
  ShoppingBag,
  DollarSign,
  ArrowLeftRight,
} from 'lucide-react';
import { useCaja } from '../context/CajaContext';
import {
  fetchMenuCatalog,
  fetchOrders,
  fetchPrintPayload,
  submitOrder,
  updateOrderStatusRemote,
} from '../services/posService';
import type {
  CartLineItem,
  KitchenPrintPayload,
  MenuCategory,
  MenuProduct,
  MenuVariant,
  ModifierOption,
  OrderPaymentMethod,
  OrderStatus,
  SentOrder,
  TicketBannerType,
} from '../types/pos';
import {
  formatDisplayProductName,
  formatModifierKitchenLabel,
  formatPrice,
  getLineSubtotal,
  PAYMENT_METHOD_LABELS,
} from '../utils/formatters';
import { printKitchenTicket80mm } from '../utils/thermalPrinter';
import { ModifierPanel } from '../components/pos/ModifierPanel';
import { KitchenTicketModal } from '../components/pos/KitchenTicketModal';
import { SentOrdersPanel } from '../components/pos/SentOrdersPanel';
import { ConfirmModal } from '../components/ui/ConfirmModal';

const CART_STORAGE_KEY = 'burguerzone_pos_cart_v1';
const SENT_ORDERS_STORAGE_KEY = 'burguerzone_pos_sent_orders_v1';

const PAYMENT_METHODS: OrderPaymentMethod[] = [
  'EFECTIVO',
  'TRANSFERENCIA',
];

interface UndoEntry {
  item: CartLineItem;
  index: number;
}

interface ModifierDialogState {
  mode: 'ADD' | 'EDIT';
  product: MenuProduct;
  variant: MenuVariant;
  lineId?: string;
  initialModifierIds: number[];
}

const buildModifierKey = (modifiers: ModifierOption[]): string =>
  modifiers
    .map((m) => m.id)
    .sort((a, b) => a - b)
    .join(',');

const PuntoDeVenta = () => {
  const { cajaActual } = useCaja();

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [allModifiers, setAllModifiers] = useState<ModifierOption[]>([]);
  const [catalogSource, setCatalogSource] = useState<'api' | 'local'>('local');
  const [loadingMenu, setLoadingMenu] = useState<boolean>(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [activeCategoryId, setActiveCategoryId] = useState<number>(1);
  const [filterText, setFilterText] = useState<string>('');

  const [cart, setCart] = useState<CartLineItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartLineItem[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [undoEntry, setUndoEntry] = useState<UndoEntry | null>(null);

  const [customerName, setCustomerName] = useState<string>('');
  const [kitchenNotes, setKitchenNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('EFECTIVO');
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  const [rightTab, setRightTab] = useState<'CURRENT' | 'SENT'>('CURRENT');
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const [sentOrders, setSentOrders] = useState<SentOrder[]>(() => {
    try {
      const saved = localStorage.getItem(SENT_ORDERS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as SentOrder[]) : [];
    } catch {
      return [];
    }
  });

  const [modifierDialog, setModifierDialog] = useState<ModifierDialogState | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<SentOrder | null>(null);
  const [ticketState, setTicketState] = useState<{
    payload: KitchenPrintPayload;
    banner: TicketBannerType;
  } | null>(null);

  const filterInputRef = useRef<HTMLInputElement>(null);
  const notesInputRef = useRef<HTMLInputElement>(null);

  const loadCatalog = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const data = await fetchMenuCatalog();
      setCategories(data.categories);
      setAllModifiers(data.modifiers);
      setCatalogSource(data.source);
      if (data.categories.length > 0) {
        setActiveCategoryId((prev) =>
          data.categories.some((c) => c.id === prev) ? prev : data.categories[0].id
        );
      }

      // Si la carta vino del backend, reconciliamos cualquier ítem viejo guardado en localStorage
      if (data.source === 'api') {
        const validVariantIds = new Set<number>();
        const variantByKey = new Map<string, { product: MenuProduct; variant: MenuVariant }>();
        const modifierByName = new Map<string, ModifierOption>();

        data.modifiers.forEach((m) => {
          modifierByName.set(m.name.trim().toUpperCase(), m);
        });

        data.categories.forEach((cat) => {
          cat.items.forEach((product) => {
            product.variants.forEach((variant) => {
              validVariantIds.add(variant.id);
              const key = `${product.name.trim().toLowerCase()}|${product.isVeggie}|${variant.label.trim().toUpperCase()}`;
              variantByKey.set(key, { product, variant });
            });
          });
        });

        setCart((prev) => {
          if (prev.length === 0) return prev;
          let changed = false;
          const reconciled: CartLineItem[] = [];

          for (const line of prev) {
            if (validVariantIds.has(line.variantId)) {
              reconciled.push(line);
              continue;
            }
            changed = true;
            const key = `${line.productName.trim().toLowerCase()}|${line.isVeggie}|${line.variantLabel.trim().toUpperCase()}`;
            const match = variantByKey.get(key);
            if (!match) {
              continue;
            }
            const remappedModifiers = line.modifiers
              .map((m) => modifierByName.get(m.name.trim().toUpperCase()))
              .filter((m): m is ModifierOption => Boolean(m));

            reconciled.push({
              ...line,
              productId: match.product.id,
              variantId: match.variant.id,
              unitPrice: match.variant.price,
              modifiers: remappedModifiers,
            });
          }

          return changed ? reconciled : prev;
        });
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo cargar la carta. Reintentá.';
      setMenuError(message);
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  const loadSentOrders = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    setLoadingOrders(true);
    try {
      const remoteOrders = await fetchOrders(cajaActual?.id ?? null);
      if (remoteOrders) {
        setSentOrders(remoteOrders);
      }
    } catch {
      // Mantiene los pedidos visibles en pantalla si el servidor no responde temporalmente
    } finally {
      setLoadingOrders(false);
    }
  }, [cajaActual]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    void loadSentOrders();
  }, [loadSentOrders]);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(SENT_ORDERS_STORAGE_KEY, JSON.stringify(sentOrders));
  }, [sentOrders]);

  const productById = useMemo(() => {
    const map = new Map<number, MenuProduct>();
    categories.forEach((cat) => {
      cat.items.forEach((item) => map.set(item.id, item));
    });
    return map;
  }, [categories]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeCategoryId) ?? categories[0] ?? null,
    [categories, activeCategoryId]
  );

  const visibleProducts = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    if (!query) {
      return activeCategory
        ? [...activeCategory.items].sort((a, b) => a.displayOrder - b.displayOrder)
        : [];
    }

    const matches: MenuProduct[] = [];
    categories
      .slice()
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .forEach((cat) => {
        cat.items
          .slice()
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .forEach((item) => {
            const haystack = `${item.name} ${item.description ?? ''} ${cat.name} ${
              item.isVeggie ? 'veggie lenteja' : ''
            }`.toLowerCase();
            if (haystack.includes(query)) {
              matches.push(item);
            }
          });
      });
    return matches;
  }, [activeCategory, categories, filterText]);

  const tableLayoutMode = useMemo<'SIMPLE_DOBLE' | 'CHICAS_GRANDES' | 'SINGLE'>(() => {
    if (filterText.trim().length > 0) return 'SIMPLE_DOBLE';
    if (!activeCategory) return 'SIMPLE_DOBLE';

    const hasSimpleOrDoble = activeCategory.items.some((i) =>
      i.variants.some((v) => v.label === 'SIMPLE' || v.label === 'DOBLE')
    );
    if (hasSimpleOrDoble) return 'SIMPLE_DOBLE';

    const hasChicasOrGrandes = activeCategory.items.some((i) =>
      i.variants.some((v) => v.label === 'CHICAS' || v.label === 'GRANDES')
    );
    if (hasChicasOrGrandes) return 'CHICAS_GRANDES';

    return 'SINGLE';
  }, [activeCategory, filterText]);

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + getLineSubtotal(item), 0),
    [cart]
  );

  const totalUnits = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const nextOrderNumber = useMemo(() => {
    const maxNumber = sentOrders.reduce((max, o) => Math.max(max, o.orderNumber), 0);
    return maxNumber + 1;
  }, [sentOrders]);

  const failedPrintOrders = useMemo(
    () => sentOrders.filter((o) => o.printStatus === 'FAILED' && o.status !== 'ANULADO'),
    [sentOrders]
  );

  const inPrepCount = useMemo(
    () => sentOrders.filter((o) => o.status === 'EN_PREPARACION').length,
    [sentOrders]
  );

  const addLineToCart = useCallback(
    (product: MenuProduct, variant: MenuVariant, modifiers: ModifierOption[]) => {
      const modKey = buildModifierKey(modifiers);
      setOrderError(null);
      setOrderNotice(null);
      setUndoEntry(null);

      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (line) =>
            line.variantId === variant.id && buildModifierKey(line.modifiers) === modKey
        );

        if (existingIndex >= 0) {
          const updated = [...prev];
          const target = updated[existingIndex];
          updated[existingIndex] = { ...target, quantity: target.quantity + 1 };
          setSelectedLineId(target.lineId);
          return updated;
        }

        const newLine: CartLineItem = {
          lineId: `${variant.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: variant.label,
          isVeggie: product.isVeggie,
          isCombo: product.isCombo,
          unitPrice: variant.price,
          quantity: 1,
          modifiers,
        };
        setSelectedLineId(newLine.lineId);
        return [...prev, newLine];
      });
      setRightTab('CURRENT');
    },
    []
  );

  const handleVariantClick = useCallback(
    (product: MenuProduct, variant: MenuVariant, forceModifiers = false) => {
      if (forceModifiers || product.requiredChoice) {
        setModifierDialog({
          mode: 'ADD',
          product,
          variant,
          initialModifierIds: [],
        });
        return;
      }
      addLineToCart(product, variant, []);
    },
    [addLineToCart]
  );

  const handleEditCartLineModifiers = useCallback(
    (line: CartLineItem) => {
      const product = productById.get(line.productId);
      if (!product) return;
      const variant = product.variants.find((v) => v.id === line.variantId);
      if (!variant) return;

      setModifierDialog({
        mode: 'EDIT',
        product,
        variant,
        lineId: line.lineId,
        initialModifierIds: line.modifiers.map((m) => m.id),
      });
    },
    [productById]
  );

  const handleConfirmModifiers = useCallback(
    (selectedModifiers: ModifierOption[]) => {
      if (!modifierDialog) return;

      if (modifierDialog.mode === 'ADD') {
        addLineToCart(modifierDialog.product, modifierDialog.variant, selectedModifiers);
      } else if (modifierDialog.lineId) {
        setCart((prev) =>
          prev.map((line) =>
            line.lineId === modifierDialog.lineId
              ? { ...line, modifiers: selectedModifiers }
              : line
          )
        );
      }

      setModifierDialog(null);
    },
    [addLineToCart, modifierDialog]
  );

  const updateLineQuantity = useCallback(
    (lineId: string, delta: number) => {
      setCart((prev) => {
        const idx = prev.findIndex((item) => item.lineId === lineId);
        if (idx === -1) return prev;
        const current = prev[idx];
        const nextQty = current.quantity + delta;
        if (nextQty <= 0) {
          setUndoEntry({ item: current, index: idx });
          const next = prev.filter((item) => item.lineId !== lineId);
          if (selectedLineId === lineId) {
            setSelectedLineId(next.length > 0 ? next[next.length - 1].lineId : null);
          }
          return next;
        }
        const next = [...prev];
        next[idx] = { ...current, quantity: nextQty };
        return next;
      });
    },
    [selectedLineId]
  );

  const removeLineFromCart = useCallback(
    (lineId: string) => {
      setCart((prev) => {
        const idx = prev.findIndex((item) => item.lineId === lineId);
        if (idx === -1) return prev;
        setUndoEntry({ item: prev[idx], index: idx });
        const next = prev.filter((item) => item.lineId !== lineId);
        if (selectedLineId === lineId) {
          setSelectedLineId(next.length > 0 ? next[next.length - 1].lineId : null);
        }
        return next;
      });
    },
    [selectedLineId]
  );

  const handleUndoRemove = useCallback(() => {
    if (!undoEntry) return;
    setCart((prev) => {
      const next = [...prev];
      const targetIndex = Math.min(undoEntry.index, next.length);
      next.splice(targetIndex, 0, undoEntry.item);
      return next;
    });
    setSelectedLineId(undoEntry.item.lineId);
    setUndoEntry(null);
  }, [undoEntry]);

  const handleCobrar = useCallback(async () => {
    if (cart.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);
    setOrderError(null);
    setOrderNotice(null);

    try {
      const payload = {
        sesionCajaId: cajaActual?.id ?? null,
        customerName: customerName.trim(),
        kitchenNotes: kitchenNotes.trim(),
        paymentMethod,
        items: cart.map((line) => ({
          variantId: line.variantId,
          quantity: line.quantity,
          modifierIds: line.modifiers.map((m) => m.id),
        })),
      };

      const { order, printPayload, printError } = await submitOrder(
        payload,
        cart,
        totalAmount,
        nextOrderNumber
      );

      let finalOrder: SentOrder = order;
      let failedPrint = printError;

      if (!printError && printPayload) {
        const thermalResult = printKitchenTicket80mm(printPayload, null);
        if (!thermalResult.printed) {
          failedPrint = true;
          finalOrder = { ...order, printStatus: 'FAILED' };
        }
      }

      setSentOrders((prev) => [finalOrder, ...prev]);
      setCart([]);
      setSelectedLineId(null);
      setUndoEntry(null);
      setCustomerName('');
      setKitchenNotes('');

      if (failedPrint) {
        setOrderError(
          `No se imprimió la comanda ${finalOrder.orderNumber}. Usá Reimprimir.`
        );
      } else {
        setOrderNotice(
          `Pedido #${finalOrder.orderNumber} cobrado (${formatPrice(finalOrder.totalAmount)} · ${PAYMENT_METHOD_LABELS[finalOrder.paymentMethod]}).`
        );
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo registrar el pedido. Revisá si hay una caja abierta e intentá nuevamente.';
      setOrderError(message);
    } finally {
      setSubmittingOrder(false);
    }
  }, [
    cajaActual,
    cart,
    customerName,
    kitchenNotes,
    nextOrderNumber,
    paymentMethod,
    submittingOrder,
    totalAmount,
  ]);

  const handleChangeOrderStatus = useCallback(
    async (orderId: number, status: OrderStatus) => {
      const target = sentOrders.find((o) => o.id === orderId);
      if (!target) return;
      setOrderError(null);

      try {
        const updatedRemote = await updateOrderStatusRemote(
          orderId,
          status,
          target.syncedWithBackend
        );
        setSentOrders((prev) =>
          prev.map((o) => (o.id === orderId ? updatedRemote ?? { ...o, status } : o))
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'No se pudo actualizar el estado del pedido.';
        setOrderError(message);
      }
    },
    [sentOrders]
  );

  const handleConfirmCancelOrder = useCallback(async () => {
    if (!orderToCancel) return;
    const target = orderToCancel;
    setOrderToCancel(null);
    setOrderError(null);

    try {
      const updatedRemote = await updateOrderStatusRemote(
        target.id,
        'ANULADO',
        target.syncedWithBackend
      );
      const cancelledOrder: SentOrder = updatedRemote ?? { ...target, status: 'ANULADO' };

      setSentOrders((prev) =>
        prev.map((o) => (o.id === target.id ? cancelledOrder : o))
      );

      const printData = await fetchPrintPayload(cancelledOrder, true, 'ANULADO');
      setTicketState({ payload: printData, banner: 'ANULADO' });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo anular el pedido.';
      setOrderError(message);
    }
  }, [orderToCancel]);

  const handleInspectOrReprint = useCallback(
    async (order: SentOrder, banner: TicketBannerType, directPrint: boolean) => {
      try {
        const isReprint = banner === 'REIMPRESIÓN' || banner === 'CAMBIO' || banner === 'ANULADO';
        const printData = await fetchPrintPayload(order, isReprint, banner);

        if (directPrint) {
          const result = printKitchenTicket80mm(printData, banner);
          setSentOrders((prev) =>
            prev.map((o) =>
              o.id === order.id
                ? {
                    ...o,
                    printStatus: result.printed ? 'PRINTED' : 'FAILED',
                    printAttempts: printData.printAttempts,
                  }
                : o
            )
          );
          if (!result.printed) {
            setOrderError(
              result.errorMessage ?? `No se imprimió la comanda ${order.orderNumber}.`
            );
          }
          return;
        }

        setTicketState({ payload: printData, banner });
      } catch {
        setSentOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, printStatus: 'FAILED' } : o
          )
        );
        setOrderError(`No se imprimió la comanda ${order.orderNumber}.`);
      }
    },
    []
  );

  const handleModalPrintResult = useCallback(
    (orderId: number, success: boolean, _banner: TicketBannerType) => {
      setSentOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, printStatus: success ? 'PRINTED' : 'FAILED' } : o
        )
      );
    },
    []
  );

  // Atajos globales de teclado
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (modifierDialog || orderToCancel || ticketState) {
        return;
      }

      if (e.key === 'F10') {
        e.preventDefault();
        if (cart.length > 0) {
          void handleCobrar();
        }
        return;
      }

      if (e.key === 'F4') {
        e.preventDefault();
        setRightTab('CURRENT');
        notesInputRef.current?.focus();
        return;
      }

      if (e.key === 'F8') {
        e.preventDefault();
        setRightTab((prev) => (prev === 'CURRENT' ? 'SENT' : 'CURRENT'));
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && undoEntry && !isTyping) {
        e.preventDefault();
        handleUndoRemove();
        return;
      }

      if (e.key === 'Escape') {
        if (filterText) {
          e.preventDefault();
          setFilterText('');
        }
        if (isTyping) {
          target?.blur();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        filterInputRef.current?.focus();
        return;
      }

      if (e.key >= '1' && e.key <= '9') {
        const index = Number(e.key) - 1;
        if (categories[index]) {
          e.preventDefault();
          setActiveCategoryId(categories[index].id);
          setFilterText('');
        }
        return;
      }

      if (e.key.toLowerCase() === 'm' && selectedLineId) {
        const line = cart.find((item) => item.lineId === selectedLineId);
        if (line) {
          e.preventDefault();
          handleEditCartLineModifiers(line);
        }
        return;
      }

      if (e.key === 'Delete' && selectedLineId) {
        e.preventDefault();
        removeLineFromCart(selectedLineId);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    cart,
    categories,
    filterText,
    handleCobrar,
    handleEditCartLineModifiers,
    handleUndoRemove,
    modifierDialog,
    orderToCancel,
    removeLineFromCart,
    selectedLineId,
    ticketState,
    undoEntry,
  ]);

  return (
    <div className="h-full w-full flex flex-col bg-surface-base text-ink-primary overflow-hidden">
      {/* Banner explícito ante fallas de impresión */}
      {failedPrintOrders.length > 0 && (
        <div
          role="alert"
          className="px-4 py-2 bg-surface-card border-b border-brand-danger flex items-center justify-between gap-4 shrink-0"
        >
          <div className="flex items-center gap-2 text-brand-danger font-bold text-base">
            <AlertCircle size={18} />
            <span>
              No se imprimió la comanda {failedPrintOrders[0].orderNumber}. Revisá el papel o la impresora.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleInspectOrReprint(failedPrintOrders[0], 'REIMPRESIÓN', true)}
            className="px-3 py-1 border border-brand-danger text-brand-danger font-bold text-sm flex items-center gap-1.5 hover:bg-brand-danger hover:text-ink-primary"
          >
            <Printer size={15} />
            <span>Reimprimir</span>
          </button>
        </div>
      )}

      {/* Cuerpo principal: Productos (izq) + Pedido y Total (der) siempre visibles a la vez */}
      <div className="flex-1 flex overflow-hidden">
        {/* PANEL IZQUIERDO: CARTA EN FILAS CON COLUMNAS FIJAS */}
        <section className="flex-1 flex flex-col border-r border-surface-line overflow-hidden">
          {/* Categorías con orden fijo y atajos [1..9] */}
          <div className="p-2 bg-surface-card border-b border-surface-line flex items-center gap-2 overflow-x-auto shrink-0">
            {categories.map((cat, idx) => {
              const isSelected = !filterText && cat.id === activeCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategoryId(cat.id);
                    setFilterText('');
                  }}
                  className={`px-3 py-2 border text-base font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                    isSelected
                      ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                      : 'border-surface-line bg-surface-base text-ink-primary hover:border-ink-secondary'
                  }`}
                >
                  <span className="text-sm font-semibold opacity-75">[{idx + 1}]</span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Barra de filtro rápido + estado de conexión */}
          <div className="px-4 py-2 bg-surface-base border-b border-surface-line flex items-center justify-between gap-4 shrink-0">
            <div className="relative flex-1 max-w-md">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
              />
              <input
                ref={filterInputRef}
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filtrar producto [/]..."
                className="w-full pl-10 pr-8 py-2 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
              />
              {filterText && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
                  aria-label="Limpiar filtro"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-sm text-ink-secondary shrink-0">
              <span>Orden fijo de caja</span>
              <span className="border-l border-surface-line pl-3">
                {catalogSource === 'api' ? 'Carta conectada a BD' : 'Carta local (sin sesión)'}
              </span>
            </div>
          </div>

          {/* Tabla de productos en filas (sin grilla de tarjetas con fotos) */}
          <div className="flex-1 overflow-y-auto">
            {loadingMenu ? (
              <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
                Cargando carta de Burguer Zone...
              </div>
            ) : menuError ? (
              <div className="h-full flex flex-col items-center justify-center p-8 gap-3 text-center">
                <p className="text-brand-danger font-bold text-base">{menuError}</p>
                <button
                  type="button"
                  onClick={() => void loadCatalog()}
                  className="px-4 py-2 border border-surface-line bg-surface-card text-ink-primary font-semibold text-base"
                >
                  Reintentar carga
                </button>
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 gap-2 text-center">
                <p className="text-ink-primary font-semibold text-base">
                  No se encontraron productos para "{filterText}".
                </p>
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="px-4 py-2 border border-surface-line bg-surface-card text-ink-primary text-base"
                >
                  Mostrar categoría completa [Esc]
                </button>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-surface-card border-b border-surface-line">
                  <tr className="text-left text-sm uppercase tracking-wider text-ink-secondary">
                    <th className="py-3 px-4 font-bold">Producto</th>
                    {tableLayoutMode === 'SIMPLE_DOBLE' && (
                      <>
                        <th className="py-3 px-3 font-bold text-right w-40">Simple</th>
                        <th className="py-3 px-3 font-bold text-right w-40">Doble</th>
                      </>
                    )}
                    {tableLayoutMode === 'CHICAS_GRANDES' && (
                      <>
                        <th className="py-3 px-3 font-bold text-right w-40">Chicas / Única</th>
                        <th className="py-3 px-3 font-bold text-right w-40">Grandes</th>
                      </>
                    )}
                    {tableLayoutMode === 'SINGLE' && (
                      <th className="py-3 px-3 font-bold text-right w-44">Precio</th>
                    )}
                    <th className="py-3 px-3 font-bold text-center w-28">Modif.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-line">
                  {visibleProducts.map((product) => {
                    const simpleVariant =
                      product.variants.find((v) => v.label === 'SIMPLE') ??
                      product.variants.find((v) => v.label === 'CHICAS') ??
                      product.variants.find((v) => v.label === 'UNICA');
                    const dobleVariant =
                      product.variants.find((v) => v.label === 'DOBLE') ??
                      product.variants.find((v) => v.label === 'GRANDES');
                    const primaryVariant = simpleVariant ?? product.variants[0];
                    const hasModifiers = product.modifierIds.length > 0;

                    return (
                      <tr key={product.id} className="hover:bg-surface-card/70">
                        <td className="py-3 px-4 align-middle">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-condensed font-bold text-2xl text-ink-primary leading-none">
                              {product.name}
                            </span>
                            {product.isVeggie && (
                              <span className="px-2 py-0.5 text-sm font-bold uppercase border border-brand-veggie text-brand-veggie leading-tight">
                                VEGGIE
                              </span>
                            )}
                            {product.isCombo && (
                              <span className="px-2 py-0.5 text-sm font-bold uppercase border border-surface-line text-ink-secondary leading-tight">
                                COMBO
                              </span>
                            )}
                            {product.requiredChoice && (
                              <span className="px-2 py-0.5 text-sm font-semibold border border-brand-cyan text-brand-cyan leading-tight">
                                {product.requiredChoice.group === 'PAN'
                                  ? 'Elegir pan'
                                  : 'Elegir aderezos'}
                              </span>
                            )}
                          </div>
                          {product.description && (
                            <p className="text-sm text-ink-secondary mt-1">
                              {product.description}
                            </p>
                          )}
                        </td>

                        {tableLayoutMode === 'SINGLE' ? (
                          <td className="py-2 px-3 text-right align-middle">
                            {primaryVariant && (
                              <button
                                type="button"
                                onClick={() => handleVariantClick(product, primaryVariant)}
                                className="w-full py-2.5 px-3 bg-surface-card border border-surface-line text-ink-primary font-condensed font-bold text-xl tabular-nums text-right hover:border-brand-cyan hover:text-brand-cyan"
                              >
                                {formatPrice(primaryVariant.price)}
                              </button>
                            )}
                          </td>
                        ) : (
                          <>
                            <td className="py-2 px-3 text-right align-middle">
                              {simpleVariant ? (
                                <button
                                  type="button"
                                  onClick={() => handleVariantClick(product, simpleVariant)}
                                  className="w-full py-2.5 px-3 bg-surface-card border border-surface-line text-ink-primary font-condensed font-bold text-xl tabular-nums text-right hover:border-brand-cyan hover:text-brand-cyan"
                                >
                                  {formatPrice(simpleVariant.price)}
                                </button>
                              ) : (
                                <span className="text-ink-secondary px-3">—</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-right align-middle">
                              {dobleVariant ? (
                                <button
                                  type="button"
                                  onClick={() => handleVariantClick(product, dobleVariant)}
                                  className="w-full py-2.5 px-3 bg-surface-card border border-surface-line text-ink-primary font-condensed font-bold text-xl tabular-nums text-right hover:border-brand-cyan hover:text-brand-cyan"
                                >
                                  {formatPrice(dobleVariant.price)}
                                </button>
                              ) : (
                                <span className="text-ink-secondary px-3">—</span>
                              )}
                            </td>
                          </>
                        )}

                        <td className="py-2 px-3 text-center align-middle">
                          {hasModifiers && primaryVariant ? (
                            <button
                              type="button"
                              onClick={() => handleVariantClick(product, primaryVariant, true)}
                              className="px-2.5 py-2 border border-surface-line bg-surface-base text-ink-secondary text-sm font-semibold hover:border-brand-cyan hover:text-brand-cyan inline-flex items-center gap-1"
                              title="Agregar con modificadores (SIN / EXTRA)"
                            >
                              <SlidersHorizontal size={15} />
                              <span>SIN/EXT</span>
                            </button>
                          ) : (
                            <span className="text-ink-secondary text-sm">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Barra inferior de atajos visibles */}
          <footer className="px-4 py-2 bg-surface-card border-t border-surface-line flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-secondary shrink-0">
            <span>
              <strong className="text-ink-primary">[1-9]</strong> Categorías
            </span>
            <span>
              <strong className="text-ink-primary">[/]</strong> Filtrar
            </span>
            <span>
              <strong className="text-ink-primary">[M]</strong> Modificar ítem
            </span>
            <span>
              <strong className="text-ink-primary">[Supr]</strong> Quitar ítem
            </span>
            <span>
              <strong className="text-ink-primary">[Ctrl+Z]</strong> Deshacer quitar
            </span>
            <span>
              <strong className="text-ink-primary">[F4]</strong> Nota cocina
            </span>
            <span>
              <strong className="text-ink-primary">[F8]</strong> Pedidos enviados
            </span>
            <span>
              <strong className="text-ink-primary">[F10]</strong> Cobrar
            </span>
          </footer>
        </section>

        {/* PANEL DERECHO: PEDIDO ACTUAL + TOTAL + COBRAR / ENVIADOS */}
        <aside className="w-[440px] xl:w-[480px] flex flex-col bg-surface-card shrink-0 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-surface-line shrink-0">
            <button
              type="button"
              onClick={() => setRightTab('CURRENT')}
              className={`py-3 px-4 font-bold text-base flex items-center justify-center gap-2 border-b-2 ${
                rightTab === 'CURRENT'
                  ? 'border-brand-cyan text-brand-cyan bg-surface-base'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <ShoppingBag size={18} />
              <span>Pedido #{nextOrderNumber}</span>
              {totalUnits > 0 && (
                <span className="px-1.5 py-0.5 text-sm bg-brand-cyan/20 text-brand-cyan tabular-nums">
                  {totalUnits}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRightTab('SENT')}
              className={`py-3 px-4 font-bold text-base flex items-center justify-center gap-2 border-b-2 border-l border-l-surface-line ${
                rightTab === 'SENT'
                  ? 'border-brand-cyan text-brand-cyan bg-surface-base'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <ClipboardList size={18} />
              <span>Enviados [F8]</span>
              {inPrepCount > 0 && (
                <span className="px-1.5 py-0.5 text-sm border border-brand-cyan text-brand-cyan tabular-nums">
                  {inPrepCount}
                </span>
              )}
            </button>
          </div>

          {rightTab === 'SENT' ? (
            <SentOrdersPanel
              orders={sentOrders}
              loading={loadingOrders}
              onChangeStatus={(id, status) => void handleChangeOrderStatus(id, status)}
              onRequestCancel={(order) => setOrderToCancel(order)}
              onReprint={(order) => void handleInspectOrReprint(order, 'REIMPRESIÓN', true)}
              onPrintChange={(order) => void handleInspectOrReprint(order, 'CAMBIO', false)}
              onInspectTicket={(order) => void handleInspectOrReprint(order, null, false)}
            />
          ) : (
            <>
              {/* Barra de Deshacer al quitar ítem */}
              {undoEntry && (
                <div className="px-3 py-2 bg-surface-base border-b border-brand-cyan flex items-center justify-between gap-2 shrink-0">
                  <span className="text-sm text-ink-primary truncate">
                    Se quitó <strong>{formatDisplayProductName(undoEntry.item)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleUndoRemove}
                    className="px-2.5 py-1 border border-brand-cyan text-brand-cyan text-sm font-bold flex items-center gap-1 shrink-0 hover:bg-brand-cyan/15"
                  >
                    <RotateCcw size={14} />
                    <span>Deshacer [Ctrl+Z]</span>
                  </button>
                </div>
              )}

              {orderNotice && (
                <div className="px-3 py-2 bg-surface-base border-b border-brand-veggie text-brand-veggie text-sm font-semibold flex items-center justify-between gap-2 shrink-0">
                  <span>{orderNotice}</span>
                  <button
                    type="button"
                    onClick={() => setRightTab('SENT')}
                    className="underline font-bold shrink-0"
                  >
                    Ver enviados
                  </button>
                </div>
              )}

              {orderError && (
                <div
                  role="alert"
                  className="px-3 py-2 bg-surface-base border-b border-brand-danger text-brand-danger text-sm font-semibold shrink-0"
                >
                  {orderError}
                </div>
              )}

              {/* Datos breves Take Away */}
              <div className="p-3 border-b border-surface-line grid grid-cols-2 gap-2 shrink-0 bg-surface-base">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre cliente (opcional)"
                  maxLength={80}
                  className="px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
                />
                <input
                  ref={notesInputRef}
                  type="text"
                  value={kitchenNotes}
                  onChange={(e) => setKitchenNotes(e.target.value)}
                  placeholder="Nota cocina [F4]"
                  maxLength={300}
                  className="px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
                />
              </div>

              {/* Ítems del pedido actual */}
              <div className="flex-1 overflow-y-auto divide-y divide-surface-line">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <p className="text-ink-primary font-semibold text-base">
                      Pedido vacío · Take Away
                    </p>
                    <p className="text-ink-secondary text-base mt-1">
                      Elegí un producto de la carta en la columna izquierda para empezar.
                    </p>
                  </div>
                ) : (
                  cart.map((line) => {
                    const isSelected = line.lineId === selectedLineId;
                    const product = productById.get(line.productId);
                    const canModify = Boolean(product && product.modifierIds.length > 0);

                    return (
                      <div
                        key={line.lineId}
                        onClick={() => setSelectedLineId(line.lineId)}
                        className={`p-3 cursor-pointer border-l-4 ${
                          isSelected
                            ? 'border-l-brand-cyan bg-surface-base'
                            : 'border-l-transparent hover:bg-surface-base/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-condensed font-bold text-xl text-ink-primary leading-tight">
                                {line.quantity}x {line.productName}
                                {line.variantLabel !== 'UNICA' ? ` (${line.variantLabel})` : ''}
                              </span>
                              {line.isVeggie && (
                                <span className="px-1.5 py-0.5 text-xs font-bold uppercase border border-brand-veggie text-brand-veggie">
                                  VEGGIE
                                </span>
                              )}
                            </div>

                            {line.modifiers.length > 0 && (
                              <ul className="mt-1 pl-3 space-y-0.5 border-l border-surface-line">
                                {line.modifiers.map((mod) => (
                                  <li
                                    key={mod.id}
                                    className="text-sm font-semibold text-ink-secondary flex items-center justify-between gap-2"
                                  >
                                    <span>{formatModifierKitchenLabel(mod)}</span>
                                    {mod.extraPrice > 0 && (
                                      <span className="tabular-nums text-ink-primary">
                                        +{formatPrice(mod.extraPrice)}
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <span className="font-condensed font-bold text-2xl text-ink-primary tabular-nums shrink-0">
                            {formatPrice(getLineSubtotal(line))}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateLineQuantity(line.lineId, -1);
                              }}
                              className="w-9 h-9 border border-surface-line bg-surface-card text-ink-primary flex items-center justify-center hover:border-ink-secondary"
                              aria-label="Restar unidad"
                            >
                              <Minus size={16} />
                            </button>
                            <span className="w-8 text-center font-condensed font-bold text-xl tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateLineQuantity(line.lineId, 1);
                              }}
                              className="w-9 h-9 border border-surface-line bg-surface-card text-ink-primary flex items-center justify-center hover:border-ink-secondary"
                              aria-label="Sumar unidad"
                            >
                              <Plus size={16} />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            {canModify && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditCartLineModifiers(line);
                                }}
                                className="px-2.5 py-1.5 border border-surface-line text-ink-secondary text-sm font-semibold hover:border-brand-cyan hover:text-brand-cyan"
                              >
                                Modif. {isSelected ? '[M]' : ''}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeLineFromCart(line.lineId);
                              }}
                              className="px-2.5 py-1.5 border border-surface-line text-ink-secondary text-sm font-semibold hover:border-brand-danger hover:text-brand-danger flex items-center gap-1"
                              aria-label="Quitar ítem"
                            >
                              <X size={15} />
                              <span>Quitar</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pie fijo: Medio de pago + Total + Botón Cobrar */}
              <div className="p-4 border-t border-surface-line bg-surface-base space-y-3 shrink-0">
                <div>
                  <span className="block text-sm font-semibold text-ink-secondary uppercase mb-1.5">
                    Medio de pago (prepago)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map((method) => {
                      const active = paymentMethod === method;
                      const isCash = method === 'EFECTIVO';
                      const colorClasses = isCash
                        ? active
                          ? 'border-payment-cash bg-payment-cash text-surface-base'
                          : 'border-payment-cash/60 bg-surface-card text-payment-cash hover:bg-payment-cash/15'
                        : active
                        ? 'border-payment-transfer bg-payment-transfer text-surface-base'
                        : 'border-payment-transfer/60 bg-surface-card text-payment-transfer hover:bg-payment-transfer/15';

                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          aria-pressed={active}
                          className={`py-2.5 px-3 border-2 text-base font-bold flex items-center justify-center gap-2 ${colorClasses}`}
                        >
                          {isCash ? (
                            <DollarSign size={18} strokeWidth={2.5} />
                          ) : (
                            <ArrowLeftRight size={18} strokeWidth={2.5} />
                          )}
                          <span>{PAYMENT_METHOD_LABELS[method]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-baseline justify-between pt-2 border-t border-surface-line">
                  <span className="text-base font-bold uppercase text-ink-secondary">
                    Total ({totalUnits} {totalUnits === 1 ? 'ítem' : 'ítems'})
                  </span>
                  <span className="font-condensed font-bold text-5xl text-ink-primary tabular-nums leading-none">
                    {formatPrice(totalAmount)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={cart.length === 0 || submittingOrder}
                  onClick={() => void handleCobrar()}
                  className={`w-full py-4 px-4 font-condensed font-bold text-2xl uppercase tracking-wide flex items-center justify-center gap-3 ${
                    cart.length === 0 || submittingOrder
                      ? 'bg-surface-card border border-surface-line text-ink-secondary cursor-not-allowed'
                      : 'bg-brand-orange text-surface-base hover:opacity-90'
                  }`}
                >
                  <span>{submittingOrder ? 'Registrando cobro...' : 'Cobrar'}</span>
                  <span className="text-base font-sans font-bold">[F10]</span>
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Panel de Modificadores y Elecciones Obligatorias */}
      <ModifierPanel
        isOpen={Boolean(modifierDialog)}
        product={modifierDialog?.product ?? null}
        variant={modifierDialog?.variant ?? null}
        allModifiers={allModifiers}
        initialSelectedIds={modifierDialog?.initialModifierIds ?? []}
        submitLabel={modifierDialog?.mode === 'EDIT' ? 'Guardar cambios' : 'Agregar al pedido'}
        onClose={() => setModifierDialog(null)}
        onConfirm={handleConfirmModifiers}
      />

      {/* Confirmación obligatoria para ANULAR un pedido ya enviado */}
      <ConfirmModal
        isOpen={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        onConfirm={() => void handleConfirmCancelOrder()}
        titulo={
          orderToCancel
            ? `¿Anular pedido #${orderToCancel.orderNumber}?`
            : '¿Anular pedido?'
        }
        mensaje="Se imprimirá una comanda de cocina encabezada ANULADO, se devolverán los insumos descontados y el pedido quedará anulado."
        textoConfirmar="Sí, anular pedido"
      />

      {/* Vista previa plana e impresión 80 mm de Comanda de Cocina */}
      <KitchenTicketModal
        payload={ticketState?.payload ?? null}
        initialBanner={ticketState?.banner}
        onClose={() => setTicketState(null)}
        onPrintResult={handleModalPrintResult}
      />
    </div>
  );
};

export default PuntoDeVenta;
