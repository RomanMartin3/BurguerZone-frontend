import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  ArrowUpDown,
  History,
  SlidersHorizontal,
  Edit3,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  createIngredient,
  fetchIngredientStockMovements,
  fetchIngredients,
  registerIngredientStockMovement,
  updateIngredient,
} from '../../services/adminService';
import type {
  IngredientDTO,
  StockMovementDTO,
  UnitOfMeasure,
} from '../../types/admin';
import {
  STOCK_MOVEMENT_LABELS,
  UNIT_LABELS,
  UNIT_SHORT_LABELS,
} from '../../types/admin';
import { formatPrice } from '../../utils/formatters';

type SortField = 'name' | 'unitOfMeasure' | 'currentStock' | 'minStockAlert' | 'unitCost' | 'status';
type SortDir = 'asc' | 'desc';

const formatQty = (value: number, unit: UnitOfMeasure): string => {
  const formatted =
    unit === 'UNIT' && Number.isInteger(value)
      ? value.toLocaleString('es-AR', { maximumFractionDigits: 0 })
      : value.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
  return `${formatted} ${UNIT_SHORT_LABELS[unit]}`;
};

export const IngredientsTab = () => {
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState<string>('');
  const [onlyLowStock, setOnlyLowStock] = useState<boolean>(false);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  // Modal crear / editar insumo
  const [editingIngredient, setEditingIngredient] = useState<IngredientDTO | null>(null);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formName, setFormName] = useState<string>('');
  const [formUnit, setFormUnit] = useState<UnitOfMeasure>('UNIT');
  const [formInitialStock, setFormInitialStock] = useState<string>('0');
  const [formMinStock, setFormMinStock] = useState<string>('0');
  const [formUnitCost, setFormUnitCost] = useState<string>('0');
  const [formActive, setFormActive] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState<boolean>(false);

  // Modal movimiento de stock (RESTOCK / ADJUSTMENT)
  const [movementTarget, setMovementTarget] = useState<IngredientDTO | null>(null);
  const [movementType, setMovementType] = useState<'RESTOCK' | 'ADJUSTMENT'>('RESTOCK');
  const [movementDelta, setMovementDelta] = useState<string>('');
  const [movementNotes, setMovementNotes] = useState<string>('');
  const [movementError, setMovementError] = useState<string | null>(null);
  const [savingMovement, setSavingMovement] = useState<boolean>(false);

  // Modal historial de movimientos
  const [historyTarget, setHistoryTarget] = useState<IngredientDTO | null>(null);
  const [historyRows, setHistoryRows] = useState<StockMovementDTO[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const loadIngredients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIngredients(false);
      setIngredients(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los insumos. Verificá que iniciaste sesión.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIngredients();
  }, [loadIngredients]);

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
    const list = ingredients.filter((item) => {
      if (onlyLowStock && !item.lowStock) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q);
    });

    const getStatusRank = (i: IngredientDTO): number => {
      if (!i.active) return 2;
      if (i.lowStock) return 0;
      return 1;
    };

    return list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, 'es');
          break;
        case 'unitOfMeasure':
          cmp = a.unitOfMeasure.localeCompare(b.unitOfMeasure);
          break;
        case 'currentStock':
          cmp = a.currentStock - b.currentStock;
          break;
        case 'minStockAlert':
          cmp = a.minStockAlert - b.minStockAlert;
          break;
        case 'unitCost':
          cmp = a.unitCost - b.unitCost;
          break;
        case 'status':
          cmp = getStatusRank(a) - getStatusRank(b);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [ingredients, onlyLowStock, search, sortDir, sortField]);

  const openCreateModal = () => {
    setEditingIngredient(null);
    setFormName('');
    setFormUnit('UNIT');
    setFormInitialStock('0');
    setFormMinStock('0');
    setFormUnitCost('0');
    setFormActive(true);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (item: IngredientDTO) => {
    setEditingIngredient(item);
    setFormName(item.name);
    setFormUnit(item.unitOfMeasure);
    setFormInitialStock(String(item.currentStock));
    setFormMinStock(String(item.minStockAlert));
    setFormUnitCost(String(item.unitCost));
    setFormActive(item.active);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const minAlert = Number(formMinStock);
    const unitCost = Number(formUnitCost);
    const initialStock = Number(formInitialStock);

    if (!formName.trim()) {
      setFormError('Ingresá el nombre del insumo.');
      return;
    }
    if (Number.isNaN(minAlert) || minAlert < 0 || Number.isNaN(unitCost) || unitCost < 0) {
      setFormError('El stock mínimo y el costo deben ser números válidos mayores o iguales a 0.');
      return;
    }

    setSavingForm(true);
    try {
      if (editingIngredient) {
        await updateIngredient(editingIngredient.id, {
          name: formName.trim(),
          unitOfMeasure: formUnit,
          minStockAlert: minAlert,
          unitCost,
          active: formActive,
        });
      } else {
        if (Number.isNaN(initialStock) || initialStock < 0) {
          setFormError('El stock inicial no puede ser negativo.');
          setSavingForm(false);
          return;
        }
        await createIngredient({
          name: formName.trim(),
          unitOfMeasure: formUnit,
          initialStock,
          minStockAlert: minAlert,
          unitCost,
          active: true,
        });
      }
      setIsFormOpen(false);
      await loadIngredients();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el insumo.'
      );
    } finally {
      setSavingForm(false);
    }
  };

  const openMovementModal = (item: IngredientDTO) => {
    setMovementTarget(item);
    setMovementType('RESTOCK');
    setMovementDelta('');
    setMovementNotes('');
    setMovementError(null);
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementTarget) return;
    setMovementError(null);

    const delta = Number(movementDelta);
    if (Number.isNaN(delta) || delta === 0) {
      setMovementError('Ingresá una cantidad distinta de 0.');
      return;
    }
    if (movementType === 'RESTOCK' && delta < 0) {
      setMovementError('Para un ingreso de mercadería (RESTOCK), la cantidad debe ser positiva.');
      return;
    }

    setSavingMovement(true);
    try {
      await registerIngredientStockMovement(movementTarget.id, {
        movementType,
        quantityDelta: delta,
        notes: movementNotes.trim() || undefined,
      });
      setMovementTarget(null);
      await loadIngredients();
    } catch (err) {
      setMovementError(
        err instanceof Error ? err.message : 'No se pudo registrar el movimiento de stock.'
      );
    } finally {
      setSavingMovement(false);
    }
  };

  const openHistoryModal = async (item: IngredientDTO) => {
    setHistoryTarget(item);
    setHistoryRows([]);
    setHistoryError(null);
    setLoadingHistory(true);
    try {
      const rows = await fetchIngredientStockMovements(item.id);
      setHistoryRows(rows);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'No se pudo cargar el historial de movimientos.'
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.lowStock).length,
    [ingredients]
  );

  return (
    <div className="flex-1 flex flex-col gap-4 overflow-hidden">
      {/* Barra de controles */}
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
              placeholder="Buscar insumo..."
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

          <button
            type="button"
            onClick={() => setOnlyLowStock((prev) => !prev)}
            className={`px-3 py-2 border text-base font-bold ${
              onlyLowStock
                ? 'border-brand-danger bg-brand-danger/15 text-brand-danger'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            Stock bajo ({lowStockCount})
          </button>

          <button
            type="button"
            onClick={() => void loadIngredients()}
            className="px-3 py-2 border border-surface-line bg-surface-card text-ink-primary font-semibold text-base flex items-center gap-1.5 hover:border-brand-cyan"
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 bg-brand-orange text-surface-base font-bold text-base flex items-center gap-2 hover:opacity-90"
        >
          <Plus size={18} />
          <span>Nuevo insumo</span>
        </button>
      </div>

      {/* Tabla de insumos */}
      <div className="flex-1 overflow-auto border border-surface-line bg-surface-card">
        {loading ? (
          <div className="h-full flex items-center justify-center p-8 text-ink-secondary text-base">
            Cargando insumos...
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center p-8 gap-3 text-center">
            <p className="text-brand-danger font-bold text-base">{error}</p>
            <button
              type="button"
              onClick={() => void loadIngredients()}
              className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
            >
              Reintentar
            </button>
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 gap-2 text-center">
            <p className="text-ink-primary font-semibold text-base">
              No hay insumos registrados que coincidan con el filtro.
            </p>
            <p className="text-ink-secondary text-base">
              Creá tus insumos de cocina (pan, medallones, cheddar, papas) para controlar el escandallo.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
              <tr className="text-sm uppercase tracking-wider text-ink-secondary">
                <th className="py-3 px-4 text-left">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Insumo</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('unitOfMeasure')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Unidad</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-40">
                  <button
                    type="button"
                    onClick={() => toggleSort('currentStock')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Stock actual</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('minStockAlert')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Mínimo</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('unitCost')}
                    className="font-bold inline-flex items-center gap-1 ml-auto hover:text-ink-primary"
                  >
                    <span>Costo unit.</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-left w-36">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="font-bold inline-flex items-center gap-1 hover:text-ink-primary"
                  >
                    <span>Estado</span>
                    <ArrowUpDown size={14} />
                  </button>
                </th>
                <th className="py-3 px-4 text-right w-72">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-line">
              {filteredAndSorted.map((item) => (
                <tr key={item.id} className="hover:bg-surface-base/50">
                  <td className="py-3 px-4 font-condensed font-bold text-xl text-ink-primary">
                    {item.name}
                  </td>
                  <td className="py-3 px-4 text-base text-ink-secondary">
                    {UNIT_LABELS[item.unitOfMeasure]}
                  </td>
                  <td className="py-3 px-4 text-right font-condensed font-bold text-xl tabular-nums text-ink-primary">
                    {formatQty(item.currentStock, item.unitOfMeasure)}
                  </td>
                  <td className="py-3 px-4 text-right text-base tabular-nums text-ink-secondary">
                    {formatQty(item.minStockAlert, item.unitOfMeasure)}
                  </td>
                  <td className="py-3 px-4 text-right font-condensed font-bold text-xl tabular-nums text-ink-primary">
                    {formatPrice(item.unitCost)}
                  </td>
                  <td className="py-3 px-4">
                    {!item.active ? (
                      <span className="px-2 py-0.5 text-sm font-bold uppercase border border-surface-line text-ink-secondary">
                        Inactivo
                      </span>
                    ) : item.lowStock ? (
                      <span className="px-2 py-0.5 text-sm font-bold uppercase border border-brand-danger text-brand-danger">
                        Stock bajo
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-sm font-bold uppercase border border-brand-veggie text-brand-veggie">
                        OK
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openMovementModal(item)}
                        className="px-2.5 py-1.5 border border-brand-cyan text-brand-cyan text-sm font-bold inline-flex items-center gap-1 hover:bg-brand-cyan/15"
                      >
                        <SlidersHorizontal size={14} />
                        <span>Ingreso / Ajuste</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-primary text-sm font-semibold inline-flex items-center gap-1 hover:border-ink-secondary"
                      >
                        <Edit3 size={14} />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void openHistoryModal(item)}
                        className="px-2.5 py-1.5 border border-surface-line bg-surface-base text-ink-secondary text-sm font-semibold inline-flex items-center gap-1 hover:border-ink-secondary hover:text-ink-primary"
                        title="Ver historial de movimientos"
                      >
                        <History size={14} />
                        <span>Movs</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Crear / Editar Insumo */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-surface-card border border-surface-line"
          >
            <div className="p-4 border-b border-surface-line flex items-center justify-between">
              <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
                {editingIngredient ? 'Editar insumo' : 'Nuevo insumo'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveIngredient(e)} className="p-4 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="p-3 border border-brand-danger bg-surface-base text-brand-danger text-sm font-bold"
                >
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                  Nombre del insumo
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  placeholder="Ej. Medallón carne 120g"
                  className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div>
                <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                  Unidad de medida
                </label>
                <select
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value as UnitOfMeasure)}
                  className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                >
                  <option value="UNIT">Unidades (u)</option>
                  <option value="GRAM">Gramos (g)</option>
                  <option value="MILLILITER">Mililitros (ml)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {!editingIngredient && (
                  <div>
                    <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                      Stock inicial
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={formInitialStock}
                      onChange={(e) => setFormInitialStock(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                    Stock mínimo alerta
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                    Costo unitario ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formUnitCost}
                    onChange={(e) => setFormUnitCost(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                  />
                </div>
              </div>

              {editingIngredient && (
                <div className="flex items-center justify-between p-3 bg-surface-base border border-surface-line">
                  <span className="text-sm font-bold uppercase text-ink-secondary">
                    Estado del insumo
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormActive((prev) => !prev)}
                    className={`px-3 py-1.5 border text-sm font-bold uppercase ${
                      formActive
                        ? 'border-brand-veggie text-brand-veggie'
                        : 'border-brand-danger text-brand-danger'
                    }`}
                  >
                    {formActive ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-surface-line flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-5 py-2.5 bg-brand-orange text-surface-base font-bold text-base hover:opacity-90 disabled:opacity-50"
                >
                  {savingForm ? 'Guardando...' : 'Guardar insumo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ingreso / Ajuste de stock */}
      {movementTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-surface-card border border-surface-line"
          >
            <div className="p-4 border-b border-surface-line flex items-center justify-between">
              <div>
                <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
                  Movimiento de stock
                </h2>
                <p className="text-base text-ink-secondary">
                  {movementTarget.name} · Actual:{' '}
                  <strong className="text-ink-primary tabular-nums">
                    {formatQty(movementTarget.currentStock, movementTarget.unitOfMeasure)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMovementTarget(null)}
                className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveMovement(e)} className="p-4 space-y-4">
              {movementError && (
                <div
                  role="alert"
                  className="p-3 border border-brand-danger bg-surface-base text-brand-danger text-sm font-bold"
                >
                  {movementError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMovementType('RESTOCK')}
                  className={`py-2.5 px-3 border font-bold text-base ${
                    movementType === 'RESTOCK'
                      ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                      : 'border-surface-line bg-surface-base text-ink-primary'
                  }`}
                >
                  Ingreso (Compra)
                </button>
                <button
                  type="button"
                  onClick={() => setMovementType('ADJUSTMENT')}
                  className={`py-2.5 px-3 border font-bold text-base ${
                    movementType === 'ADJUSTMENT'
                      ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                      : 'border-surface-line bg-surface-base text-ink-primary'
                  }`}
                >
                  Ajuste (+/-)
                </button>
              </div>

              <div>
                <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                  Cantidad ({UNIT_LABELS[movementTarget.unitOfMeasure]})
                </label>
                <input
                  type="number"
                  step="0.001"
                  value={movementDelta}
                  onChange={(e) => setMovementDelta(e.target.value)}
                  required
                  placeholder={movementType === 'RESTOCK' ? 'Ej. 50' : 'Ej. -5 o 10'}
                  className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div>
                <label className="block text-sm font-bold uppercase text-ink-secondary mb-1">
                  Motivo / Nota (opcional)
                </label>
                <input
                  type="text"
                  value={movementNotes}
                  onChange={(e) => setMovementNotes(e.target.value)}
                  placeholder="Ej. Compra proveedor / Merma cocina"
                  className="w-full px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                />
              </div>

              {editingIngredient && (
                <div className="flex items-center justify-between p-3 bg-surface-base border border-surface-line">
                  <span className="text-sm font-bold uppercase text-ink-secondary">
                    Estado del insumo
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormActive((prev) => !prev)}
                    className={`px-3 py-1.5 border text-sm font-bold uppercase ${
                      formActive
                        ? 'border-brand-veggie text-brand-veggie'
                        : 'border-brand-danger text-brand-danger'
                    }`}
                  >
                    {formActive ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-surface-line flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMovementTarget(null)}
                  className="px-4 py-2.5 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingMovement}
                  className="px-5 py-2.5 bg-brand-orange text-surface-base font-bold text-base hover:opacity-90 disabled:opacity-50"
                >
                  {savingMovement ? 'Registrando...' : 'Registrar movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Historial de Movimientos */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl bg-surface-card border border-surface-line flex flex-col max-h-[85vh]"
          >
            <div className="p-4 border-b border-surface-line flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
                  Movimientos · {historyTarget.name}
                </h2>
                <p className="text-sm text-ink-secondary">
                  Auditoría completa de ingresos, descuentos por venta y ajustes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="p-1.5 border border-surface-line text-ink-secondary hover:text-ink-primary"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-auto">
              {loadingHistory ? (
                <div className="p-8 text-center text-ink-secondary text-base">
                  Cargando historial...
                </div>
              ) : historyError ? (
                <div className="p-8 text-center text-brand-danger font-bold text-base">
                  {historyError}
                </div>
              ) : historyRows.length === 0 ? (
                <div className="p-8 text-center text-ink-secondary text-base">
                  Este insumo todavía no tiene movimientos registrados.
                </div>
              ) : (
                <table className="w-full border-collapse">
                  <thead className="sticky top-0 bg-surface-base border-b border-surface-line">
                    <tr className="text-sm uppercase text-ink-secondary">
                      <th className="py-2.5 px-4 text-left">Fecha</th>
                      <th className="py-2.5 px-4 text-left">Tipo</th>
                      <th className="py-2.5 px-4 text-right">Cantidad</th>
                      <th className="py-2.5 px-4 text-left">Notas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-line">
                    {historyRows.map((mov) => {
                      const fecha = new Date(mov.createdAt).toLocaleString('es-AR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      });
                      const positive = mov.quantityDelta > 0;
                      return (
                        <tr key={mov.id}>
                          <td className="py-2.5 px-4 text-sm text-ink-secondary tabular-nums">
                            {fecha}
                          </td>
                          <td className="py-2.5 px-4 text-sm font-bold text-ink-primary">
                            {STOCK_MOVEMENT_LABELS[mov.movementType]}
                            {mov.orderNumber ? ` (#${mov.orderNumber})` : ''}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right font-condensed font-bold text-lg tabular-nums ${
                              positive ? 'text-brand-veggie' : 'text-brand-danger'
                            }`}
                          >
                            {positive ? '+' : ''}
                            {formatQty(mov.quantityDelta, mov.unitOfMeasure)}
                          </td>
                          <td className="py-2.5 px-4 text-sm text-ink-secondary">
                            {mov.notes ?? '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
