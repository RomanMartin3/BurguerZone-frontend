import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../services/api';
import { Search, Trash2, Edit2, X, Phone, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import ModalCobroDeuda from '../components/ui/ModalCobroDeuda';
import { formatPrice } from '../utils/formatters';

interface Cliente {
  id: number;
  nombre: string;
  telefono: string;
  saldoDeuda: number;
  limiteCredito: number;
}

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [limiteCredito, setLimiteCredito] = useState('50000');
  const [guardando, setGuardando] = useState(false);

  const [isBorrarModalOpen, setIsBorrarModalOpen] = useState(false);
  const [idABorrar, setIdABorrar] = useState<number | null>(null);

  const [isCobroDeudaModalOpen, setIsCobroDeudaModalOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null);

  const cargarClientes = useCallback(async () => {
    setCargandoLista(true);
    setErrorLista(null);
    try {
      const data = await apiFetch<Cliente[]>(`/clientes/search?query=${busqueda.trim()}`);
      setClientes(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudieron cargar los clientes.';
      setErrorLista(msg);
      toast.error(msg);
    } finally {
      setCargandoLista(false);
    }
  }, [busqueda]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void cargarClientes();
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [cargarClientes]);

  const prepararEdicion = (cliente: Cliente) => {
    setEditandoId(cliente.id);
    setNombre(cliente.nombre);
    setTelefono(cliente.telefono || '');
    setLimiteCredito(String(cliente.limiteCredito));
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setNombre('');
    setTelefono('');
    setLimiteCredito('50000');
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);

    const payload = {
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      limiteCredito: Number(limiteCredito),
    };

    try {
      if (editandoId) {
        await apiFetch(`/clientes/${editandoId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Cliente actualizado correctamente');
      } else {
        await apiFetch('/clientes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Cliente registrado correctamente');
      }
      cancelarEdicion();
      await cargarClientes();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar el cliente');
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!idABorrar) return;
    try {
      await apiFetch(`/clientes/${idABorrar}`, { method: 'DELETE' });
      toast.success('Cliente eliminado');
      await cargarClientes();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo eliminar el cliente');
    } finally {
      setIsBorrarModalOpen(false);
      setIdABorrar(null);
    }
  };

  const abrirModalCobro = (cliente: Cliente) => {
    setClienteSeleccionado(cliente);
    setIsCobroDeudaModalOpen(true);
  };

  return (
    <div className="h-full flex flex-col bg-surface-base text-ink-primary gap-4 overflow-hidden">
      <header className="border-b border-surface-line pb-4 shrink-0">
        <h1 className="font-condensed font-bold text-3xl uppercase tracking-wide text-ink-primary">
          Cartera de Clientes
        </h1>
        <p className="text-base text-ink-secondary">
          Gestión de clientes, cuentas corrientes y límites de crédito.
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0 overflow-hidden">
        {/* Tabla de clientes */}
        <section className="flex-1 border border-surface-line bg-surface-card flex flex-col overflow-hidden">
          <div className="p-3 border-b border-surface-line bg-surface-base shrink-0">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
              />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cliente por nombre o teléfono..."
                className="w-full pl-10 pr-8 py-2.5 bg-surface-card border border-surface-line text-ink-primary text-base placeholder:text-ink-secondary focus:outline-none focus:border-brand-cyan"
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1"
                  aria-label="Limpiar búsqueda"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-auto flex-1">
            {cargandoLista ? (
              <div className="p-10 text-center text-ink-secondary text-base">
                Cargando clientes...
              </div>
            ) : errorLista ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-brand-danger font-bold text-base">{errorLista}</p>
                <button
                  type="button"
                  onClick={() => void cargarClientes()}
                  className="px-4 py-2 border border-surface-line bg-surface-base text-ink-primary font-bold text-base"
                >
                  Reintentar
                </button>
              </div>
            ) : clientes.length === 0 ? (
              <div className="p-10 text-center text-ink-secondary text-base">
                No hay clientes registrados.
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-surface-base border-b border-surface-line">
                  <tr className="text-sm uppercase tracking-wider text-ink-secondary">
                    <th className="px-4 py-3 text-left font-bold">Nombre / Contacto</th>
                    <th className="px-4 py-3 text-right font-bold w-40">Límite crédito</th>
                    <th className="px-4 py-3 text-right font-bold w-40">Saldo deuda</th>
                    <th className="px-4 py-3 text-right font-bold w-48">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-line">
                  {clientes.map((cliente) => (
                    <tr key={cliente.id} className="hover:bg-surface-base/50">
                      <td className="px-4 py-3">
                        <div className="font-condensed font-bold text-xl text-ink-primary uppercase">
                          {cliente.nombre}
                        </div>
                        {cliente.telefono && (
                          <div className="text-sm text-ink-secondary flex items-center gap-1.5 mt-0.5 tabular-nums">
                            <Phone size={13} />
                            <span>{cliente.telefono}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-condensed font-bold text-xl text-ink-secondary tabular-nums">
                        {formatPrice(cliente.limiteCredito)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`font-condensed font-bold text-2xl tabular-nums ${
                            cliente.saldoDeuda > 0 ? 'text-brand-danger' : 'text-brand-veggie'
                          }`}
                        >
                          {formatPrice(cliente.saldoDeuda)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModalCobro(cliente)}
                            disabled={cliente.saldoDeuda <= 0}
                            className={`px-2.5 py-1.5 border text-sm font-bold inline-flex items-center gap-1 ${
                              cliente.saldoDeuda <= 0
                                ? 'border-surface-line text-ink-secondary/40 cursor-not-allowed'
                                : 'border-brand-veggie text-brand-veggie hover:bg-brand-veggie/15'
                            }`}
                            title="Cobrar deuda"
                          >
                            <Banknote size={15} />
                            <span>Cobrar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => prepararEdicion(cliente)}
                            className="p-2 border border-surface-line bg-surface-base text-ink-secondary hover:border-brand-cyan hover:text-brand-cyan"
                            aria-label="Editar cliente"
                          >
                            <Edit2 size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIdABorrar(cliente.id);
                              setIsBorrarModalOpen(true);
                            }}
                            disabled={cliente.saldoDeuda > 0}
                            className={`p-2 border ${
                              cliente.saldoDeuda > 0
                                ? 'border-surface-line text-ink-secondary/40 cursor-not-allowed'
                                : 'border-surface-line bg-surface-base text-ink-secondary hover:border-brand-danger hover:text-brand-danger'
                            }`}
                            aria-label="Eliminar cliente"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Panel derecho: Formulario */}
        <aside className="w-full lg:w-[380px] border border-surface-line bg-surface-card flex flex-col shrink-0 overflow-hidden">
          <div
            className={`p-4 border-b border-surface-line bg-surface-base flex items-center justify-between ${
              editandoId ? 'border-l-4 border-l-brand-cyan' : ''
            }`}
          >
            <h2 className="font-condensed font-bold text-2xl uppercase text-ink-primary">
              {editandoId ? 'Modificar cliente' : 'Inscribir cliente'}
            </h2>
            {editandoId && (
              <span className="text-xs font-bold uppercase text-brand-cyan">Editando</span>
            )}
          </div>

          <div className="p-5 flex-1 overflow-y-auto">
            <form onSubmit={(e) => void handleGuardar(e)} className="space-y-4">
              <div className="space-y-1">
                <label
                  htmlFor="cli-nombre"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  Nombre completo *
                </label>
                <input
                  id="cli-nombre"
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  placeholder="Ej: Juan Pérez"
                  className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-base focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cli-tel"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  Teléfono
                </label>
                <input
                  id="cli-tel"
                  type="text"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Ej: 261 555-1234"
                  className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary text-base tabular-nums focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cli-limite"
                  className="block text-sm font-bold uppercase text-ink-secondary"
                >
                  Límite de crédito ($) *
                </label>
                <input
                  id="cli-limite"
                  type="number"
                  step="1"
                  min="0"
                  value={limiteCredito}
                  onChange={(e) => setLimiteCredito(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-surface-base border border-surface-line text-ink-primary font-condensed font-bold text-2xl text-right tabular-nums focus:outline-none focus:border-brand-cyan"
                />
              </div>

              <div className="flex gap-2 pt-3 border-t border-surface-line">
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-3 px-4 bg-brand-orange text-surface-base font-condensed font-bold text-xl uppercase tracking-wide hover:opacity-90 disabled:opacity-50"
                >
                  {guardando ? 'Guardando...' : editandoId ? 'Guardar cambios' : 'Registrar cliente'}
                </button>
                {editandoId && (
                  <button
                    type="button"
                    onClick={cancelarEdicion}
                    className="px-3 py-3 border border-surface-line bg-surface-base text-ink-primary hover:border-ink-secondary"
                    aria-label="Cancelar edición"
                  >
                    <X size={18} />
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
        titulo="¿Eliminar cliente?"
        mensaje="Solo puede ejecutarse si el saldo de deuda es cero."
        textoConfirmar="Sí, eliminar"
      />

      <ModalCobroDeuda
        isOpen={isCobroDeudaModalOpen}
        onClose={() => setIsCobroDeudaModalOpen(false)}
        cliente={clienteSeleccionado}
        onPagoExitoso={() => {
          setIsCobroDeudaModalOpen(false);
          void cargarClientes();
        }}
      />
    </div>
  );
}
