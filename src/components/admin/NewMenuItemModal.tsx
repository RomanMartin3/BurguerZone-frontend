import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { createMenuItem } from '../../services/adminService';
import type { MenuCategoryOption } from '../../types/admin';

interface VariantDraft {
  label: string;
  price: string;
}

interface NewMenuItemModalProps {
  categories: MenuCategoryOption[];
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

export const NewMenuItemModal = ({
  categories,
  onClose,
  onCreated,
}: NewMenuItemModalProps) => {
  const [categoryId, setCategoryId] = useState<string>(
    categories.length > 0 ? String(categories[0].id) : ''
  );
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [veggie, setVeggie] = useState(false);
  const [combo, setCombo] = useState(false);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { label: 'UNICA', price: '' },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleVariantChange = (
    index: number,
    field: keyof VariantDraft,
    value: string
  ) => {
    setVariants((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, [field]: value } : v))
    );
    setError(null);
  };

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { label: '', price: '' }]);
  };

  const removeVariantRow = (index: number) => {
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedCategoryId = Number(categoryId);
    if (!parsedCategoryId) {
      setError('Seleccioná una categoría.');
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('El nombre del producto es obligatorio.');
      return;
    }

    if (variants.length === 0) {
      setError('Agregá al menos una variante con su precio.');
      return;
    }

    const parsedVariants: { label: string; price: number; displayOrder: number; active: boolean }[] = [];
    const seenLabels = new Set<string>();

    for (let i = 0; i < variants.length; i++) {
      const label = variants[i].label.trim().toUpperCase();
      const price = Number(variants[i].price);

      if (!label) {
        setError(`La variante #${i + 1} debe tener una etiqueta (ej. SIMPLE, DOBLE, UNICA).`);
        return;
      }
      if (seenLabels.has(label)) {
        setError(`La etiqueta "${label}" está repetida.`);
        return;
      }
      seenLabels.add(label);

      if (variants[i].price.trim() === '' || Number.isNaN(price) || price < 0) {
        setError(`Ingresá un precio válido para la variante "${label}".`);
        return;
      }

      parsedVariants.push({
        label,
        price,
        displayOrder: i + 1,
        active: true,
      });
    }

    setSaving(true);
    try {
      await createMenuItem({
        categoryId: parsedCategoryId,
        name: trimmedName,
        description: description.trim() || undefined,
        veggie,
        combo,
        active: true,
        variants: parsedVariants,
      });
      await onCreated();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo crear el producto.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-surface-base/80 flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-xl bg-surface-card border border-surface-line flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-line shrink-0">
          <div>
            <h2 className="font-condensed font-bold text-2xl uppercase tracking-wide text-ink-primary">
              Nuevo producto
            </h2>
            <p className="text-sm text-ink-secondary">
              Agregá un producto a la carta con una o más variantes de precio.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 text-ink-secondary hover:text-ink-primary border border-transparent hover:border-surface-line"
            aria-label="Cerrar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
                Categoría *
              </span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
              >
                {categories.length === 0 && (
                  <option value="">Sin categorías disponibles</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
                Nombre del producto *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Smash Bacon"
                maxLength={120}
                required
                autoFocus
                className="px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
              Descripción (opcional)
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Medallón 120g, cheddar, panceta ahumada y salsa BZ"
              maxLength={500}
              className="px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
            />
          </label>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={veggie}
                onChange={(e) => setVeggie(e.target.checked)}
                className="w-4 h-4 accent-brand-cyan"
              />
              <span className="text-base font-semibold text-ink-primary">Es Veggie</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={combo}
                onChange={(e) => setCombo(e.target.checked)}
                className="w-4 h-4 accent-brand-cyan"
              />
              <span className="text-base font-semibold text-ink-primary">Es Combo</span>
            </label>
          </div>

          {/* Variantes */}
          <div className="border-t border-surface-line pt-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-ink-secondary">
                Variantes y precios *
              </span>
              <button
                type="button"
                onClick={addVariantRow}
                className="px-2.5 py-1 border border-brand-cyan text-brand-cyan text-sm font-bold inline-flex items-center gap-1 hover:bg-brand-cyan/15"
              >
                <Plus size={14} />
                <span>Agregar variante</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {variants.map((variant, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={variant.label}
                    onChange={(e) => handleVariantChange(idx, 'label', e.target.value)}
                    placeholder="Ej. SIMPLE, DOBLE, UNICA"
                    maxLength={40}
                    className="flex-1 px-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base uppercase placeholder:normal-case placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
                  />
                  <div className="relative w-36">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary font-bold">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={variant.price}
                      onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-7 pr-3 py-2 bg-surface-base border border-surface-line text-ink-primary text-base tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                  </div>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVariantRow(idx)}
                      className="p-2 border border-surface-line text-ink-secondary hover:text-brand-danger hover:border-brand-danger"
                      aria-label="Quitar variante"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-3 py-2 border border-brand-danger bg-brand-danger/10 text-brand-danger text-sm font-semibold">
              {error}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-line">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base hover:border-ink-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 border border-brand-cyan bg-brand-cyan/15 text-brand-cyan font-bold text-base hover:bg-brand-cyan hover:text-surface-base disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Crear producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
