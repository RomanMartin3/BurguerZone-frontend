import { useState } from 'react';
import { Package, Tag } from 'lucide-react';
import { IngredientsTab } from '../components/admin/IngredientsTab';
import { MenuPricesTab } from '../components/admin/MenuPricesTab';

type AdminTab = 'INGREDIENTS' | 'PRICES';

export const Administracion = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('INGREDIENTS');

  return (
    <div className="h-full flex flex-col bg-surface-base text-ink-primary gap-4 overflow-hidden">
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-surface-line pb-4 shrink-0">
        <div>
          <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
            Administración
          </h1>
          <p className="text-base text-ink-secondary">
            Gestión de insumos de cocina, movimientos de stock y precios de la carta.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('INGREDIENTS')}
            className={`px-4 py-2.5 border font-bold text-base flex items-center gap-2 ${
              activeTab === 'INGREDIENTS'
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            <Package size={18} />
            <span>Insumos y stock</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PRICES')}
            className={`px-4 py-2.5 border font-bold text-base flex items-center gap-2 ${
              activeTab === 'PRICES'
                ? 'border-brand-cyan bg-brand-cyan/15 text-brand-cyan'
                : 'border-surface-line bg-surface-card text-ink-primary hover:border-ink-secondary'
            }`}
          >
            <Tag size={18} />
            <span>Precios de carta</span>
          </button>
        </div>
      </div>

      {activeTab === 'INGREDIENTS' ? <IngredientsTab /> : <MenuPricesTab />}
    </div>
  );
};

export default Administracion;
