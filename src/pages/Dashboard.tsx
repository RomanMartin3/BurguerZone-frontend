import { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Card } from '../components/ui/Card';
import { useNavigate } from 'react-router-dom'; // 1. Importamos useNavigate
import { 
  TrendingUp, Wallet, ShoppingCart, AlertTriangle, 
  Calendar, CreditCard, Activity, PackageX, PlusCircle // 2. Agregamos PlusCircle
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { startOfDay, endOfDay, startOfWeek, startOfMonth, subDays, format } from 'date-fns';
import { es } from 'date-fns/locale';

// --- Interfaces de Datos ---
interface Kpis { totalVentas: number; gananciaNeta: number; cantidadVentas: number; ticketPromedio: number; }
interface TopProd { nombreProducto: string; cantidadVendida: number; totalRecaudado: number; }
interface MedioPago { tipoPago: string; montoTotal: number; }
interface Evolucion { periodo: string; total: number; }
interface Alerta { id: number; nombre: string; stockActual: number; stockMinimoAlerta: number; sku: string; }

// --- Colores para los Gráficos ---
const COLORS = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#f43f5e', '#eab308', '#06b6d4', '#f472b6', '#84cc16', '#a855f7'];
const PAGO_COLORS: Record<string, string> = { 'EFECTIVO': '#10b981', 'MERCADOPAGO': '#0ea5e9', 'DEBITO': '#6366f1', 'CREDITO': '#8b5cf6' };

export const Dashboard = () => {
  // Navegación
  const navigate = useNavigate(); // 3. Instanciamos navigate

  // Filtros de Fecha
  const [fechaDesde, setFechaDesde] = useState<Date>(startOfDay(new Date()));
  const [fechaHasta, setFechaHasta] = useState<Date>(endOfDay(new Date()));
  const [rangoActivo, setRangoActivo] = useState('hoy');

  // Estados de Datos
  const [kpis, setKpis] = useState<Kpis>({ totalVentas: 0, gananciaNeta: 0, cantidadVentas: 0, ticketPromedio: 0 });
  const [topProductos, setTopProductos] = useState<TopProd[]>([]);
  const [mediosPago, setMediosPago] = useState<MedioPago[]>([]);
  const [evolucion, setEvolucion] = useState<Evolucion[]>([]);
  const [alertasStock, setAlertasStock] = useState<Alerta[]>([]);
  const [cargando, setCargando] = useState(true);

  // Formateadores
  const formatIso = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm:ss");
  const formatInputDate = (date: Date) => format(date, "yyyy-MM-dd");
  const formatDinero = (num: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(num || 0);

  // Carga Centralizada (BFF)
  const cargarDashboard = async () => {
    setCargando(true);
    try {
      const qs = `?desde=${formatIso(fechaDesde)}&hasta=${formatIso(fechaHasta)}`;
      
      const [resKpis, resTop, resPagos, resEv, resAlertas] = await Promise.all([
        apiFetch<Kpis>(`/reportes/kpis${qs}`),
        apiFetch<TopProd[]>(`/reportes/top-productos${qs}`),
        apiFetch<MedioPago[]>(`/reportes/medios-pago${qs}`),
        apiFetch<Evolucion[]>(`/reportes/evolucion${qs}`),
        apiFetch<Alerta[]>('/reportes/alertas-stock') 
      ]);

      setKpis(resKpis);
      setTopProductos(resTop);
      setMediosPago(resPagos);
      setEvolucion(resEv);
      setAlertasStock(resAlertas);
    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarDashboard(); }, [fechaDesde, fechaHasta]);

  // Manejo de Filtros Rápidos
  const setFiltroRelativo = (tipo: string) => {
    const hoy = new Date();
    setRangoActivo(tipo);
    if (tipo === 'hoy') { setFechaDesde(startOfDay(hoy)); setFechaHasta(endOfDay(hoy)); }
    else if (tipo === 'ayer') { setFechaDesde(startOfDay(subDays(hoy, 1))); setFechaHasta(endOfDay(subDays(hoy, 1))); }
    else if (tipo === 'semana') { setFechaDesde(startOfWeek(hoy, {weekStartsOn: 1})); setFechaHasta(endOfDay(hoy)); }
    else if (tipo === 'mes') { setFechaDesde(startOfMonth(hoy)); setFechaHasta(endOfDay(hoy)); }
  };

  // Manejo de Fechas Personalizadas (Inputs)
  const handleCustomDesde = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number);
    setFechaDesde(startOfDay(new Date(y, m - 1, d)));
    setRangoActivo('custom');
  };

  const handleCustomHasta = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number);
    setFechaHasta(endOfDay(new Date(y, m - 1, d)));
    setRangoActivo('custom');
  };

  return (
    <div className="flex flex-col space-y-6 h-full animate-in fade-in duration-500 pb-10">
      
      {/* ---------------- HEADER Y FILTROS ---------------- */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="text-orange-600" /> Rendimiento del Negocio
          </h1>
          <p className="text-sm font-medium text-slate-500">Analíticas en tiempo real basadas en tu facturación.</p>
        </div>
        
        {/* Controles Derecha (Filtros + Botón) */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
          
          {/* Controles de Fecha */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200 w-full sm:w-auto">
            <Calendar size={16} className="text-slate-400 ml-1 hidden sm:block" />
            
            {/* Presets Rápidos */}
            <div className="flex gap-1 sm:border-r border-slate-300 sm:pr-3 flex-wrap">
              {['hoy', 'ayer', 'semana', 'mes'].map(rango => (
                <button 
                  key={rango} onClick={() => setFiltroRelativo(rango)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all uppercase tracking-widest ${rangoActivo === rango ? 'bg-white shadow-sm text-orange-600 border border-slate-200' : 'text-slate-500 hover:bg-slate-200/50'}`}
                >
                  {rango}
                </button>
              ))}
            </div>

            {/* Inputs Personalizados (Desde - Hasta) */}
            <div className="flex items-center gap-2 px-1 w-full sm:w-auto justify-between">
              <input 
                type="date" 
                value={formatInputDate(fechaDesde)}
                onChange={handleCustomDesde}
                className={`text-xs font-bold bg-white border rounded-md px-2 py-1.5 outline-none focus:border-orange-500 transition-colors w-full sm:w-auto ${rangoActivo === 'custom' ? 'border-orange-300 text-orange-700' : 'border-slate-200 text-slate-600'}`}
              />
              <span className="text-slate-400 text-xs font-bold">a</span>
              <input 
                type="date" 
                value={formatInputDate(fechaHasta)}
                onChange={handleCustomHasta}
                className={`text-xs font-bold bg-white border rounded-md px-2 py-1.5 outline-none focus:border-orange-500 transition-colors w-full sm:w-auto ${rangoActivo === 'custom' ? 'border-orange-300 text-orange-700' : 'border-slate-200 text-slate-600'}`}
              />
            </div>
          </div>

          {/* ---> NUEVO BOTÓN DE ACCIÓN RÁPIDA <--- */}
          <button 
            onClick={() => navigate('/pos')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 sm:py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all font-bold text-sm tracking-wide"
          >
            <PlusCircle size={18} />
            Nueva Venta (F10)
          </button>
        </div>
      </div>

      {/* ---------------- NIVEL 1: KPIS ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="flex flex-col justify-center p-5 border-l-4 border-l-orange-500 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-5"><TrendingUp size={100} /></div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5"><Wallet size={14}/> Ingresos Totales</span>
          <span className="text-4xl font-black text-slate-900 font-mono tracking-tighter">{formatDinero(kpis.totalVentas)}</span>
        </Card>
        
        <Card className="flex flex-col justify-center p-5 border-l-4 border-l-emerald-500 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-5"><Activity size={100} /></div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5"><TrendingUp size={14} className="text-emerald-500"/> Ganancia Neta Estimada</span>
          <span className="text-4xl font-black text-slate-900 font-mono tracking-tighter">{formatDinero(kpis.gananciaNeta)}</span>
        </Card>

        <Card className="flex flex-col justify-center p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5"><ShoppingCart size={14}/> Operaciones (Tickets)</span>
          <span className="text-4xl font-black text-slate-900 font-mono tracking-tighter">{kpis.cantidadVentas}</span>
        </Card>

        <Card className="flex flex-col justify-center p-5 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5"><CreditCard size={14}/> Ticket Promedio</span>
          <span className="text-4xl font-black text-slate-900 font-mono tracking-tighter">{formatDinero(kpis.ticketPromedio)}</span>
        </Card>
      </div>

      {/* ---------------- NIVEL 2: GRÁFICOS PRINCIPALES ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Evolución de Ventas */}
        <Card className="lg:col-span-2 p-5 shadow-sm min-h-[350px] flex flex-col">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6">Evolución de Ingresos</h3>
          {cargando ? <div className="flex-1 bg-slate-100 animate-pulse rounded-lg"></div> : (
            <div className="flex-1 w-full h-full min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={evolucion} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="periodo" tick={{fontSize: 10, fill: '#64748b'}} tickFormatter={(v) => v.split(' ')[1] || v.split('-')[2]} axisLine={false} tickLine={false} />
                  <YAxis tick={{fontSize: 11, fill: '#64748b'}} tickFormatter={(v) => `$${v/1000}k`} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: any) => [formatDinero(Number(value)), "Ventas"]} labelStyle={{color: '#0f172a', fontWeight: 'bold'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Area type="monotone" dataKey="total" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" activeDot={{r: 6, fill: '#f97316', stroke: '#fff', strokeWidth: 2}} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Medios de Pago */}
        <Card className="p-5 shadow-sm min-h-[350px] flex flex-col">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-2">Distribución de Pagos</h3>
          {cargando ? <div className="flex-1 bg-slate-100 animate-pulse rounded-lg mt-4"></div> : (
            <div className="flex-1 flex items-center justify-center relative min-h-[250px]">
              {mediosPago.length === 0 ? <p className="text-slate-400 font-bold text-sm">Sin datos en este rango</p> : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={mediosPago} dataKey="montoTotal" nameKey="tipoPago" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                      {mediosPago.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PAGO_COLORS[entry.tipoPago] || COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => formatDinero(Number(value))} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '11px', fontWeight: 'bold', color: '#475569'}} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* ---------------- NIVEL 3: TOP PRODUCTOS Y ALERTAS ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Top 10 Productos */}
        <Card className="lg:col-span-2 p-5 shadow-sm min-h-[350px]">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6">Top Productos Más Vendidos</h3>
          {cargando ? <div className="h-64 bg-slate-100 animate-pulse rounded-lg"></div> : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProductos} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  
                  <XAxis 
                    dataKey="nombreProducto" 
                    tick={{fontSize: 12, fill: '#334155', fontWeight: 600}} 
                    axisLine={false} 
                    tickLine={false}
                  />
                  
                  <YAxis type="number" tick={{fontSize: 11, fill: '#64748b'}} axisLine={false} tickLine={false} />
                  
                  <Tooltip 
                    cursor={{fill: '#f8fafc'}} 
                    formatter={(value: any, name: any) => [name === 'cantidadVendida' ? Number(value) : formatDinero(Number(value)), name === 'cantidadVendida' ? 'Unidades' : 'Recaudado']} 
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} 
                  />
                  
                  <Bar dataKey="cantidadVendida" radius={[4, 4, 0, 0]} barSize={40}>
                    {topProductos.map((entry, index) => (
                      <Cell key={`cell-bar-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Alertas de Stock (Crítico) - TAMAÑOS MAXIMIZADOS */}
        <Card className="p-0 shadow-sm flex flex-col border-red-200">
          <div className="bg-red-50 p-5 border-b border-red-100 flex items-center gap-3 rounded-t-xl">
            <PackageX className="text-red-600" size={24} />
            <h3 className="text-base font-black text-red-800 uppercase tracking-widest">Atención: Stock Bajo</h3>
            <span className="ml-auto bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full">{alertasStock.length}</span>
          </div>
          <div className="overflow-y-auto max-h-72 p-3">
            {cargando ? <div className="p-6 text-center text-base text-slate-400 font-bold">Verificando stock...</div> : 
             alertasStock.length === 0 ? (
               <div className="p-10 text-center text-emerald-600 font-bold text-base flex flex-col items-center gap-3">
                 <AlertTriangle size={32} className="opacity-50" />
                 Stock saludable. No hay alertas.
               </div>
             ) : (
               <div className="space-y-2">
                 {alertasStock.map(alerta => (
                   <div key={alerta.id} className="flex justify-between items-center p-4 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors shadow-sm">
                     <div className="overflow-hidden">
                       <p className="text-base font-black text-slate-900 truncate">{alerta.nombre}</p>
                       <p className="text-xs font-mono text-slate-500 mt-1">SKU: {alerta.sku || 'N/A'}</p>
                     </div>
                     <div className="text-right pl-4">
                       <span className="text-3xl font-black font-mono text-red-600 leading-none">{alerta.stockActual}</span>
                       <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Min: {alerta.stockMinimoAlerta}</p>
                     </div>
                   </div>
                 ))}
               </div>
             )}
          </div>
        </Card>
      </div>

    </div>
  );
};

export default Dashboard;