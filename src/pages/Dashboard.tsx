import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TrendingUp, PackageSearch, AlertTriangle, Wallet, ShoppingCart } from 'lucide-react';

const Dashboard = () => {
  return (
    <div className="space-y-6">
      {/* Título y Acciones Rápidas */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-extrabold tracking-tighter text-white">Resumen Operativo</h1>
        <div className="flex gap-2">
          <Button variant="secondary">Ver Reportes</Button>
          <Button>
            <ShoppingCart size={18} />
            Nueva Venta (F10)
          </Button>
        </div>
      </div>

      {/* Grilla de Métricas Densas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* Card Principal Destacada (Ventas del día) */}
        <Card className="md:col-span-2 xl:col-span-2 border-l-4 border-l-orange-500 bg-gray-900 flex items-center justify-between p-6">
          <div>
            <div className="text-gray-400 text-sm font-medium flex items-center gap-2 mb-1">
              <TrendingUp size={16} className="text-orange-400" />
              VENTAS BRUTAS (HOY)
            </div>
            <div className="text-5xl font-extrabold text-white tracking-tighter">$145.780,50</div>
            <div className="text-sm text-green-400 font-medium mt-1">+12.5% vs. ayer</div>
          </div>
          <div className="bg-orange-600/10 p-4 rounded-full border border-orange-900">
            <TrendingUp size={32} className="text-orange-500" />
          </div>
        </Card>

        {/* Caja Actual */}
        <Card className="flex items-center gap-4">
          <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
            <Wallet size={24} className="text-green-400" />
          </div>
          <div>
            <div className="text-gray-500 text-xs font-medium uppercase tracking-wider">Efectivo en Caja</div>
            <div className="text-2xl font-bold text-white">$25.300,00</div>
          </div>
        </Card>

        {/* Stock Bajo (Alerta Danger) */}
        <Card status="danger" className="flex items-center gap-4 bg-red-950/20">
          <div className="bg-red-900/50 p-3 rounded-lg border border-red-700">
            <AlertTriangle size={24} className="text-red-400" />
          </div>
          <div>
            <div className="text-red-300 text-xs font-medium uppercase tracking-wider">Alertas de Stock</div>
            <div className="text-2xl font-bold text-red-200">12 Productos</div>
          </div>
        </Card>
      </div>

      {/* Sección Inferior Densa (Ejemplo) */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2 p-0">
          <div className="p-4 border-b border-gray-800 flex justify-between items-center">
            <h3 className="font-bold text-white flex items-center gap-2">
              <PackageSearch size={18} className="text-gray-500" />
              Últimos Movimientos de Stock
            </h3>
            <span className="text-xs text-orange-500 font-bold cursor-pointer hover:underline">Ver todo</span>
          </div>
          <div className="p-2 space-y-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center text-sm p-2 hover:bg-gray-800 rounded">
                <span className="text-gray-200">Coca Cola 500ml (Pack x6)</span>
                <span className="text-gray-500 text-xs">Hace 2 min</span>
                <span className="font-mono text-red-400 bg-red-950/50 px-2 py-0.5 rounded">-1 u.</span>
                <span className="text-gray-400">Stock: 45 u.</span>
              </div>
            ))}
          </div>
        </Card>
        
        <Card status="warning">
           <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={18} className="text-orange-400" />
              <h3 className="font-bold text-white">REPOSICIÓN CRÍTICA</h3>
           </div>
           <div className="text-3xl font-extrabold text-white">4</div>
           <p className="text-sm text-gray-400">Proveedores a contactar hoy</p>
           <Button variant="secondary" className="w-full mt-4 text-xs">Generar Órdenes</Button>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;