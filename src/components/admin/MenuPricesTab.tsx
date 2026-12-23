import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  Edit3,
  RefreshCw,
  X,
  ArrowRight,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  fetchAdminMenuVariants,
  fetchIngredients,
  fetchMenuCategories,
  replaceVariantRecipe,
  updateMenuVariantPrice,
} from '../../services/adminService';
import type {
  AdminMenuVariantRow,
  IngredientDTO,
  MenuCategoryOption,
} from '../../types/admin';
import { UNIT_SHORT_LABELS } from '../../types/admin';
import { formatPrice } from '../../utils/formatters';
import { NewMenuItemModal } from './NewMenuItemModal';

type SortField = 'categoryName' | 'productName' | 'variantLabel' | 'price' | 'recipeCount' | 'active';
type SortDir = 'asc' | 'desc';

interface RecipeDraftRow {
  ingredientId: number;
  quantityRequired: string;
}

export const MenuPricesTab = () => {
  const [rows, setRows] = useState<AdminMenuVariantRow[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [menuCategories, setMenuCategories] = useState<MenuCategoryOption[]>([]);
  const [isNewProductOpen, setIsNewProductOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('TODAS');
  const [sortField, setSortField] = useState<SortField>('categoryName');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  // Modal de edición de precio con vista previa Anterior -> Nuevo antes de guardar
  const [editingRow, setEditingRow] = useState<AdminMenuVariantRow | null>(null);
  const [newPriceInput, setNewPriceInput] = useState<string>('');
  const [priceError, setPriceError] = useState<string | null>(null);
  const [savingPrice, setSavingPrice] = useState<boolean>(false);

  // Modal de receta / escandallo por variante
  const [recipeRow, setRecipeRow] = useState<AdminMenuVariantRow | null>(null);
  const [recipeDraft, setRecipeDraft] = useState<RecipeDraftRow[]>([]);
  const [newIngredientId, setNewIngredientId] = useState<string>('');
  const [newIngredientQty, setNewIngredientQty] = useState<string>('1');
  const [recipeError, setRecipeError] = useState<string | null>(null);
  const [savingRecipe, setSavingRecipe] = useState<boolean>(false);

  const loadVariants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [variantsData, ingredientsData, categoriesData] = await Promise.all([
        fetchAdminMenuVariants(),
        fetchIngredients(true),
        fetchMenuCategories(),
      ]);
      setRows(variantsData);
      setIngredients(ingredientsData);
      setMenuCategories(categoriesData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la carta. Verificá que iniciaste sesión.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVariants();
  }, [loadVariants]);

  const ingredientById = useMemo(
    () => new Map<number, IngredientDTO>(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const categories = useMemo(
    () => Array.from(new Set(rows.map((r) => r.categoryName))),
    [rows]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((row) => {
      if (categoryFilter !== 'TODAS' && row.categoryName !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = `${row.categoryName} ${row.productName} ${row.variantLabel} ${
        row.isVeggie ? 'veggie' : ''
      }`.toLowerCase();
      return haystack.includes(q);
    });

    return list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'categoryName':
          cmp =
            a.categoryId - b.categoryId ||
            a.productName.localeCompare(b.productName, 'es') ||
            a.displayOrder - b.displayOrder;
          break;
        case 'productName':
          cmp =
            a.productName.localeCompare(b.productName, 'es') ||
            a.displayOrder - b.displayOrder;
          break;
        case 'variantLabel':
          cmp = a.variantLabel.localeCompare(b.variantLabel, 'es');
          break;
        case 'price':
          cmp = a.price - b.price;
          break;
        case 'recipeCount':
          cmp = a.recipeItems.length - b.recipeItems.length;
          break;
        case 'active':
          cmp = Number(b.active) - Number(a.active);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [categoryFilter, rows, search, sortDir, sortField]);

  const openPriceDialog = (row: AdminMenuVariantRow) => {
    setEditingRow(row);
    setNewPriceInput(String(Math.round(row.price)));
    setPriceError(null);
  };

  const parsedNewPrice = Number(newPriceInput);
  const isValidNewPrice =
    newPriceInput.trim() !== '' && !Number.isNaN(parsedNewPrice) && parsedNewPrice >= 0;
  const priceDiff = editingRow && isValidNewPrice ? parsedNewPrice - editingRow.price : 0;

  const handleConfirmPriceChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setPriceError(null);

    if (!isValidNewPrice) {
      setPriceError('Ingresá un precio numérico mayor o igual a 0.');
      return;
    }

    setSavingPrice(true);
    try {
      await updateMenuVariantPrice(editingRow.variantId, {
        label: editingRow.variantLabel,
        price: parsedNewPrice,
        displayOrder: editingRow.displayOrder,
        active: editingRow.active,
      });

      setRows((prev) =>
        prev.map((r) =>
          r.variantId === editingRow.variantId ? { ...r, price: parsedNewPrice } : r
        )
      );
      setEditingRow(null);
    } catch (err) {
      setPriceError(
        err instanceof Error ? err.message : 'No se pudo actualizar el precio.'
      );
    } finally {
      setSavingPrice(false);
    }
  };

  const openRecipeDialog = (row: AdminMenuVariantRow) => {
    setRecipeRow(row);
    setRecipeDraft(
      row.recipeItems.map((item) => ({
        ingredientId: item.ingredientId,
        quantityRequired: String(item.quantityRequired),
      }))
    );
    setNewIngredientId('');
    setNewIngredientQty('1');
    setRecipeError(null);
  };

  const availableIngredientsForRecipe = useMemo(() => {
    const used = new Set(recipeDraft.map((d) => d.ingredientId));
    return ingredients.filter((i) => !used.has(i.id));
  }, [ingredients, recipeDraft]);

  const handleAddRecipeIngredient = () => {
    setRecipeError(null);
    const ingId = Number(newIngredientId);
    const qty = Number(newIngredientQty);
    if (!ingId) {
      setRecipeError('Seleccioná un insumo para agregar a la receta.');
      return;
    }
    if (Number.isNaN(qty) || qty <= 0) {
      setRecipeError('La cantidad requerida debe ser mayor a 0.');
      return;
    }
    setRecipeDraft((prev) => [...prev, { ingredientId: ingId, quantityRequired: String(qty) }]);
    setNewIngredientId('');
    setNewIngredientQty('1');
  };

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeRow) return;
    setRecipeError(null);

    const payload: { ingredientId: number; quantityRequired: number }[] = [];
    for (const draft of recipeDraft) {
      const qty = Number(draft.quantityRequired);
      if (Number.isNaN(qty) || qty <= 0) {
        setRecipeError('Todas las cantidades de la receta deben ser mayores a 0.');
        return;
      }
      payload.push({ ingredientId: draft.ingredientId, quantityRequired: qty });
    }

    setSavingRecipe(true);
    try {
      const saved = await replaceVariantRecipe(recipeRow.variantId, payload);
      setRows((prev) =>
        prev.map((r) =>
          r.variantId === recipeRow.variantId ? { ...r, recipeItems: saved } : r
        )
      );
      setRecipeRow(null);
    } catch (err) {
      setRecipeError(
        err instanceof Error ? err.message : 'No se pudo guardar la receta.'
      );
    } finally {
      setSavingRecipe(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-hidden">
      {/* Filtros y búsqueda */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-72">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o variante..."
              className="w-full pl-10 pr-8 py-2 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
                aria-label="Limpiar búsqueda"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoría"
            className="px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-base font-semibold focus:outline-none focus:border-brand-cyan"
          >
            <option value="TODAS">Todas las categorías ({rows.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadVariants()}
            className="px-3 py-2 border border-surface-line bg-surface-card text-ink-primary font-semibold text-base flex items-center gap-1.5 hover:border-brand-cyan"
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-secondary tabular-nums">
            Mostrando {filteredAndSorted.length} variantes
          </span>

          <button
            type="button"
            onClick={() => setIsNewProductOpen(true)}
            className="px-4 py-2 bg-brand-orange text-surface-base font-bold text-base flex items-center gap-2 hover:opacity-90"
          >
            <Plus size={18} />
            <span>Nuevo producto</span>
          </button>
        </div>
      </div>

      {/* Tabla de precios y recetas */}
      <div className="flex-1 overflow-auto border border-surface-line bg-surface-card">
        {loading ? (
          <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
            Cargando carta y precios...
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center p-8 gap-3 text-center">
            <p className="text-brand-danger font-bold text-base">{error}</p>
            <button
              type="button"
              onClick={() => void loadVariants()}
              className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
            >
              Reintentar
            </button>
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
            No se encontraron productos para el filtro seleccionado.
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
              <tr className="text-sm uppercase tracking-wider text-ink-secondary">
                <th className="py-3 px-4 text-left w-44">
                  <button
                    type="button"
                    onClick={() => toggleSort('categoryName')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Categoría</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    type="button"
                    onClick={() => toggleSort('productName')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Producto</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left w-32">
                  <button
                    type="button"
                    onClick={() => toggleSort('variantLabel')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Variante</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('recipeCount')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Insumos</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('price')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Precio</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left w-28">
                  <button
                    type="button"
                    onClick={() => toggleSort('active')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Estado</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-64">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-line">
              {filteredAndSorted.map((row) => (
                <tr key={row.variantId} className="hover:bg-surface-base/50">
                  <td className="py-3 px-4 text-base text-ink-secondary font-semibold">
                    {row.categoryName}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-condensed font-bold text-xl text-ink-primary">
                        {row.productName}
                      </span>
                      {row.isVeggie && (
                        <span className="px-2 py-0.5 text-xs font-bold uppercase border border-brand-veggie text-brand-veggie">
                          VEGGIE
                        </span>
                      )}
                      {row.isCombo && (
                        <span className="px-2 py-0.5 text-xs font-bold uppercase border border-surface-line text-ink-secondary">
                          COMBO
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-base font-bold text-ink-primary">
                    {row.variantLabel}
                  </td>
                  <td className="py-3 px-4 text-right text-sm tabular-nums text-ink-secondary font-semibold">
                    {row.isCombo && row.comboItems.length > 0
                      ? `Combo (${row.comboItems.length})`
                      : `${row.recipeItems.length}`}
                  </td>
                  <td className="py-3 px-4 text-right font-condensed font-bold text-2xl tabular-nums text-ink-primary">
                    {formatPrice(row.price)}
                  </td>
                  <td className="py-3 px-4">
                    {row.active ? (
                      <span className="px-2 py-0.5 text-sm font-bold uppercase border border-brand-veggie text-brand-veggie">
                        Activo
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-sm font-bold uppercase border border-surface-line text-ink-secondary">
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openRecipeDialog(row)}
                        className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-primary text-sm font-semibold inline-flex items-center gap-1 hover:border-brand-cyan hover:text-brand-cyan"
                      >
                        <ListChecks size={14} />
                        <span>Receta</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPriceDialog(row)}
                        className="px-2.5 py-1.5 border border-brand-cyan text-brand-cyan text-sm font-bold inline-flex items-center gap-1 hover:bg-brand-cyan/15"
                      >
                        <Edit3 size={14} />
                        <span>Cambiar precio</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal de cambio de precio mostrando valor anterior y valor nuevo antes de guardar */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="price-change-title"
            className="w-full max-w-md bg-surface-card border border-surface-line"
          >
            <div className="p-4 border-b border-surface-line flex items-center justify-between">
              <div>
                <h2
                  id="price-change-title"
                  className="font-condensed font-bold text-2xl uppercase text-ink-primary"
                >
                  Actualizar precio
                </h2>
                <p className="text-base text-ink-secondary">
                  {editingRow.productName}
                  {editingRow.isVeggie ? ' VEGGIE' : ''} · {editingRow.variantLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleConfirmPriceChange(e)} className="p-4 space-y-4">
              {priceError && (
                <div
                  role="alert"
                  className="p-3 border border-brand-danger bg-surface-base text-brand-danger text-sm font-bold"
                >
                  {priceError}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                  Nuevo precio ($)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={newPriceInput}
                  onChange={(e) => setNewPriceInput(e.target.value)}
                  autoFocus
                  required
                  className="w-full px-3 py-3 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-3xl text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                />
              </div>

              {/* Comparación obligatoria: Valor anterior vs Valor nuevo antes de guardar */}
              <div className="p-4 bg-surface-base border border-surface-line">
                <span className="block text-sm font-bold uppercase text-ink-secondary mb-3">
                  Confirmación antes de guardar
                </span>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="p-3 bg-surface-card border border-surface-line">
                    <div className="text-sm text-ink-secondary uppercase font-semibold">
                      Anterior
                    </div>
                    <div className="font-condensed font-bold text-3xl text-ink-secondary tabular-nums mt-1">
                      {formatPrice(editingRow.price)}
                    </div>
                  </div>

                  <ArrowRight size={22} className="text-ink-secondary" />

                  <div className="p-3 bg-surface-card border border-brand-cyan">
                    <div className="text-sm text-brand-cyan uppercase font-semibold">
                      Nuevo
                    </div>
                    <div className="font-condensed font-bold text-3xl text-ink-primary tabular-nums mt-1">
                      {isValidNewPrice ? formatPrice(parsedNewPrice) : '—'}
                    </div>
                  </div>
                </div>

                {isValidNewPrice && priceDiff !== 0 && (
                  <div className="mt-3 text-right text-sm font-bold tabular-nums">
                    <span className="text-ink-secondary mr-2">Diferencia:</span>
                    <span className={priceDiff > 0 ? 'text-brand-cyan' : 'text-brand-danger'}>
                      {priceDiff > 0 ? '+' : '-'}
                      {formatPrice(Math.abs(priceDiff))}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-surface-line flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="px-4 py-2.5 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPrice || !isValidNewPrice || priceDiff === 0}
                  className="px-5 py-2.5 bg-brand-orange text-surface-base font-bold text-base hover:opacity-90 disabled:opacity-50"
                >
                  {savingPrice ? 'Guardando...' : 'Guardar nuevo precio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Receta / Escandallo por Variante */}
      {recipeRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-xl bg-surface-card border border-surface-line flex flex-col max-h-[88vh]"
          >
            <div className="p-4 border-b border-surface-line flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
                  Receta / Insumos
                </h2>
                <p className="text-base text-ink-secondary">
                  {recipeRow.productName}
                  {recipeRow.isVeggie ? ' VEGGIE' : ''} · {recipeRow.variantLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecipeRow(null)}
                className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveRecipe(e)}
              className="flex-1 flex flex-col overflow-hidden"
            >
              <div className="p-4 space-y-4 overflow-y-auto flex-1">
                {recipeError && (
                  <div
                    role="alert"
                    className="p-3 border border-brand-danger bg-surface-base text-brand-danger text-sm font-bold"
                  >
                    {recipeError}
                  </div>
                )}

                {recipeRow.isCombo && recipeRow.comboItems.length > 0 && (
                  <div className="p-3 bg-surface-base border border-brand-cyan">
                    <span className="block text-sm font-bold uppercase text-brand-cyan mb-2">
                      Componentes del combo (descuento automático)
                    </span>
                    <ul className="space-y-1 text-base text-ink-primary">
                      {recipeRow.comboItems.map((c) => (
                        <li key={c.id} className="font-semibold">
                          {c.quantity}x {c.componentProductName} ({c.componentVariantLabel})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Lista editable de insumos directos */}
                <div>
                  <span className="block text-sm font-bold uppercase text-ink-secondary mb-2">
                    Insumos descontados por unidad vendida
                  </span>
                  {recipeDraft.length === 0 ? (
                    <p className="text-sm text-ink-secondary p-3 border border-surface-line bg-surface-base">
                      {recipeRow.isCombo
                        ? 'Sin insumos extra directos (descuenta los insumos de sus componentes).'
                        : 'Sin insumos asignados todavía.'}
                    </p>
                  ) : (
                    <div className="border border-surface-line divide-y divide-surface-line bg-surface-base">
                      {recipeDraft.map((item) => {
                        const ing = ingredientById.get(item.ingredientId);
                        const fallback = recipeRow.recipeItems.find(
                          (r) => r.ingredientId === item.ingredientId
                        );
                        const name = ing?.name ?? fallback?.ingredientName ?? `Insumo #${item.ingredientId}`;
                        const unit = ing?.unitOfMeasure ?? fallback?.unitOfMeasure ?? 'UNIT';

                        return (
                          <div
                            key={item.ingredientId}
                            className="p-2.5 flex items-center justify-between gap-3"
                          >
                            <span className="text-base font-semibold text-ink-primary flex-1">
                              {name}
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                step="0.001"
                                min="0.001"
                                value={item.quantityRequired}
                                onChange={(e) =>
                                  setRecipeDraft((prev) =>
                                    prev.map((d) =>
                                      d.ingredientId === item.ingredientId
                                        ? { ...d, quantityRequired: e.target.value }
                                        : d
                                    )
                                  )
                                }
                                className="w-28 px-2 py-1.5 bg-surface-card border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                              />
                              <span className="text-sm text-ink-secondary w-8">
                                {UNIT_SHORT_LABELS[unit]}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRecipeDraft((prev) =>
                                    prev.filter((d) => d.ingredientId !== item.ingredientId)
                                  )
                                }
                                className="p-1.5 border border-surface-line text-ink-secondary hover:border-brand-danger hover:text-brand-danger"
                                aria-label="Quitar insumo de receta"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Agregar nuevo insumo a la receta */}
                <div className="p-3 bg-surface-base border border-surface-line space-y-2">
                  <span className="block text-sm font-bold uppercase text-ink-secondary">
                    Agregar insumo a esta variante
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={newIngredientId}
                      onChange={(e) => setNewIngredientId(e.target.value)}
                      className="flex-1 min-w-[200px] px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                    >
                      <option value="">Seleccionar insumo...</option>
                      {availableIngredientsForRecipe.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({UNIT_SHORT_LABELS[ing.unitOfMeasure]})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      value={newIngredientQty}
                      onChange={(e) => setNewIngredientQty(e.target.value)}
                      placeholder="Cant."
                      className="w-28 px-3 py-2 bg-surface-card border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                    <button
                      type="button"
                      onClick={handleAddRecipeIngredient}
                      className="px-3 py-2 border border-brand-cyan text-brand-cyan font-bold text-sm inline-flex items-center gap-1 hover:bg-brand-cyan/15"
                    >
                      <Plus size={15} />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-surface-line flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setRecipeRow(null)}
                  className="px-4 py-2.5 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingRecipe}
                  className="px-5 py-2.5 bg-brand-orange text-surface-base font-bold text-base hover:opacity-90 disabled:opacity-50"
                >
                  {savingRecipe ? 'Guardando...' : 'Guardar receta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewProductOpen && (
        <NewMenuItemModal
          categories={menuCategories}
          onClose={() => setIsNewProductOpen(false)}
          onCreated={loadVariants}
        />
      )}
    </div>
  );
};
