import { useState, useEffect } from 'react';
import { apiFetch } from '../../services/api';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Edit2, Trash2, Save } from 'lucide-react';

export const TabProveedores = () => {
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [formData, setFormData] = useState({ id: null, nombre: '', telefono: '' });

  const cargar = async () => { setCargando(true); try { setProveedores(await apiFetch('/proveedores')); } finally { setCargando(false); } };
  useEffect(() => { cargar(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await apiFetch('/proveedores', { method: 'POST', body: JSON.stringify(formData) }); setFormData({ id: null, nombre: '', telefono: '' }); cargar(); } 
    catch { alert("Error al guardar"); }
  };

  const handleEliminar = async (id: number) => {
    if(!window.confirm("¿Eliminar este proveedor?")) return;
    try { await apiFetch(`/proveedores/${id}`, { method: 'DELETE' }); cargar(); } 
    catch (err: any) { alert(err.message); }
  };

  return (
    <div className="flex gap-6 h-full animate-in fade-in duration-300">
      <Card className="flex-1 p-0 overflow-hidden flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">ID</th>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">Nombre</th>
                <th className="px-6 py-4 text-left text-[11px] font-black text-slate-500 uppercase">Teléfono</th>
                <th className="px-6 py-4 text-right text-[11px] font-black text-slate-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {cargando ? <tr><td colSpan={4} className="text-center py-8">Cargando...</td></tr> : proveedores.map(prov => (
                <tr key={prov.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-mono text-xs text-slate-400">#{prov.id}</td>
                  <td className="px-6 py-3 font-bold">{prov.nombre}</td>
                  <td className="px-6 py-3 text-sm text-slate-500">{prov.telefono || '---'}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={() => setFormData(prov)} className="p-2 text-slate-400 hover:text-orange-600"><Edit2 size={16} /></button>
                    <button onClick={() => handleEliminar(prov.id)} className="p-2 text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="w-96 flex flex-col p-6">
        <h3 className="text-lg font-black uppercase mb-6 pb-2 border-b">{formData.id ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nombre del Proveedor *" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} required autoFocus />
          <Input label="Teléfono / Contacto" value={formData.telefono} onChange={e => setFormData({...formData, telefono: e.target.value})} />
          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1"><Save size={18} /> Guardar</Button>
            {formData.id && <Button type="button" variant="secondary" onClick={() => setFormData({ id: null, nombre: '', telefono: '' })}>Cancelar</Button>}
          </div>
        </form>
      </Card>
    </div>
  );
};