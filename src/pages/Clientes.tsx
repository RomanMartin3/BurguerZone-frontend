import { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Users, Search, Trash2, Edit2, X, Phone, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import ModalCobroDeuda from '../components/ui/ModalCobroDeuda';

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

  const cargarClientes = async () => {
    setCargandoLista(true);
    try {
      const data = await apiFetch<Cliente[]>(`/clientes/search?query=${busqueda.trim()}`);
      setClientes(data);
    } catch (error) {
      toast.error("Error al cargar clientes");
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => { cargarClientes(); }, 300);
    return () => clearTimeout(timeoutId);
  }, [busqueda]);

  const prepararEdicion = (cliente: Cliente) => {
    setEditandoId(cliente.id);
    setNombre(cliente.nombre);
    setTelefono(cliente.telefono || '');
    setLimiteCredito(cliente.limiteCredito.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    const payload = { nombre: nombre.trim(), telefono: telefono.trim(), limiteCredito: Number(limiteCredito) };

    try {
      if (editandoId) {
        await apiFetch(`/clientes/${editandoId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success("Cliente actualizado con éxito");
      } else {
        await apiFetch('/clientes', { method: 'POST', body: JSON.stringify(payload) });
        toast.success("Cliente registrado correctamente");
      }
      cancelarEdicion();
      cargarClientes();
    } catch (error: any) {
      toast.error(error.message || "Error al guardar el cliente");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!idABorrar) return;
    try {
      await apiFetch(`/clientes/${idABorrar}`, { method: 'DELETE' });
      toast.success("Cliente removido");
      cargarClientes();
    } catch (error: any) {
      toast.error(error.message || "No se pudo eliminar el cliente");
    } finally {
      setIsBorrarModalOpen(false);
      setIdABorrar(null);
    }
  };

  const abrirModalCobro = (cliente: Cliente) => {
    setClienteSeleccionado(cliente);
    setIsCobroDeudaModalOpen(true);
  };

  const formatDinero = (num: any) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(num) || 0);

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] animate-in fade-in duration-300">
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2"><Users size={28} className="text-orange-600" /> Cartera de Clientes</h1>
        <p className="text-sm font-medium text-slate-500 mt-1">Gestione cuentas corrientes y límites de crédito.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0 overflow-hidden">
        <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200">
          <div className="p-4 border-b bg-slate-50 relative">
            <Search size={18} className="absolute left-7 top-7 text-slate-400" />
            <input type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar cliente..." className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-lg outline-none font-bold text-sm focus:ring-2 focus:ring-orange-500 transition-all shadow-sm" />
          </div>
          <div className="overflow-x-auto flex-1 bg-white">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Nombre / Contacto</th>
                  <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Límite Crédito</th>
                  <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Saldo Deuda</th>
                  <th className="px-6 py-4 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {cargandoLista ? (
                  <tr><td colSpan={4} className="text-center py-10 text-slate-400 font-bold">Cargando...</td></tr>
                ) : clientes.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-10 text-slate-400 font-bold">No hay clientes.</td></tr>
                ) : (
                  clientes.map((cliente) => (
                    <tr key={cliente.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-black text-slate-900 uppercase">{cliente.nombre}</div>
                        {cliente.telefono && <div className="text-xs text-slate-400 font-bold flex items-center gap-1 mt-0.5"><Phone size={12} /> {cliente.telefono}</div>}
                      </td>
                      <td className="px-6 py-4 text-sm font-mono font-bold text-slate-600 text-right">{formatDinero(cliente.limiteCredito)}</td>
                      <td className="px-6 py-4 text-right"><span className={`text-base font-mono font-black ${cliente.saldoDeuda > 0 ? 'text-red-600' : 'text-slate-900'}`}>{formatDinero(cliente.saldoDeuda)}</span></td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <button 
                                    onClick={() => abrirModalCobro(cliente)} 
                                    disabled={cliente.saldoDeuda <= 0} 
                                    className={`p-1.5 rounded-md transition-colors ${cliente.saldoDeuda <= 0 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:text-green-600 hover:bg-green-50'}`} 
                                    title="Cobrar Deuda"
                                    >
                                    <Banknote size={16} />
                            </button>
                          <button onClick={() => prepararEdicion(cliente)} className="text-slate-400 hover:text-blue-600 p-1.5 hover:bg-blue-50 rounded-md transition-colors"><Edit2 size={16} /></button>
                          <button onClick={() => { setIdABorrar(cliente.id); setIsBorrarModalOpen(true); }} disabled={cliente.saldoDeuda > 0} className={`p-1.5 rounded-md transition-colors ${cliente.saldoDeuda > 0 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:text-red-600 hover:bg-red-50'}`}><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="w-full lg:w-[380px] bg-white border-slate-200 shadow-xl flex flex-col p-0 overflow-hidden shrink-0">
          <div className={`p-4 text-white transition-colors duration-500 ${editandoId ? 'bg-blue-600' : 'bg-slate-900'}`}>
            <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2">{editandoId ? 'Modificar Registro' : 'Inscribir Cliente'}</h3>
          </div>
          <div className="p-6 flex-1 bg-slate-50">
            <form onSubmit={handleGuardar} className="space-y-5">
              <Input label="Nombre Completo *" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
              <Input label="Teléfono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
              <Input label="Límite Crédito ($) *" type="number" step="0.01" value={limiteCredito} onChange={(e) => setLimiteCredito(e.target.value)} required />
              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <Button type="submit" disabled={guardando} className={`flex-1 text-white font-black h-12 uppercase transition-all ${editandoId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-orange-600 hover:bg-orange-700'}`}>
                  {guardando ? 'Procesando...' : (editandoId ? 'Actualizar' : 'Registrar')}
                </Button>
                {editandoId && <Button type="button" onClick={cancelarEdicion} variant="secondary" className="px-4 h-12"><X size={18} /></Button>}
              </div>
            </form>
          </div>
        </Card>
      </div>

      <ConfirmModal
        isOpen={isBorrarModalOpen} onClose={() => setIsBorrarModalOpen(false)} onConfirm={confirmarEliminacion}
        titulo="¿Eliminar cliente?" mensaje="Solo puede ejecutarse si el saldo de deuda es cero." textoConfirmar="Eliminar Definitivamente"
      />

      <ModalCobroDeuda
        isOpen={isCobroDeudaModalOpen}
        onClose={() => setIsCobroDeudaModalOpen(false)}
        cliente={clienteSeleccionado}
        onPagoExitoso={() => {
          setIsCobroDeudaModalOpen(false);
          cargarClientes(); // Recarga la lista para que impacte el nuevo saldo restado
        }}
      />
    </div>
  );
}