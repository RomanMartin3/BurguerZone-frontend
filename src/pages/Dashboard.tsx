import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TrendingUp, PackageSearch, AlertTriangle, Wallet, ShoppingCart } from 'lucide-react';

const Dashboard = () => {
  return (
    <div className="space-y-6">
      {/* Título y Acciones Rápidas */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-extrabold tracking-tighter text-gray-900">Resumen Operativo</h1>
        <div className="flex gap-2">
          <Button variant="secondary">Ver Reportes</Button>
          <Button>
            <ShoppingCart size={18} />
            Nueva Venta (F10)
          </Button>
        </div>
      </div>

      {/* Grilla de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* Card Principal Destacada (Ventas del día) */}
        <Card className="md:col-span-2 xl:col-span-2 border-l-4 border-l-orange-500 bg-white flex items-center justify-between p-6 shadow-sm">
          <div>
            <div className="text-gray-500 text-sm font-extrabold flex items-center gap-2 mb-1 uppercase tracking-wider">
              <TrendingUp size={16} className="text-orange-500" />
              VENTAS BRUTAS (HOY)
            </div>
            <div className="text-5xl font-black text-gray-900 tracking-tighter">$145.780,50</div>
            <div className="text-sm text-green-600 font-bold mt-1">+12.5% vs. ayer</div>
          </div>
          <div className="bg-orange-50 p-4 rounded-full border border-orange-100 shadow-inner">
            <TrendingUp size={32} className="text-orange-600" />
          </div>
        </Card>

        {/* Caja Actual (Billetera Verde) */}
        <Card className="flex items-center gap-4 bg-white shadow-sm">
          <div className="bg-green-50 p-3 rounded-lg border border-green-100 shadow-inner">
            <Wallet size={24} className="text-green-600" />
          </div>
          <div>
            <div className="text-gray-500 text-xs font-bold uppercase tracking-wider">Efectivo en Caja</div>
            <div className="text-2xl font-black text-gray-900">$25.300,00</div>
          </div>
        </Card>

        {/* Stock Bajo (Alerta Danger) */}
        <Card status="danger" className="flex items-center gap-4 bg-red-50 shadow-sm border-red-200">
          <div className="bg-red-100 p-3 rounded-lg border border-red-200 shadow-inner">
            <AlertTriangle size={24} className="text-red-600" />
          </div>
          <div>
            <div className="text-red-800 text-xs font-bold uppercase tracking-wider">Alertas de Stock</div>
            <div className="text-2xl font-black text-red-700">12 Productos</div>
          </div>
        </Card>
      </div>

      {/* Sección Inferior */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2 p-0 shadow-sm">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <h3 className="font-extrabold text-gray-800 flex items-center gap-2">
              <PackageSearch size={18} className="text-gray-500" />
              Últimos Movimientos de Stock
            </h3>
            <span className="text-xs text-orange-600 font-bold cursor-pointer hover:underline">Ver todo</span>
          </div>
          <div className="p-2 space-y-1 bg-white">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center text-sm p-3 hover:bg-gray-50 rounded-md border-b border-gray-100 last:border-0 transition-colors">
                <span className="text-gray-800 font-bold">Coca Cola 500ml (Pack x6)</span>
                <span className="text-gray-500 text-xs font-medium">Hace 2 min</span>
                <span className="font-mono text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded font-bold shadow-sm">-1 u.</span>
                <span className="text-gray-600 font-bold">Stock: 45 u.</span>
              </div>
            ))}
          </div>
        </Card>
        
        <Card status="warning" className="shadow-sm bg-orange-50 border-orange-200">
           <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={18} className="text-orange-600" />
              <h3 className="font-extrabold text-orange-900">REPOSICIÓN CRÍTICA</h3>
           </div>
           <div className="text-4xl font-black text-orange-800 tracking-tighter">4</div>
           <p className="text-sm text-orange-700 font-bold mt-1">Proveedores a contactar hoy</p>
           {/* Botón secundario adaptado a la tarjeta de advertencia */}
           <Button className="w-full mt-6 text-xs bg-white text-orange-800 border border-orange-200 hover:bg-orange-100 shadow-sm">Generar Órdenes</Button>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;