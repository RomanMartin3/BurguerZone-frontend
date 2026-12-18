import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from '../services/api';
import { Search, Calendar, Trash2, X, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { formatPrice } from '../utils/formatters';

interface ProductoBusqueda {
  id: number;
  nombre: string;
}

interface ReglaPromo {
  id: number;
  cantidadNecesaria: number;
  producto?: {
    id: number;
    nombre: string;
  };
}

interface PromocionItem {
  id: number;
  nombre: string;
  tipoDescuento: 'PORCENTAJE' | 'MONTO_FIJO' | 'PRECIO_FIJO_COMBO' | string;
  valorDescuento: number;
  fechaInicio: string;
  fechaFin: string;
  activa: boolean;
  reglas?: ReglaPromo[];
}

interface ProductoSeleccionado {
  id: number;
  nombre: string;
  cantidad: number;
}

const getLocalDateString = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getLocalTimeString = (d: Date): string => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export const Promociones = () => {
  const [promociones, setPromociones] = useState<PromocionItem[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);

  const [busquedaProd, setBusquedaProd] = useState('');
  const [resultados, setResultados] = useState<ProductoBusqueda[]>([]);
  const [buscando, setBuscando] = useState(false);
  const searchTimeoutRef = useRef<number | null>(null);

  const [productosSeleccionados, setProductosSeleccionados] = useState<ProductoSeleccionado[]>([]);

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [isBorrarModalOpen, setIsBorrarModalOpen] = useState(false);
  const [idABorrar, setIdABorrar] = useState<number | null>(null);

  const hoy = new Date();
  const unaSemana = new Date();
  unaSemana.setDate(hoy.getDate() + 7);

  const [nombre, setNombre] = useState('');
  const [tipoDescuento, setTipoDescuento] = useState('PORCENTAJE');
  const [valorDescuento, setValorDescuento] = useState('');
  const [fechaInicioDate, setFechaInicioDate] = useState(() => getLocalDateString(hoy));
  const [fechaInicioTime, setFechaInicioTime] = useState(() => getLocalTimeString(hoy));
  const [fechaFinDate, setFechaFinDate] = useState(() => getLocalDateString(unaSemana));
  const [fechaFinTime, setFechaFinTime] = useState(() => getLocalTimeString(unaSemana));
  const [guardando, setGuardando] = useState(false);

  const cargarPromociones = useCallback(async () => {
    setCargandoLista(true);
    setErrorLista(null);
    try {
      const data = await apiFetch<PromocionItem[]>('/promociones');
      setPromociones(data);
    } catch (err) {
      setErrorLista(
        err instanceof Error ? err.message : 'No se pudieron cargar las promociones.'
      );
    } finally {
      setCargandoLista(false);
    }
  }, []);

  useEffect(() => {
    void cargarPromociones();
  }, [cargarPromociones]);

  useEffect(() => {
    const query = busquedaProd.trim();
    if (query.length < 2) {
      setResultados([]);
      return;
    }
    if (searchTimeoutRef.current !== null) {
      window.clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = window.setTimeout(async () => {
      setBuscando(true);
      try {
        const prods = await apiFetch<ProductoBusqueda[]>(`/productos/search?query=${query}`);
        setResultados(prods);
      } catch {
        setResultados([]);
      } finally {
        setBuscando(false);
      }
    }, 250);
    return () => {
      if (searchTimeoutRef.current !== null) {
        window.clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [busquedaProd]);

  const agregarProducto = (prod: ProductoBusqueda) => {
    if (!productosSeleccionados.some((p) => p.id === prod.id)) {
      setProductosSeleccionados((prev) => [
        ...prev,
        { id: prod.id, nombre: prod.nombre, cantidad: 1 },
      ]);
    }
    setBusquedaProd('');
    setResultados([]);
  };

  const removerProducto = (id: number) => {
    setProductosSeleccionados((prev) => prev.filter((p) => p.id !== id));
  };

  const modificarCantidad = (id: number, cantidadStr: string) => {
    const cant = Math.max(1, Number(cantidadStr) || 1);
    setProductosSeleccionados((prev) =>
      prev.map((p) => (p.id === id ? { ...p, cantidad: cant } : p))
    );
  };

  const prepararEdicion = (promo: PromocionItem) => {
    setEditandoId(promo.id);
    setNombre(promo.nombre);
    setTipoDescuento(promo.tipoDescuento);
    setValorDescuento(String(promo.valorDescuento));

    const [iniDate, iniTimeRaw] = promo.fechaInicio.split('T');
    const [finDate, finTimeRaw] = promo.fechaFin.split('T');
    if (iniDate) setFechaInicioDate(iniDate);
    if (iniTimeRaw) setFechaInicioTime(iniTimeRaw.slice(0, 5));
    if (finDate) setFechaFinDate(finDate);
    if (finTimeRaw) setFechaFinTime(finTimeRaw.slice(0, 5));

    if (promo.reglas) {
      setProductosSeleccionados(
        promo.reglas
          .filter((r) => Boolean(r.producto))
          .map((r) => ({
            id: r.producto!.id,
            nombre: r.producto!.nombre,
            cantidad: r.cantidadNecesaria || 1,
          }))
      );
    }
  };

  const cancelarEdicion = () => {
    const now = new Date();
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setEditandoId(null);
    setNombre('');
    setValorDescuento('');
    setProductosSeleccionados([]);
    setFechaInicioDate(getLocalDateString(now));
    setFechaInicioTime(getLocalTimeString(now));
    setFechaFinDate(getLocalDateString(nextWeek));
    setFechaFinTime(getLocalTimeString(nextWeek));
  };

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productosSeleccionados.length === 0 || !nombre.trim() || !valorDescuento) {
      toast.error('Completá todos los campos y agregá al menos un producto.');
      return;
    }
    setGuardando(true);

    const payload = {
      nombre: nombre.trim(),
      tipoDescuento,
      valorDescuento: Number(valorDescuento),
      fechaInicio: `${fechaInicioDate}T${fechaInicioTime}:00`,
      fechaFin: `${fechaFinDate}T${fechaFinTime}:00`,
      reglas: productosSeleccionados.map((p) => ({
        productoId: p.id,
        cantidad: p.cantidad,
      })),
    };

    try {
      if (editandoId) {
        await apiFetch(`/promociones/${editandoId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Promoción actualizada');
      } else {
        await apiFetch('/promociones', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Promoción creada correctamente');
      }
      cancelarEdicion();
      await cargarPromociones();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar la promoción');
    } finally {
      setGuardando(false);
    }
  };

  const handleToggle = async (id: number) => {
    setPromociones((prev) =>
      prev.map((p) => (p.id === id ? { ...p, activa: !p.activa } : p))
    );

    try {
      await apiFetch(`/promociones/${id}/toggle`, { method: 'PATCH' });
    } catch {
      toast.error('Error al cambiar estado');
      setPromociones((prev) =>
        prev.map((p) => (p.id === id ? { ...p, activa: !p.activa } : p))
      );
    }
  };

  const confirmarEliminacion = async () => {
    if (!idABorrar) return;
    try {
      await apiFetch(`/promociones/${idABorrar}`, { method: 'DELETE' });
      toast.success('Campaña eliminada definitivamente');
      await cargarPromociones();
    } catch {
      toast.error('Error al eliminar la promoción');
    } finally {
      setIsBorrarModalOpen(false);
      setIdABorrar(null);
    }
  };

  const formatPromoRule = (promo: PromocionItem): string => {
    if (promo.tipoDescuento === 'PORCENTAJE') return `${promo.valorDescuento}% OFF`;
    if (promo.tipoDescuento === 'PRECIO_FIJO_COMBO')
      return `Combo ${formatPrice(promo.valorDescuento)}`;
    return `Descuento ${formatPrice(promo.valorDescuento)}`;
  };

  return (
    <div className="h-full flex flex-col bg-surface-base text-ink-primary gap-4 overflow-hidden">
      <header className="border-b border-surface-line pb-4 shrink-0">
        <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
          Gestión de Promociones
        </h1>
        <p className="text-base text-ink-secondary">
          Campañas promocionales, vigencia y estado activo.
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0 overflow-hidden">
        {/* Panel izquierdo: Listado */}
        <section className="flex-1 border border-surface-line bg-surface-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-line bg-surface-base text-sm font-bold uppercase tracking-wider text-ink-secondary shrink-0">
            Historial de campañas ({promociones.length})
          </div>

          <div className="overflow-y-auto flex-1 p-4">
            {cargandoLista ? (
              <div className="p-10 text-center text-ink-secondary text-base">
                Cargando promociones...
              </div>
            ) : errorLista ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-brand-danger font-bold text-base">{errorLista}</p>
                <button
                  type="button"
                  onClick={() => void cargarPromociones()}
                  className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Reintentar
                </button>
              </div>
            ) : promociones.length === 0 ? (
              <div className="p-10 text-center text-ink-secondary text-base">
                No hay campañas cargadas todavía.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {promociones.map((promo) => (
                  <div
                    key={promo.id}
                    className={`bg-surface-base border p-4 flex flex-col gap-3 ${
                      promo.activa ? 'border-brand-veggie' : 'border-surface-line'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-condensed font-bold text-2xl text-ink-primary leading-tight">
                        {promo.nombre}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => prepararEdicion(promo)}
                          className="p-1.5 border border-surface-line text-ink-secondary hover:border-brand-cyan hover:text-brand-cyan"
                          aria-label="Editar promoción"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIdABorrar(promo.id);
                            setIsBorrarModalOpen(true);
                          }}
                          className="p-1.5 border border-surface-line text-ink-secondary hover:border-brand-danger hover:text-brand-danger"
                          aria-label="Eliminar promoción"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="inline-block text-sm font-bold px-2.5 py-0.5 border border-brand-cyan text-brand-cyan uppercase tabular-nums">
                        {formatPromoRule(promo)}
                      </span>
                    </div>

                    {promo.reglas && promo.reglas.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {promo.reglas.map((r) => (
                          <span
                            key={r.id}
                            className="text-xs font-semibold bg-surface-card border border-surface-line px-2 py-0.5 text-ink-primary"
                          >
                            {r.cantidadNecesaria > 1 ? `${r.cantidadNecesaria}x ` : ''}
                            {r.producto?.nombre}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-auto pt-3 border-t border-surface-line">
                      <div className="flex items-center gap-1.5 text-sm text-ink-secondary tabular-nums">
                        <Calendar size={14} />
                        <span>Hasta {new Date(promo.fechaFin).toLocaleDateString('es-AR')}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleToggle(promo.id)}
                        className={`px-3 py-1 border text-xs font-bold uppercase ${
                          promo.activa
                            ? 'border-brand-veggie bg-brand-veggie/15 text-brand-veggie'
                            : 'border-surface-line bg-surface-card text-ink-secondary hover:border-ink-secondary'
                        }`}
                      >
                        {promo.activa ? 'Activa' : 'Inactiva'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Panel derecho: Formulario */}
        <aside className="w-full lg:w-[400px] border border-surface-line bg-surface-card flex flex-col shrink-0 overflow-hidden">
          <div
            className={`p-4 border-b border-surface-line bg-surface-base flex items-center justify-between ${
              editandoId ? 'border-l-4 border-l-brand-cyan' : ''
            }`}
          >
            <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
              {editandoId ? 'Editando promoción' : 'Nueva campaña / combo'}
            </h2>
            {editandoId && (
              <span className="text-xs font-bold uppercase text-brand-cyan">Editando</span>
            )}
          </div>

          <div className="p-5 flex-1 overflow-y-auto">
            <form onSubmit={(e) => void handleRegistrar(e)} className="space-y-4">
              {/* Buscador de productos */}
              <div className="space-y-1.5 relative">
                <label
                  htmlFor="promo-prod-search"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  1. Productos y cantidad
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                      buscando ? 'text-brand-cyan' : 'text-ink-secondary'
                    }`}
                  />
                  <input
                    id="promo-prod-search"
                    type="text"
                    value={busquedaProd}
                    onChange={(e) => setBusquedaProd(e.target.value)}
                    placeholder="Buscar producto..."
                    className="w-full pl-9 pr-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
                  />
                </div>
                {resultados.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-surface-base border border-brand-cyan max-h-48 overflow-y-auto z-50 divide-y divide-surface-line">
                    {resultados.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => agregarProducto(prod)}
                        className="w-full text-left p-2.5 text-base font-semibold text-ink-primary hover:bg-surface-card"
                      >
                        {prod.nombre}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {productosSeleccionados.length > 0 && (
                <div className="space-y-1.5">
                  {productosSeleccionados.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-2 bg-surface-base p-2 border border-surface-line"
                    >
                      <span className="flex-1 text-sm font-semibold text-ink-primary truncate">
                        {prod.nombre}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-ink-secondary uppercase">Cant</span>
                        <input
                          type="number"
                          min="1"
                          value={prod.cantidad}
                          onChange={(e) => modificarCantidad(prod.id, e.target.value)}
                          className="w-14 px-2 py-1 bg-surface-card border border-surface-line text-center font-bold text-base text-ink-primary tabular-nums focus:outline-none focus:border-brand-cyan"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removerProducto(prod.id)}
                        className="p-1 text-ink-secondary hover:text-brand-danger"
                        aria-label="Quitar producto"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="promo-nombre"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  Nombre de la promo *
                </label>
                <input
                  id="promo-nombre"
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  placeholder="Ej: Promo 2x Clásica"
                  className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="promo-tipo"
                    className="block text-sm font-bold uppercase text-ink-secondary"
                  >
                    Tipo regla
                  </label>
                  <select
                    id="promo-tipo"
                    value={tipoDescuento}
                    onChange={(e) => setTipoDescuento(e.target.value)}
                    className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-sm font-semibold focus:outline-none focus:border-brand-cyan"
                  >
                    <option value="PORCENTAJE">Porcentaje (%)</option>
                    <option value="MONTO_FIJO">Descuento x ítem ($)</option>
                    <option value="PRECIO_FIJO_COMBO">Precio fijo combo ($)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="promo-valor"
                    className="block text-sm font-bold uppercase text-ink-secondary"
                  >
                    Valor *
                  </label>
                  <input
                    id="promo-valor"
                    type="number"
                    step="0.01"
                    min="0"
                    value={valorDescuento}
                    onChange={(e) => setValorDescuento(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-base text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="block text-sm font-bold uppercase text-ink-secondary">
                    Inicio de campaña
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={fechaInicioDate}
                      onChange={(e) => setFechaInicioDate(e.target.value)}
                      className="px-2.5 py-2 bg-surface-base border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                    <input
                      type="time"
                      value={fechaInicioTime}
                      onChange={(e) => setFechaInicioTime(e.target.value)}
                      className="px-2.5 py-2 bg-surface-base border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-sm font-bold uppercase text-ink-secondary">
                    Fin de campaña
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={fechaFinDate}
                      onChange={(e) => setFechaFinDate(e.target.value)}
                      className="px-2.5 py-2 bg-surface-base border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                    <input
                      type="time"
                      value={fechaFinTime}
                      onChange={(e) => setFechaFinTime(e.target.value)}
                      className="px-2.5 py-2 bg-surface-base border border-surface-line text-ink-primary text-sm tabular-nums focus:outline-none focus:border-brand-cyan"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-surface-line">
                <button
                  type="submit"
                  disabled={guardando || productosSeleccionados.length === 0}
                  className="flex-1 py-3 px-4 bg-brand-orange text-surface-base font-condensed font-bold text-xl uppercase tracking-wide hover:opacity-90 disabled:opacity-50"
                >
                  {guardando
                    ? 'Guardando...'
                    : editandoId
                    ? 'Guardar cambios'
                    : 'Crear promoción'}
                </button>
                {editandoId && (
                  <button
                    type="button"
                    onClick={cancelarEdicion}
                    className="px-3 py-3 border border-surface-line bg-surface-base text-ink-primary font-bold text-sm"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>
        </aside>
      </div>

      <ConfirmModal
        isOpen={isBorrarModalOpen}
        onClose={() => setIsBorrarModalOpen(false)}
        onConfirm={() => void confirmarEliminacion()}
        titulo="¿Eliminar promoción?"
        mensaje="Esta acción borrará la campaña de forma permanente."
        textoConfirmar="Sí, eliminar"
      />
    </div>
  );
};
