import { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Settings, Save, Trash2, Edit2, Tags, Truck, AlertCircle } from 'lucide-react';

export const Configuracion = () => {
  const NEGOCIO_ID = 1;
  const [activeTab, setActiveTab] = useState<'categorias' | 'proveedores'>('categorias');
  
  // Estados de datos
  const [categorias, setCategorias] = useState<any[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [cargando, setCargando] = useState(false);
  const [errorBackend, setErrorBackend] = useState<string | null>(null);

  // Estados de formularios
  const [catFormData, setCatFormData] = useState({ id: null, nombre: '' });
  const [provFormData, setProvFormData] = useState({ id: null, nombre: '', telefono: '' });

  const cargarDatos = async () => {
    setCargando(true);
    try {
      if (activeTab === 'categorias') {
        const data = await apiFetch<any[]>(`/categorias?negocioId=${NEGOCIO_ID}`);
        setCategorias(data);
      } else {
        const data = await apiFetch<any[]>(`/proveedores?negocioId=${NEGOCIO_ID}`);
        setProveedores(data);
      }
    } catch (error) {
      console.error("Error al cargar", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    setErrorBackend(null);
    limpiarFormularios();
  }, [activeTab]);

  const limpiarFormularios = () => {
    setCatFormData({ id: null, nombre: '' });
    setProvFormData({ id: null, nombre: '', telefono: '' });
  };

  // --- HANDLERS CATEGORÍAS ---
  const handleSaveCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/categorias?negocioId=${NEGOCIO_ID}`, {
        method: 'POST',
        body: JSON.stringify(catFormData)
      });
      limpiarFormularios();
      cargarDatos();
    } catch (error) { alert("Error al guardar categoría"); }
  };

  const handleEliminarCategoria = async (id: number) => {
    if(!window.confirm("¿Eliminar esta categoría?")) return;
    setErrorBackend(null);
    try {
      await apiFetch(`/categorias/${id}`, { method: 'DELETE' });
      cargarDatos();
    } catch (error: any) { 
      // Capturamos la DataIntegrityViolationException enviada desde Spring Boot
      setErrorBackend(error.message || "Error al eliminar."); 
    }
  };

  // --- HANDLERS PROVEEDORES ---
  const handleSaveProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/proveedores?negocioId=${NEGOCIO_ID}`, {
        method: 'POST',
        body: JSON.stringify(provFormData)
      });
      limpiarFormularios();
      cargarDatos();
    } catch (error) { alert("Error al guardar proveedor"); }
  };

  const handleEliminarProveedor = async (id: number) => {
    if(!window.confirm("¿Eliminar este proveedor?")) return;
    setErrorBackend(null);
    try {
      await apiFetch(`/proveedores/${id}`, { method: 'DELETE' });
      cargarDatos();
    } catch (error: any) { 
      setErrorBackend(error.message || "Error al eliminar."); 
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      
      {/* HEADER Y TABS */}
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Settings size={28} className="text-slate-600" />
          Ajustes y Catálogos
        </h1>
        <p className="text-sm font-medium text-slate-500 mt-1 mb-6">
          Gestioná los parámetros auxiliares de tu negocio.
        </p>

        <div className="flex gap-4 border-b border-slate-200">
          <button 
            onClick={() => setActiveTab('categorias')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'categorias' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Tags size={18} /> Categorías
          </button>
          <button 
            onClick={() => setActiveTab('proveedores')}
            className={`px-4 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'proveedores' ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <Truck size={18} /> Proveedores
          </button>
        </div>
      </div>

      {errorBackend && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-lg flex items-start gap-2 shadow-sm">
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <span>{errorBackend}</span>
        </div>
      )}

      {/* SPLIT LAYOUT: LISTA IZQUIERDA / FORMULARIO DERECHA */}
      <div className="flex gap-6 flex-1 overflow-hidden">
        
        {/* PANEL IZQUIERDO: GRILLA */}
        <Card className="flex-1 p-0 overflow-hidden flex flex-col border-slate-200 shadow-sm">
          <div className="overflow-y-auto flex-1">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">ID</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Nombre</th>
                  {activeTab === 'proveedores' && (
                    <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest">Teléfono / Contacto</th>
                  )}
                  <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {cargando ? (
                  <tr><td colSpan={4} className="text-center py-8 text-slate-400">Cargando...</td></tr>
                ) : activeTab === 'categorias' ? (
                  categorias.map(cat => (
                    <tr key={cat.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-mono text-xs text-slate-400">#{cat.id}</td>
                      <td className="px-6 py-3 font-bold text-slate-900">{cat.nombre}</td>
                      <td className="px-6 py-3 text-right">
                        <button onClick={() => setCatFormData(cat)} className="p-2 text-slate-400 hover:text-orange-600 transition-colors"><Edit2 size={16} /></button>
                        <button onClick={() => handleEliminarCategoria(cat.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))
                ) : (
                  proveedores.map(prov => (
                    <tr key={prov.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-mono text-xs text-slate-400">#{prov.id}</td>
                      <td className="px-6 py-3 font-bold text-slate-900">{prov.nombre}</td>
                      <td className="px-6 py-3 text-sm text-slate-500">{prov.telefono || '---'}</td>
                      <td className="px-6 py-3 text-right">
                        <button onClick={() => setProvFormData(prov)} className="p-2 text-slate-400 hover:text-orange-600 transition-colors"><Edit2 size={16} /></button>
                        <button onClick={() => handleEliminarProveedor(prov.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* PANEL DERECHO: FORMULARIO FIJO */}
        <Card className="w-96 bg-white border-slate-200 shadow-sm flex flex-col p-6">
          <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-6 pb-2 border-b border-slate-100">
            {(activeTab === 'categorias' ? catFormData.id : provFormData.id) ? 'Editar Registro' : 'Nuevo Registro'}
          </h3>

          {activeTab === 'categorias' ? (
            <form onSubmit={handleSaveCategoria} className="space-y-4 flex-1">
              <Input
                label="Nombre de la Categoría *"
                value={catFormData.nombre}
                onChange={e => setCatFormData({...catFormData, nombre: e.target.value})}
                placeholder="Ej: Golosinas, Lácteos..."
                required autoFocus
              />
              <div className="pt-4 flex gap-2">
                <Button type="submit" className="flex-1"><Save size={18} /> Guardar</Button>
                {catFormData.id && <Button type="button" variant="secondary" onClick={limpiarFormularios}>Cancelar</Button>}
              </div>
            </form>
          ) : (
            <form onSubmit={handleSaveProveedor} className="space-y-4 flex-1">
              <Input
                label="Nombre del Proveedor *"
                value={provFormData.nombre}
                onChange={e => setProvFormData({...provFormData, nombre: e.target.value})}
                placeholder="Ej: Distribuidora Oeste"
                required autoFocus
              />
              <Input
                label="Teléfono / Contacto"
                value={provFormData.telefono}
                onChange={e => setProvFormData({...provFormData, telefono: e.target.value})}
                placeholder="Ej: 261 555 1234"
              />
              <div className="pt-4 flex gap-2">
                <Button type="submit" className="flex-1"><Save size={18} /> Guardar</Button>
                {provFormData.id && <Button type="button" variant="secondary" onClick={limpiarFormularios}>Cancelar</Button>}
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Configuracion;