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
  
  // Persistencia del Carrito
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
  
  // Estado del Modal (separado)
  const [isCobroModalOpen, setIsCobroModalOpen] = useState(false);
  const [isVaciarModalOpen, setIsVaciarModalOpen] = useState(false);
  const [isPesoModalOpen, setIsPesoModalOpen] = useState(false);
  const [productoParaPeso, setProductoParaPeso] = useState<Producto | null>(null);
 
  const searchInputRef = useRef<HTMLInputElement>(null);
  const procesandoEscaneoRef = useRef(false);

  


  useEffect(() => {
    localStorage.setItem('carrito_pos', JSON.stringify(carrito));
  }, [carrito]);

  useEffect(() => {
    apiFetch<any[]>(`/promociones`).then(setPromocionesActivas).catch(console.error);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!isCobroModalOpen && e.target instanceof Element && e.target.nodeName !== 'BUTTON' && e.target.nodeName !== 'INPUT') {
         searchInputRef.current?.focus();
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isCobroModalOpen]);

  // MOTOR DE PROMOCIONES FRONTEND (Se mantiene igual)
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
      if (e.key === 'Escape' && isCobroModalOpen) {
        setIsCobroModalOpen(false); searchInputRef.current?.focus();
      }
      if (e.key === 'Delete' && !busqueda && carrito.length > 0 && !isCobroModalOpen) {
          eliminarDelCarrito(carrito[carrito.length - 1].producto.id);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [busqueda, carrito, isCobroModalOpen]);

  useEffect(() => {
    const queryLimpia = busqueda.replace(/[\n\r\t]+/g, '').trim();
    if (queryLimpia.length < 2) { setResultadosMultiples([]); setIndiceSeleccionado(-1); return; }
    const timeoutId = setTimeout(async () => {
      if (procesandoEscaneoRef.current) return;
      setCargandoBusqueda(true);
      try {
        setResultadosMultiples(await apiFetch<Producto[]>(`/productos/search?query=${queryLimpia}`));
        setIndiceSeleccionado(-1);
      } catch (error) { console.error(error); } finally { setCargandoBusqueda(false); }
    }, 250);
    return () => clearTimeout(timeoutId);
  }, [busqueda]);

  const handleKeyDownBuscador = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (resultadosMultiples.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setIndiceSeleccionado(p => (p < resultadosMultiples.length - 1 ? p + 1 : p)); } 
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIndiceSeleccionado(p => (p > 0 ? p - 1 : 0)); } 
      else if (e.key === 'Enter' && indiceSeleccionado >= 0) { e.preventDefault(); agregarAlCarrito(resultadosMultiples[indiceSeleccionado]); }
    }
  };

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (procesandoEscaneoRef.current) return;
    const queryExacta = (searchInputRef.current?.value || busqueda).replace(/[\n\r\t]+/g, '').trim();
    if (!queryExacta || (resultadosMultiples.length > 0 && indiceSeleccionado >= 0)) return;

    procesandoEscaneoRef.current = true;
    setCargandoBusqueda(true);
    try {
      const productos = await apiFetch<Producto[]>(`/productos/search?query=${queryExacta}`);
      if (productos.length === 1) agregarAlCarrito(productos[0]);
      else if (productos.length > 1) { setResultadosMultiples(productos); setIndiceSeleccionado(0); }
      else { setBusqueda(''); if (searchInputRef.current) searchInputRef.current.value = ''; }
    } catch (error) { console.error(error); } finally {
      procesandoEscaneoRef.current = false; setCargandoBusqueda(false);
    }
  };

  const agregarAlCarrito = (producto: Producto, cantidadExplicita?: number) => {
    // 1. INTERCEPCIÓN: Si es pesable y no nos pasaron el peso todavía, abrimos el modal
    if (!cantidadExplicita && (producto.unidadMedida === 'KG' || producto.unidadMedida === 'LITRO')) {
      setProductoParaPeso(producto);
      setIsPesoModalOpen(true);
      return; // Cortamos la ejecución aquí
    }

    // 2. Si llegó hasta acá, es por unidad (1) o ya viene del modal con cantidad explícita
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
    setTimeout(() => setUltimoItemAgregadoId(null), 1000);
    setBusqueda(''); 
    if (searchInputRef.current) searchInputRef.current.value = '';
    setResultadosMultiples([]); 
    setIndiceSeleccionado(-1); 
    searchInputRef.current?.focus();
  };

  

  const modificarCantidad = (productoId: number, delta: number) => {
  setCarrito(prev => prev.map(item => {
    if (item.producto.id === productoId) {
      if (item.cantidad + delta < 1) {
        toast.warning("La cantidad mínima es 1"); // <-- AGREGA ESTE AVISO
        return item;
      }
      return { ...item, cantidad: item.cantidad + delta };
    }
    return item;
  }));
  searchInputRef.current?.focus();
};

  const eliminarDelCarrito = (id: number) => {
    setCarrito(prev => prev.filter(item => item.producto.id !== id));
    searchInputRef.current?.focus();
    toast.info("Producto eliminado");
  };

const vaciarCarrito = () => {
    setCarrito([]); 
    setIsVaciarModalOpen(false);
    toast.info("Venta cancelada, carrito vacío");

    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  const confirmarVenta = async (metodoPago: string) => {
    if (carrito.length === 0 || !cajaActual) return;
    setCargandoCobro(true);
    try {
      const response = await apiFetch<any>('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          sesionCajaId: cajaActual.id, totalEsperado: totalVenta,
          items: carrito.map(item => ({ productoId: item.producto.id, cantidad: item.cantidad })),
          pagos: [{ tipoPago: metodoPago, monto: totalVenta }]
        })
      });
      setCarrito([]); 
      setIsCobroModalOpen(false);
      toast.success(`Venta #${response.id} procesada exitosamente`); // <-- TOAST PREMIUM
    } catch (error) { 
      toast.error("Error al procesar la venta. Intente nuevamente."); // <-- TOAST ERROR
    } 
    finally { setCargandoCobro(false); setTimeout(() => searchInputRef.current?.focus(), 100); }
  };

  return (
    <div className="flex h-[calc(100vh-65px)] gap-4 relative">
      
      {/* PANEL IZQUIERDO */}
      <div className="flex flex-col flex-1 gap-4 overflow-hidden">
        
        <Card className="p-0 border-2 border-orange-400 shadow-xl overflow-visible z-30 relative">
          <form onSubmit={handleEnter} className="flex">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <Search size={32} className={cargandoBusqueda ? "text-orange-500 animate-spin" : "text-slate-400"} />
              </div>
              <input
                ref={searchInputRef} type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} onKeyDown={handleKeyDownBuscador}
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

        {/* TABLA DEL CARRITO */}
        <Card className="flex-1 flex flex-col overflow-hidden p-0 border-slate-200 z-10">
          <div className="grid grid-cols-12 gap-2 p-3 border-b bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest relative">
            <div className="col-span-5">Detalle Producto</div>
            <div className="col-span-2 text-center">P. Unit</div>
            <div className="col-span-3 text-center">Cant.</div>
            <div className="col-span-2 text-right pr-12">Subtotal</div>
            
            {/* BOTÓN VACIAR CARRITO (Aesthetic & Prominente) */}
            {carrito.length > 0 && (
              <button 
                onClick={() => setIsVaciarModalOpen(true)}
                title="Vaciar Carrito"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-md transition-all shadow-sm"
              >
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
                <div key={item.producto.id} className={`grid grid-cols-12 gap-2 p-2.5 items-center border-b border-slate-50 transition-all duration-300 ${ultimoItemAgregadoId === item.producto.id ? 'bg-green-50 animate-pulse' : 'hover:bg-slate-50'}`}>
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
                        // Vista para productos pesables (sin botones +/-)
                        <span className="w-full text-center font-black text-orange-600 text-2xl">
                          {item.cantidad.toFixed(3)} <span className="text-xs text-slate-500">{item.producto.unidadMedida}</span>
                        </span>
                      ) : (
                        // Vista original para unidades (con botones +/-)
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

      {/* PANEL DERECHO */}
      <Card className="w-[400px] flex flex-col p-0 overflow-hidden shadow-2xl border-slate-300 z-10">
        <div className="p-8 flex-1 flex flex-col justify-end bg-white">
          <div className="space-y-4 mb-auto w-full">
            <div className="flex justify-between items-end border-b pb-2 border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">Artículos</span>
              <span className="text-3xl font-black text-slate-900">
                {carritoCalculado.reduce((acc, item) => {
                  const esGranel = item.producto.unidadMedida === 'KG' || item.producto.unidadMedida === 'LITRO';
                  // Si es a granel, suma 1 (un bulto/bolsa). Si es por unidad, suma la cantidad (ej: 3 cocas).
                  return acc + (esGranel ? 1 : item.cantidad);
                }, 0)}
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

      {/* COMPONENTE MODAL DE COBRO */}
      <CobroModal 
        isOpen={isCobroModalOpen} 
        onClose={() => setIsCobroModalOpen(false)} 
        totalVenta={totalVenta} 
        onConfirmar={confirmarVenta} 
        cargando={cargandoCobro} 
      />

      <ConfirmModal
        isOpen={isVaciarModalOpen}
        onClose={() => { setIsVaciarModalOpen(false); searchInputRef.current?.focus(); }}
        onConfirm={vaciarCarrito}
        titulo="¿Vaciar la venta actual?"
        mensaje="Se eliminarán todos los productos escaneados. Esta acción no se puede deshacer."
        textoConfirmar="Sí, vaciar carrito"
      />

       <PesoModal
          isOpen={isPesoModalOpen}
          producto={productoParaPeso}
          onClose={() => { 
            setIsPesoModalOpen(false); 
            searchInputRef.current?.focus(); 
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