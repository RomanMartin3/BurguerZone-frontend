import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, ArrowUpDown, Edit3, RefreshCw, X, ArrowRight } from 'lucide-react';
import {
  fetchAdminMenuVariants,
  updateMenuVariantPrice,
} from '../../services/adminService';
import type { AdminMenuVariantRow } from '../../types/admin';
import { formatPrice } from '../../utils/formatters';

type SortField = 'categoryName' | 'productName' | 'variantLabel' | 'price' | 'active';
type SortDir = 'asc' | 'desc';

export const MenuPricesTab = () => {
  const [rows, setRows] = useState<AdminMenuVariantRow[]>([]);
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

  const loadVariants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminMenuVariants();
      setRows(data);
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

  const categories = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.categoryName)));
    return unique;
  }, [rows]);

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

        <span className="text-sm text-ink-secondary tabular-nums">
          Mostrando {filteredAndSorted.length} variantes
        </span>
      </div>

      {/* Tabla de precios */}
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
                <th className="py-3 px-4 text-left w-48">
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
                <th className="py-3 px-4 text-left w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('variantLabel')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Variante</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-40">
                  <button
                    type="button"
                    onClick={() => toggleSort('price')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Precio</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left w-32">
                  <button
                    type="button"
                    onClick={() => toggleSort('active')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Estado</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-44">Acción</th>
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
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openPriceDialog(row)}
                      className="px-3 py-1.5 border border-brand-cyan text-brand-cyan text-sm font-bold inline-flex items-center gap-1.5 hover:bg-brand-cyan/15"
                    >
                      <Edit3 size={14} />
                      <span>Cambiar precio</span>
                    </button>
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
    </div>
  );
};
