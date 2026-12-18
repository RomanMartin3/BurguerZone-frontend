import { useEffect, useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import type { MenuProduct, MenuVariant, ModifierOption } from '../../types/pos';
import { formatModifierKitchenLabel, formatPrice } from '../../utils/formatters';

interface ModifierPanelProps {
  isOpen: boolean;
  product: MenuProduct | null;
  variant: MenuVariant | null;
  allModifiers: ModifierOption[];
  initialSelectedIds: number[];
  submitLabel: string;
  onClose: () => void;
  onConfirm: (selectedModifiers: ModifierOption[]) => void;
}

export const ModifierPanel = ({
  isOpen,
  product,
  variant,
  allModifiers,
  initialSelectedIds,
  submitLabel,
  onClose,
  onConfirm,
}: ModifierPanelProps) => {
  const [selectedIds, setSelectedIds] = useState<number[]>(initialSelectedIds);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(initialSelectedIds);
      setValidationError(null);
    }
  }, [isOpen, initialSelectedIds]);

  const availableModifiers = useMemo(() => {
    if (!product) return [];
    const allowed = new Set(product.modifierIds);
    return allModifiers.filter((m) => allowed.has(m.id));
  }, [product, allModifiers]);

  const choiceModifiers = useMemo(
    () => availableModifiers.filter((m) => m.type === 'CHOICE'),
    [availableModifiers]
  );

  const removalModifiers = useMemo(
    () => availableModifiers.filter((m) => m.type === 'REMOVAL'),
    [availableModifiers]
  );

  const additionModifiers = useMemo(
    () => availableModifiers.filter((m) => m.type === 'ADDITION'),
    [availableModifiers]
  );

  const selectedModifiers = useMemo(
    () => availableModifiers.filter((m) => selectedIds.includes(m.id)),
    [availableModifiers, selectedIds]
  );

  const sinAderezosModifier = useMemo(
    () => removalModifiers.find((m) => m.name.toUpperCase() === 'SIN ADEREZOS'),
    [removalModifiers]
  );

  const toggleModifier = (mod: ModifierOption) => {
    setValidationError(null);
    setSelectedIds((prev) => {
      const exists = prev.includes(mod.id);

      // Elección única obligatoria (ej. Pan Francés vs Pan Árabe)
      if (mod.type === 'CHOICE' && product?.requiredChoice?.mode === 'SINGLE') {
        const sameGroupIds = new Set(
          choiceModifiers
            .filter((c) => c.choiceGroup === mod.choiceGroup)
            .map((c) => c.id)
        );
        const withoutGroup = prev.filter((id) => !sameGroupIds.has(id));
        return [...withoutGroup, mod.id];
      }

      // En Chori, elegir un aderezo quita "SIN ADEREZOS", y viceversa
      if (mod.choiceGroup === 'ADEREZO' && !exists && sinAderezosModifier) {
        return [...prev.filter((id) => id !== sinAderezosModifier.id), mod.id];
      }

      if (sinAderezosModifier && mod.id === sinAderezosModifier.id && !exists) {
        const aderezoIds = new Set(
          choiceModifiers.filter((c) => c.choiceGroup === 'ADEREZO').map((c) => c.id)
        );
        return [...prev.filter((id) => !aderezoIds.has(id)), mod.id];
      }

      if (exists) {
        return prev.filter((id) => id !== mod.id);
      }
      return [...prev, mod.id];
    });
  };

  const handleConfirm = () => {
    if (!product || !variant) return;

    if (product.requiredChoice) {
      const { group, mode } = product.requiredChoice;
      const chosenInGroup = selectedModifiers.filter((m) => m.choiceGroup === group);

      if (mode === 'SINGLE' && chosenInGroup.length === 0) {
        setValidationError('Seleccioná una opción obligatoria antes de continuar.');
        return;
      }

      if (mode === 'MULTI') {
        const hasSinAderezos = Boolean(
          sinAderezosModifier && selectedIds.includes(sinAderezosModifier.id)
        );
        if (chosenInGroup.length === 0 && !hasSinAderezos) {
          setValidationError('Elegí al menos un aderezo o marcá "SIN ADEREZOS".');
          return;
        }
      }
    }

    onConfirm(selectedModifiers);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!isOpen || !product || !variant) return null;

  const extrasTotal = selectedModifiers.reduce((sum, m) => sum + m.extraPrice, 0);
  const unitTotal = variant.price + extrasTotal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-base/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modifier-panel-title"
        className="w-full max-w-xl bg-surface-card border border-surface-line flex flex-col max-h-[90vh]"
      >
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-4 p-4 border-b border-surface-line">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="modifier-panel-title"
                className="font-condensed font-bold text-2xl text-ink-primary uppercase tracking-wide"
              >
                {product.name}
                {variant.label !== 'UNICA' ? ` — ${variant.label}` : ''}
              </h2>
              {product.isVeggie && (
                <span className="px-2 py-0.5 text-sm font-bold uppercase border border-brand-veggie text-brand-veggie">
                  VEGGIE
                </span>
              )}
            </div>
            <p className="text-ink-secondary text-base mt-1 tabular-nums">
              Base {formatPrice(variant.price)}
              {extrasTotal > 0 ? ` + Extras ${formatPrice(extrasTotal)} = ${formatPrice(unitTotal)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 border border-surface-line text-ink-secondary hover:text-ink-primary hover:border-ink-secondary"
            aria-label="Cerrar panel de modificadores"
          >
            <X size={20} />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-4 space-y-5 overflow-y-auto flex-1">
          {validationError && (
            <div
              role="alert"
              className="p-3 border border-brand-danger bg-surface-base text-brand-danger font-semibold text-base"
            >
              {validationError}
            </div>
          )}

          {/* Elecciones obligatorias (Pan / Aderezos) */}
          {choiceModifiers.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-bold uppercase tracking-wide text-ink-primary">
                  {product.requiredChoice?.label ?? 'Elección'}
                </h3>
                {product.requiredChoice && (
                  <span className="text-sm font-semibold uppercase text-brand-cyan">
                    Obligatorio
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {choiceModifiers.map((mod) => {
                  const selected = selectedIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod)}
                      className={`px-3 py-3 border text-left font-semibold text-base flex items-center justify-between ${
                        selected
                          ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                          : 'border-surface-line bg-surface-base text-ink-primary hover:border-ink-secondary'
                      }`}
                    >
                      <span>{formatModifierKitchenLabel(mod)}</span>
                      {selected && <Check size={18} />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Exclusiones (SIN) */}
          {removalModifiers.length > 0 && (
            <section>
              <h3 className="text-base font-bold uppercase tracking-wide text-ink-secondary mb-2">
                Exclusiones (SIN)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {removalModifiers.map((mod) => {
                  const selected = selectedIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod)}
                      className={`px-3 py-3 border text-left font-semibold text-base flex items-center justify-between ${
                        selected
                          ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                          : 'border-surface-line bg-surface-base text-ink-primary hover:border-ink-secondary'
                      }`}
                    >
                      <span>{formatModifierKitchenLabel(mod)}</span>
                      {selected && <Check size={18} />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Agregados (EXTRA) */}
          {additionModifiers.length > 0 && (
            <section>
              <h3 className="text-base font-bold uppercase tracking-wide text-ink-secondary mb-2">
                Agregados (EXTRA)
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {additionModifiers.map((mod) => {
                  const selected = selectedIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModifier(mod)}
                      className={`px-3 py-3 border text-left font-semibold text-base flex items-center justify-between ${
                        selected
                          ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                          : 'border-surface-line bg-surface-base text-ink-primary hover:border-ink-secondary'
                      }`}
                    >
                      <span>{formatModifierKitchenLabel(mod)}</span>
                      <span className="font-condensed font-bold text-lg tabular-nums">
                        +{formatPrice(mod.extraPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {availableModifiers.length === 0 && (
            <p className="text-ink-secondary text-base">
              Este producto no tiene modificadores configurados.
            </p>
          )}
        </div>

        {/* Acciones */}
        <div className="p-4 border-t border-surface-line flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 border border-surface-line bg-surface-base text-ink-primary font-semibold text-base hover:border-ink-secondary"
          >
            Cancelar <span className="text-ink-secondary text-sm ml-1">[Esc]</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-3 bg-brand-orange text-surface-base font-bold text-base flex items-center gap-2 hover:opacity-90"
          >
            <span>{submitLabel}</span>
            <span className="font-condensed font-bold text-lg tabular-nums">
              {formatPrice(unitTotal)}
            </span>
            <span className="text-sm font-semibold opacity-80">[Enter]</span>
          </button>
        </div>
      </div>
    </div>
  );
};
