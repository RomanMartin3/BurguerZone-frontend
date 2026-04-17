import { useState, useRef, useMemo, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useCaja } from '../context/CajaContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShoppingCart, Search, Trash2, Plus, Minus, CreditCard, PackageOpen } from 'lucide-react'; // Eliminado AlertCircle

interface Producto {
  id: number;
  nombre: string;
  sku: string;
  precioVentaActual: number;
  stockActual: number;
}

interface ItemCarrito {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

const PuntoDeVenta = () => {
  const { cajaActual } = useCaja();
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [resultadosMultiples, setResultadosMultiples] = useState<Producto[]>([]);
  const [indiceSeleccionado, setIndiceSeleccionado] = useState<number>(-1);
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [cargandoCobro, setCargandoCobro] = useState(false);
  
  const [ultimoItemAgregadoId, setUltimoItemAgregadoId] = useState<number | null>(null);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const procesandoEscaneoRef = useRef(false);
  const NEGOCIO_ID = 1;

  const totalVenta = useMemo(() => {
    return carrito.reduce((acc, item) => acc + item.subtotal, 0);
  }, [carrito]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F12') {
        e.preventDefault();
        document.getElementById('btn-cobrar')?.click();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'j') e.preventDefault();
      
      if (e.key === 'Delete' && !busqueda && carrito.length > 0) {
          eliminarDelCarrito(carrito[carrito.length - 1].producto.id);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [busqueda, carrito]);

  useEffect(() => {
    const queryLimpia = busqueda.replace(/[\n\r\t]+/g, '').trim();
    if (queryLimpia.length < 2) {
      setResultadosMultiples([]);
      setIndiceSeleccionado(-1);
      return;
    }

    const timeoutId = setTimeout(async () => {
      if (procesandoEscaneoRef.current) return;
      setCargandoBusqueda(true);
      try {
        const productos = await apiFetch<Producto[]>(`/productos/search?query=${queryLimpia}&negocioId=${NEGOCIO_ID}`);
        setResultadosMultiples(productos);
        setIndiceSeleccionado(-1);
      } catch (error) { console.error(error); } finally { setCargandoBusqueda(false); }
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [busqueda]);

  const handleKeyDownBuscador = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (resultadosMultiples.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIndiceSeleccionado((prev) => (prev < resultadosMultiples.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setIndiceSeleccionado((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && indiceSeleccionado >= 0) {
        // Si aprieta Enter y hay un producto resaltado, lo mandamos al carrito
        e.preventDefault();
        agregarAlCarrito(resultadosMultiples[indiceSeleccionado]);
      }
    }
  };

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (procesandoEscaneoRef.current) return;
    const valorReal = searchInputRef.current?.value || busqueda;
    const queryExacta = valorReal.replace(/[\n\r\t]+/g, '').trim();

    if (!queryExacta) return;
    if (resultadosMultiples.length > 0 && indiceSeleccionado >= 0) return;

    procesandoEscaneoRef.current = true;
    setCargandoBusqueda(true);

    try {
      const productos = await apiFetch<Producto[]>(`/productos/search?query=${queryExacta}&negocioId=${NEGOCIO_ID}`);
      if (productos.length === 1) {
        agregarAlCarrito(productos[0]);
      } else if (productos.length > 1) {
        setResultadosMultiples(productos);
        setIndiceSeleccionado(0);
      } else {
        setBusqueda('');
        if (searchInputRef.current) searchInputRef.current.value = '';
      }
    } catch (error) { console.error(error); } finally {
      procesandoEscaneoRef.current = false;
      setCargandoBusqueda(false);
    }
  };

  const agregarAlCarrito = (producto: Producto) => {
    setCarrito((prev) => {
      const existe = prev.find(item => item.producto.id === producto.id);
      if (existe) {
        return prev.map(item => 
          item.producto.id === producto.id 
            ? { ...item, cantidad: item.cantidad + 1, subtotal: (item.cantidad + 1) * producto.precioVentaActual }
            : item
        );
      }
      return [...prev, { producto, cantidad: 1, subtotal: producto.precioVentaActual }];
    });
    
    setUltimoItemAgregadoId(producto.id);
    setTimeout(() => setUltimoItemAgregadoId(null), 1000);

    setBusqueda('');
    if (searchInputRef.current) searchInputRef.current.value = '';
    setResultadosMultiples([]);
    setIndiceSeleccionado(-1);
    searchInputRef.current?.focus();
  };

  // FIX: RESTAURADA LA FUNCIÓN modificarCantidad
  const modificarCantidad = (productoId: number, delta: number) => {
    setCarrito((prev) => prev.map(item => {
      if (item.producto.id === productoId) {
        const nuevaCantidad = Math.max(1, item.cantidad + delta);
        return { ...item, cantidad: nuevaCantidad, subtotal: nuevaCantidad * item.producto.precioVentaActual };
      }
      return item;
    }));
  };

  const handleCobrar = async () => {
    if (carrito.length === 0 || !cajaActual) return;
    setCargandoCobro(true);
    try {
      const response = await apiFetch<any>('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          negocioId: NEGOCIO_ID,
          sesionCajaId: cajaActual.id,
          totalEsperado: totalVenta,
          items: carrito.map(item => ({ productoId: item.producto.id, cantidad: item.cantidad })),
          pagos: [{ tipoPago: "EFECTIVO", monto: totalVenta }]
        })
      });
      alert(`Venta #${response.id} procesada`);
      setCarrito([]);
    } catch (error) { alert("Error en venta"); } finally {
      setCargandoCobro(false);
      searchInputRef.current?.focus();
    }
  };

  const eliminarDelCarrito = (id: number) => {
    setCarrito(prev => prev.filter(item => item.producto.id !== id));
     searchInputRef.current?.focus();
  };

  return (
    <div className="flex h-[calc(100vh-65px)] gap-4">
      {/* PANEL IZQUIERDO: OPERATIVO */}
      <div className="flex flex-col flex-1 gap-4 overflow-hidden">
        
        <Card className="p-0 border-2 border-orange-400 shadow-xl overflow-visible z-50 relative">
          <form onSubmit={handleEnter} className="flex">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <Search size={32} className={cargandoBusqueda ? "text-orange-500 animate-spin" : "text-slate-400"} />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                 onKeyDown={handleKeyDownBuscador}
                placeholder="ESCANEAR O BUSCAR PRODUCTO..."
                className="w-full h-24 bg-white text-slate-900 pl-16 pr-6 rounded-lg focus:outline-none font-black text-3xl tracking-tight placeholder:text-slate-300 transition-all"
                autoFocus
                autoComplete="off"
              />
            </div>
          </form>

          {resultadosMultiples.length > 0 && (
            <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-2xl max-h-[400px] overflow-y-auto z-50">
                <div className="p-3 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 flex justify-between">
                  <span>Resultados Encontrados</span>
                  <span className="text-slate-400">Use ↑ ↓ y Enter</span>
                </div>
              {resultadosMultiples.map((prod, index) => (
                <div 
                  key={prod.id} 
                  onClick={() => agregarAlCarrito(prod)}
                  className={`p-4 border-b border-slate-100 cursor-pointer flex justify-between items-center transition-all ${
                             index === indiceSeleccionado ? 'bg-orange-50 border-l-8 border-l-orange-500 scale-[1.01]' : 'hover:bg-slate-50'
                            }`}
                >
                  <div className="flex items-center gap-4">
                    <PackageOpen size={28} className={index === indiceSeleccionado ? "text-orange-600" : "text-slate-400"} />
                    <div>
                      <div className={`text-xl font-black ${index === indiceSeleccionado ? 'text-orange-950' : 'text-slate-900'}`}>{prod.nombre}</div>
                      <div className="text-xs text-slate-500 font-bold uppercase mt-0.5">Stock: {prod.stockActual} | SKU: {prod.sku || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="font-mono font-black text-3xl text-orange-600">${prod.precioVentaActual.toFixed(2)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex-1 flex flex-col overflow-hidden p-0 border-slate-200">
          <div className="grid grid-cols-12 gap-2 p-3 border-b bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <div className="col-span-5">Detalle Producto</div>
            <div className="col-span-2 text-center">P. Unit</div>
            <div className="col-span-3 text-center">Cant.</div>
            <div className="col-span-2 text-right">Subtotal</div>
          </div>
          
          <div className="flex-1 overflow-y-auto bg-white">
            {carrito.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <ShoppingCart size={80} strokeWidth={1} className="opacity-20 mb-4" />
                <p className="text-xl font-black uppercase tracking-tighter">Esperando Escaneo...</p>
              </div>
            ) : (
              [...carrito].reverse().map((item) => (
                <div 
                  key={item.producto.id} 
                  className={`grid grid-cols-12 gap-2 p-2.5 items-center border-b border-slate-50 transition-all duration-300 ${
                    ultimoItemAgregadoId === item.producto.id ? 'bg-green-50 animate-pulse' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="col-span-5 flex flex-col">
                    <span className="font-black text-slate-900 text-base leading-none">{item.producto.nombre}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">{item.producto.sku}</span>
                  </div>
                  
                  <div className="col-span-2 text-center font-mono text-slate-500 font-bold">
                    ${item.producto.precioVentaActual.toFixed(2)}
                  </div>
                  
                  <div className="col-span-3 flex justify-center items-center gap-1">
                    <button 
                      onClick={() => modificarCantidad(item.producto.id, -1)} 
                      className="p-1.5 bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-600 rounded-md transition-colors active:scale-95 shadow-sm"
                      title="Disminuir"
                    >
                      <Minus size={16} strokeWidth={3} />
                    </button>
                    <span className="w-10 text-center font-black text-slate-900 text-xl">{item.cantidad}</span>
                    <button 
                      onClick={() => modificarCantidad(item.producto.id, 1)} 
                      className="p-1.5 bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-600 rounded-md transition-colors active:scale-95 shadow-sm"
                      title="Aumentar"
                    >
                      <Plus size={16} strokeWidth={3} />
                    </button>
                  </div>
                  
                  <div className="col-span-2 flex justify-end items-center gap-2">
                    <span className="font-mono font-black text-slate-900 text-lg">
                      ${item.subtotal.toFixed(2)}
                    </span>
                    <button 
                      onClick={() => eliminarDelCarrito(item.producto.id)} 
                      className="text-slate-300 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-md"
                      title="Eliminar producto"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="w-[400px] flex flex-col p-0 overflow-hidden shadow-2xl border-slate-300">
        <div className="p-8 flex-1 flex flex-col justify-end bg-white">
          <div className="space-y-4 mb-auto">
            <div className="flex justify-between items-end border-b pb-2 border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Artículos</span>
              <span className="text-3xl font-black text-slate-900">{carrito.reduce((acc, i) => acc + i.cantidad, 0)}</span>
            </div>
            <div className="flex justify-between items-end border-b pb-2 border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Subtotal</span>
              <span className="text-2xl font-bold text-slate-500 font-mono">${totalVenta.toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-12">
            <div className="text-xs font-black text-orange-500 uppercase tracking-widest mb-1">Total Final</div>
            <div className="text-8xl font-black text-slate-950 font-mono tracking-tighter leading-none">
              <span className="text-4xl align-top mr-1">$</span>
              {totalVenta.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <Button 
            id="btn-cobrar"
            onClick={handleCobrar}
            disabled={carrito.length === 0 || cargandoCobro}
            className={`w-full h-32 text-4xl font-black tracking-tighter shadow-2xl transition-all ${
              carrito.length > 0 
                ? 'bg-orange-600 hover:bg-orange-700 animate-pulse-slow' 
                : 'bg-slate-200 text-slate-400 shadow-none'
            }`}
          >
            {cargandoCobro ? 'PROCESANDO...' : (
              <div className="flex flex-col items-center">
                <CreditCard size={40} className="mb-2" />
                <span>COBRAR (F12)</span>
              </div>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default PuntoDeVenta;