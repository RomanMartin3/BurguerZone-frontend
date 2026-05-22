import { useState, useRef, useMemo, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useCaja } from '../context/CajaContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShoppingCart, Search, Trash2, Plus, Minus, CreditCard, PackageOpen, Tag, X } from 'lucide-react';
import { CobroModal } from '../components/pos/CobroModal';
import { toast } from 'sonner';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { PesoModal } from '../components/pos/PesoModal';

interface Producto {
  id: number;
  nombre: string;
  sku: string;
  precioVentaActual: number;
  stockActual: number;
  unidadMedida?: string;
}

interface ItemCarrito {
  producto: Producto;
  cantidad: number;
  subtotal: number;
  precioOriginal: number; 
  precioCobrado: number;  
  promoNombre?: string;
}

const PuntoDeVenta = () => {
  const { cajaActual } = useCaja();
  const [busqueda, setBusqueda] = useState('');
  
  const [carrito, setCarrito] = useState<ItemCarrito[]>(() => {
    const saved = localStorage.getItem('carrito_pos');
    return saved ? JSON.parse(saved) : [];
  });

  const [resultadosMultiples, setResultadosMultiples] = useState<Producto[]>([]);
  const [indiceSeleccionado, setIndiceSeleccionado] = useState<number>(-1);
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [cargandoCobro, setCargandoCobro] = useState(false);
  const [promocionesActivas, setPromocionesActivas] = useState<any[]>([]);
  const [ultimoItemAgregadoId, setUltimoItemAgregadoId] = useState<number | null>(null);
  
  const [isCobroModalOpen, setIsCobroModalOpen] = useState(false);
  const [isVaciarModalOpen, setIsVaciarModalOpen] = useState(false);
  const [isPesoModalOpen, setIsPesoModalOpen] = useState(false);
  const [productoParaPeso, setProductoParaPeso] = useState<Producto | null>(null);
 
  const searchInputRef = useRef<HTMLInputElement>(null);
  const procesandoEscaneoRef = useRef(false);

  // --- ESCUDO ANTI-DESCARGAS (NIVEL GLOBAL) ---
  useEffect(() => {
    const preventDownloads = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', preventDownloads, true);
    return () => window.removeEventListener('keydown', preventDownloads, true);
  }, []);

  useEffect(() => {
    localStorage.setItem('carrito_pos', JSON.stringify(carrito));
  }, [carrito]);

  useEffect(() => {
    apiFetch<any[]>(`/promociones`).then(setPromocionesActivas).catch(console.error);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!isCobroModalOpen && !isPesoModalOpen && !isVaciarModalOpen && e.target instanceof Element && e.target.nodeName !== 'BUTTON' && e.target.nodeName !== 'INPUT') {
         searchInputRef.current?.focus();
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isCobroModalOpen, isPesoModalOpen, isVaciarModalOpen]);

  // MOTOR DE PROMOCIONES
  const carritoCalculado = useMemo(() => {
    let items = carrito.map(item => ({
        ...item, precioOriginal: item.producto.precioVentaActual, cantidadDisponibleParaPromos: item.cantidad,
        descuentoAcumulado: 0, promoNombre: undefined as string | undefined,
        precioCobrado: item.producto.precioVentaActual, subtotal: item.producto.precioVentaActual * item.cantidad
    }));

    const activas = promocionesActivas.filter(p => p.activa && p.reglas && p.reglas.length > 0);

    const simularAhorro = (promo: any, currentItems: typeof items) => {
        let multiplicador = Infinity;
        for (const regla of promo.reglas) {
            const match = currentItems.find(i => i.producto.id === regla.producto?.id);
            const cantReq = regla.cantidadNecesaria || 1;
            if (!match || match.cantidadDisponibleParaPromos < cantReq) return 0;
            multiplicador = Math.min(multiplicador, Math.floor(match.cantidadDisponibleParaPromos / cantReq));
        }
        if (multiplicador === 0 || multiplicador === Infinity) return 0;
        const esFijoCombo = promo.tipoDescuento === 'PRECIO_FIJO_COMBO' || promo.reglas[0].tipoDescuento === 'PRECIO_FIJO_COMBO';
        let ahorroPromo = 0;
        if (esFijoCombo) {
            let sumaOriginal = 0;
            promo.reglas.forEach((r: any) => { sumaOriginal += (r.producto?.precioVentaActual || 0) * (r.cantidadNecesaria || 1); });
            ahorroPromo = Math.max(0, sumaOriginal - (promo.reglas[0].valorDescuento || promo.valorDescuento));
        } else {
            promo.reglas.forEach((r: any) => {
                let desc = r.tipoDescuento === 'PORCENTAJE' ? (r.producto?.precioVentaActual || 0) * (r.valorDescuento / 100) : r.valorDescuento;
                ahorroPromo += desc * (r.cantidadNecesaria || 1);
            });
        }
        return ahorroPromo * multiplicador;
    };

    activas.sort((a, b) => simularAhorro(b, items) - simularAhorro(a, items));

    activas.forEach(promo => {
        let multiplicador = Infinity;
        for (const regla of promo.reglas) {
            const match = items.find(i => i.producto.id === regla.producto?.id);
            if (!match || match.cantidadDisponibleParaPromos < (regla.cantidadNecesaria || 1)) { multiplicador = 0; break; }
            multiplicador = Math.min(multiplicador, Math.floor(match.cantidadDisponibleParaPromos / (regla.cantidadNecesaria || 1)));
        }

        if (multiplicador > 0 && multiplicador !== Infinity) {
            const esFijoCombo = promo.tipoDescuento === 'PRECIO_FIJO_COMBO' || promo.reglas[0].tipoDescuento === 'PRECIO_FIJO_COMBO';
            let sumaOriginal = 0;
            if (esFijoCombo) promo.reglas.forEach((r: any) => { sumaOriginal += (r.producto?.precioVentaActual || 0) * (r.cantidadNecesaria || 1); });

            promo.reglas.forEach((regla: any) => {
                const match = items.find(i => i.producto.id === regla.producto?.id)!;
                const cantAConsumir = (regla.cantidadNecesaria || 1) * multiplicador;
                match.cantidadDisponibleParaPromos -= cantAConsumir;
                match.promoNombre = promo.nombre;

                let descRegla = 0;
                if (esFijoCombo) {
                    const precioFijoCombo = regla.valorDescuento || promo.valorDescuento;
                    const descUnitario = match.precioOriginal - (precioFijoCombo * (match.precioOriginal / sumaOriginal));
                    descRegla = descUnitario * cantAConsumir;
                } else {
                    descRegla = (regla.tipoDescuento === 'PORCENTAJE' ? match.precioOriginal * (regla.valorDescuento / 100) : regla.valorDescuento) * cantAConsumir;
                }
                match.descuentoAcumulado += descRegla;
            });
        }
    });

    return items.map(item => {
        const subtotalCalc = Math.max(0, (item.precioOriginal * item.cantidad) - item.descuentoAcumulado);
        return { ...item, subtotal: subtotalCalc, precioCobrado: item.cantidad > 0 ? subtotalCalc / item.cantidad : item.precioOriginal };
    });
  }, [carrito, promocionesActivas]);

  const totalVenta = useMemo(() => carritoCalculado.reduce((acc, item) => acc + item.subtotal, 0), [carritoCalculado]);
  const subtotalBruto = useMemo(() => carritoCalculado.reduce((sum, item) => sum + (item.precioOriginal * item.cantidad), 0), [carritoCalculado]);
  const totalAhorrado = subtotalBruto - totalVenta;

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F12' && carrito.length > 0 && !isCobroModalOpen) {
        e.preventDefault(); setIsCobroModalOpen(true);
      }
      if (e.key === 'Escape') {
        if (isCobroModalOpen) setIsCobroModalOpen(false);
        if (isPesoModalOpen) setIsPesoModalOpen(false);
        if (isVaciarModalOpen) setIsVaciarModalOpen(false);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
      if (e.key === 'Delete' && !busqueda && carrito.length > 0 && !isCobroModalOpen) {
          eliminarDelCarrito(carrito[carrito.length - 1].producto.id);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [busqueda, carrito, isCobroModalOpen, isPesoModalOpen, isVaciarModalOpen]);

  useEffect(() => {
    const queryParaBuscar = busqueda.trim();
    if (queryParaBuscar.length < 3) { setResultadosMultiples([]); setIndiceSeleccionado(-1); return; }
    
    const timeoutId = setTimeout(async () => {
      if (procesandoEscaneoRef.current) return;
      setCargandoBusqueda(true);
      try {
        const data = await apiFetch<Producto[]>(`/productos/search?query=${queryParaBuscar}`);
        setResultadosMultiples(data);
        setIndiceSeleccionado(-1);
      } catch (error) { console.error(error); } finally { setCargandoBusqueda(false); }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [busqueda]);

  const handleKeyDownBuscador = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'j') {
        e.preventDefault(); // Bloqueo extra local
    }
    if (resultadosMultiples.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setIndiceSeleccionado(p => (p < resultadosMultiples.length - 1 ? p + 1 : p)); } 
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIndiceSeleccionado(p => (p > 0 ? p - 1 : 0)); } 
      else if (e.key === 'Enter' && indiceSeleccionado >= 0) { 
        e.preventDefault(); 
        agregarAlCarrito(resultadosMultiples[indiceSeleccionado]); 
      }
    }
  };

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (procesandoEscaneoRef.current) return;
    
    // LIMPIEZA CRÍTICA: Aquí quitamos la basura del escáner antes de ir al servidor
    const queryFinal = busqueda.replace(/[\n\r\t]+/g, '').trim();
    if (!queryFinal) return;

    procesandoEscaneoRef.current = true;
    setCargandoBusqueda(true);
    try {
      const productos = await apiFetch<Producto[]>(`/productos/search?query=${queryFinal}`);
      if (productos.length === 1) {
        agregarAlCarrito(productos[0]);
      } else if (productos.length > 1) {
        setResultadosMultiples(productos);
        setIndiceSeleccionado(0);
      } else {
        toast.error("Producto no encontrado");
        setBusqueda('');
      }
    } catch (error) { 
      console.error(error); 
    } finally {
      procesandoEscaneoRef.current = false; 
      setCargandoBusqueda(false);
    }
  };

  const agregarAlCarrito = (producto: Producto, cantidadExplicita?: number) => {
    if (!cantidadExplicita && (producto.unidadMedida === 'KG' || producto.unidadMedida === 'LITRO')) {
      setProductoParaPeso(producto);
      setIsPesoModalOpen(true);
      setBusqueda(''); // Limpiamos para que no estorbe
      return;
    }

    const cantidadFinal = cantidadExplicita || 1;

    setCarrito(prev => {
      const existe = prev.find(item => item.producto.id === producto.id);
      if (existe) {
        return prev.map(item => item.producto.id === producto.id 
            ? { ...item, cantidad: item.cantidad + cantidadFinal } 
            : item);
      }
      return [...prev, { 
        producto, 
        cantidad: cantidadFinal, 
        subtotal: producto.precioVentaActual * cantidadFinal, 
        precioOriginal: producto.precioVentaActual, 
        precioCobrado: producto.precioVentaActual 
      }];
    });

    setUltimoItemAgregadoId(producto.id); 
    setTimeout(() => setUltimoItemAgregadoId(null), 800);
    
    // RESET TOTAL DEL BUSCADOR
    setBusqueda(''); 
    setResultadosMultiples([]); 
    setIndiceSeleccionado(-1); 
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const modificarCantidad = (productoId: number, delta: number) => {
    setCarrito(prev => prev.map(item => {
      if (item.producto.id === productoId) {
        if (item.cantidad + delta < 1) {
          toast.warning("La cantidad mínima es 1");
          return item;
        }
        return { ...item, cantidad: item.cantidad + delta };
      }
      return item;
    }));
  };

  const eliminarDelCarrito = (id: number) => {
    setCarrito(prev => prev.filter(item => item.producto.id !== id));
    toast.info("Producto eliminado");
  };

  const vaciarCarrito = () => {
    setCarrito([]); 
    setIsVaciarModalOpen(false);
    toast.info("Venta cancelada");
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const confirmarVenta = async (pagos: any[], clienteId: number | null) => {
    if (carrito.length === 0 || !cajaActual) return;
    setCargandoCobro(true);
    
    try {
      const payload = {
        sesionCajaId: cajaActual.id, 
        totalEsperado: totalVenta,
        clienteId: clienteId, // <-- Ahora pasamos el cliente al Backend
        items: carrito.map(item => ({ 
          productoId: item.producto.id, 
          cantidad: item.cantidad 
        })),
        pagos: pagos // <-- Enviamos el array completo de pagos mixtos
      };

      const response = await apiFetch<any>('/ventas', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      
      setCarrito([]); 
      setIsCobroModalOpen(false);
      toast.success(`Venta #${response.numeroVenta} procesada exitosamente`);
      
    } catch (error: any) { 
      toast.error(error.message || "Error al procesar la venta. Intente nuevamente."); 
    } finally { 
      setCargandoCobro(false); 
      setTimeout(() => searchInputRef.current?.focus(), 100); 
    }
  };

  return (
    <div className="flex h-[calc(100vh-65px)] gap-4 relative">
      <div className="flex flex-col flex-1 gap-4 overflow-hidden">
        <Card className="p-0 border-2 border-orange-400 shadow-xl overflow-visible z-30 relative">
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
                autoFocus autoComplete="off"
              />
            </div>
          </form>

          {resultadosMultiples.length > 0 && (
            <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-2xl max-h-[400px] overflow-y-auto z-50">
                <div className="p-3 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 flex justify-between">
                  <span>Resultados Encontrados</span><span className="text-slate-400">Use ↓ ↑ y Enter</span>
                </div>
              {resultadosMultiples.map((prod, index) => (
                <div key={prod.id} onClick={() => agregarAlCarrito(prod)} className={`p-4 border-b border-slate-100 cursor-pointer flex justify-between items-center transition-all ${index === indiceSeleccionado ? 'bg-orange-50 border-l-8 border-l-orange-500 scale-[1.01]' : 'hover:bg-slate-50'}`}>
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

        <Card className="flex-1 flex flex-col overflow-hidden p-0 border-slate-200 z-10">
          <div className="grid grid-cols-12 gap-2 p-3 border-b bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest relative">
            <div className="col-span-5">Detalle Producto</div>
            <div className="col-span-2 text-center">P. Unit</div>
            <div className="col-span-3 text-center">Cant.</div>
            <div className="col-span-2 text-right pr-12">Subtotal</div>
            {carrito.length > 0 && (
              <button onClick={() => setIsVaciarModalOpen(true)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-md transition-all shadow-sm">
                <Trash2 size={16} strokeWidth={2.5} />
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto bg-white">
            {carritoCalculado.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <ShoppingCart size={80} strokeWidth={1} className="opacity-20 mb-4" />
                <p className="text-xl font-black uppercase tracking-tighter">Esperando Escaneo...</p>
              </div>
            ) : (
              [...carritoCalculado].reverse().map((item) => (
                <div key={item.producto.id} className={`grid grid-cols-12 gap-2 p-2.5 items-center border-b border-slate-50 transition-all duration-300 ${ultimoItemAgregadoId === item.producto.id ? 'bg-green-50 animate-pulse scale-[1.01]' : 'hover:bg-slate-50'}`}>
                  <div className="font-black text-slate-900 text-base leading-none flex items-center gap-2 col-span-5">
                    {item.producto.nombre}
                    {item.promoNombre && <span className="flex items-center gap-1 bg-orange-100 text-orange-700 text-[9px] px-1.5 py-0.5 rounded border border-orange-200 uppercase tracking-widest"><Tag size={10} /> Promo</span>}
                  </div>
                  <div className="col-span-2 text-center flex flex-col items-center">
                    {item.promoNombre && <span className="text-[10px] line-through text-slate-400 font-mono">${item.precioOriginal.toFixed(2)}</span>}
                    <span className={`font-mono font-bold ${item.promoNombre ? 'text-orange-600' : 'text-slate-500'}`}>${item.precioCobrado.toFixed(2)}</span>
                  </div>
                    <div className="col-span-3 flex justify-center items-center gap-1">
                      {item.producto.unidadMedida === 'KG' || item.producto.unidadMedida === 'LITRO' ? (
                        <span className="w-full text-center font-black text-orange-600 text-2xl">
                          {item.cantidad.toFixed(3)} <span className="text-xs text-slate-500">{item.producto.unidadMedida}</span>
                        </span>
                      ) : (
                        <>
                          <button onClick={() => modificarCantidad(item.producto.id, -1)} className="w-10 h-10 flex items-center justify-center bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-600 rounded-lg transition-colors active:scale-90 shadow-sm"><Minus size={20} strokeWidth={3} /></button>
                          <span className="w-12 text-center font-black text-slate-900 text-2xl">{item.cantidad}</span>
                          <button onClick={() => modificarCantidad(item.producto.id, 1)} className="w-10 h-10 flex items-center justify-center bg-slate-100 text-slate-600 hover:bg-orange-100 hover:text-orange-600 rounded-lg transition-colors active:scale-90 shadow-sm"><Plus size={20} strokeWidth={3} /></button>
                        </>
                      )}
                  </div>
                  <div className="col-span-2 flex justify-end items-center gap-2">
                    <span className="font-mono font-black text-slate-900 text-lg">${item.subtotal.toFixed(2)}</span>
                    <button onClick={() => eliminarDelCarrito(item.producto.id)} className="text-slate-300 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-md"><X size={20} strokeWidth={3} /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="w-[400px] flex flex-col p-0 overflow-hidden shadow-2xl border-slate-300 z-10">
        <div className="p-8 flex-1 flex flex-col justify-end bg-white">
          <div className="space-y-4 mb-auto w-full">
            <div className="flex justify-between items-end border-b pb-2 border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Artículos</span>
              <span className="text-3xl font-black text-slate-900">
                {carritoCalculado.reduce((acc, item) => acc + (item.producto.unidadMedida === 'KG' || item.producto.unidadMedida === 'LITRO' ? 1 : item.cantidad), 0)}
              </span>
            </div>
            <div className="flex justify-between items-end border-b pb-2 border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Subtotal Bruto</span>
              <span className="text-2xl font-bold text-slate-500 font-mono">${subtotalBruto.toFixed(2)}</span>
            </div>
            {totalAhorrado > 0 && (
              <div className="flex justify-between items-end border-b pb-2 border-orange-100 text-orange-500">
                <span className="text-xs font-black uppercase tracking-widest">Descuentos</span>
                <span className="text-xl font-bold font-mono">-${totalAhorrado.toFixed(2)}</span>
              </div>
            )}
          </div>
          <div className="mt-12">
            <div className="text-xs font-black text-orange-500 uppercase tracking-widest mb-1">Total Final</div>
            <div className="text-8xl font-black text-slate-950 font-mono tracking-tighter leading-none">
              <span className="text-4xl align-top mr-1">$</span>{totalVenta.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <Button 
            onClick={() => setIsCobroModalOpen(true)}
            disabled={carrito.length === 0}
            className={`w-full h-32 text-4xl font-black tracking-tighter shadow-2xl transition-all ${carrito.length > 0 ? 'bg-orange-600 hover:bg-orange-700 animate-pulse-slow' : 'bg-slate-200 text-slate-400 shadow-none'}`}
          >
            <div className="flex flex-col items-center"><CreditCard size={40} className="mb-2" /><span>COBRAR (F12)</span></div>
          </Button>
        </div>
      </Card>

      <CobroModal 
        isOpen={isCobroModalOpen} 
        onClose={() => { setIsCobroModalOpen(false); setTimeout(() => searchInputRef.current?.focus(), 50); }} 
        totalVenta={totalVenta} 
        onConfirmar={confirmarVenta} 
        cargando={cargandoCobro} 
      />

      <ConfirmModal
        isOpen={isVaciarModalOpen}
        onClose={() => { setIsVaciarModalOpen(false); setTimeout(() => searchInputRef.current?.focus(), 50); }}
        onConfirm={vaciarCarrito}
        titulo="¿Vaciar la venta actual?"
        mensaje="Se eliminarán todos los productos escaneados."
        textoConfirmar="Sí, vaciar"
      />

       <PesoModal
          isOpen={isPesoModalOpen}
          producto={productoParaPeso}
          onClose={() => { 
            setIsPesoModalOpen(false); 
            setProductoParaPeso(null);
            setTimeout(() => searchInputRef.current?.focus(), 50); 
          }}
          onConfirm={(peso) => {
            if (productoParaPeso) agregarAlCarrito(productoParaPeso, peso);
            setIsPesoModalOpen(false);
            setProductoParaPeso(null);
          }}
        />
    </div>
  );
};

export default PuntoDeVenta;