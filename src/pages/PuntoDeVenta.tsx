import { useState, useRef, useMemo, useEffect } from "react";
import { apiFetch } from "../services/api";
import { useCaja } from "../context/CajaContext";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import {
  ShoppingCart,
  Search,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  PackageOpen,
} from "lucide-react";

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
interface VentaResponse {
  id: number;
}

const PuntoDeVenta = () => {
  const { cajaActual } = useCaja();
  const [busqueda, setBusqueda] = useState("");
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [resultadosMultiples, setResultadosMultiples] = useState<Producto[]>(
    [],
  );
  const [indiceSeleccionado, setIndiceSeleccionado] = useState<number>(-1);
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [cargandoCobro, setCargandoCobro] = useState(false);
  const procesandoEscaneoRef = useRef(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const NEGOCIO_ID = 1;

  const totalVenta = useMemo(() => {
    return carrito.reduce((acc, item) => acc + item.subtotal, 0);
  }, [carrito]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // 1. Atajo para Cobrar
      if (e.key === "F12") {
        e.preventDefault();
        document.getElementById("btn-cobrar")?.click();
      }

      // 2. Escudo Anti-Descargas (Ctrl+J)
      if (e.ctrlKey && e.key.toLowerCase() === "j") {
        // FIX: Solo prevenimos que se abra la ventana de Chrome.
        // Ya NO forzamos el submit. Si forzamos el submit, la Coca Cola se carga 2 veces.
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // --- BÚSQUEDA EN VIVO (AUTOCOMPLETE) ---
  useEffect(() => {
    const queryLimpia = busqueda.replace(/[\n\r\t]+/g, "").trim();
    // Si la búsqueda está vacía o es muy corta, limpiamos las opciones
    if (queryLimpia.trim().length < 2) {
      setResultadosMultiples([]);
      setIndiceSeleccionado(-1);
      return;
    }

    // DEBOUNCE: Esperamos 300ms después de que el usuario deje de tipear para ir al Backend.
    // Esto evita saturar el servidor con peticiones inútiles ("c", "co", "coc").
    const timeoutId = setTimeout(async () => {
      if (procesandoEscaneoRef.current) return;
      setCargandoBusqueda(true);
      try {
        const productos = await apiFetch<Producto[]>(
          `/productos/search?query=${queryLimpia}&negocioId=${NEGOCIO_ID}`,
        );
        // Solo mostramos el menú si trajo resultados. (Si es 1, lo mostramos igual para que el usuario cliquee)
        setResultadosMultiples(productos);
        setIndiceSeleccionado(-1);
      } catch (error) {
        console.error("Error en búsqueda en vivo", error);
      } finally {
        setCargandoBusqueda(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId); // Limpia el timeout si el usuario sigue tecleando
  }, [busqueda]);

  // --- MANEJO DEL ESCÁNER (TECLA ENTER) ---
  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (procesandoEscaneoRef.current) return;

    const valorReal = searchInputRef.current?.value || busqueda;
    const queryExacta = valorReal.replace(/[\n\r\t]+/g, "").trim();
    if (!queryExacta) return;
    if (resultadosMultiples.length > 0 && indiceSeleccionado >= 0) return;

    procesandoEscaneoRef.current = true;
    setCargandoBusqueda(true);

    try {
      // El escáner es tan rápido que el Debounce puede no haber terminado. Hacemos fetch directo.
      const productos = await apiFetch<Producto[]>(
        `/productos/search?query=${queryExacta}&negocioId=${NEGOCIO_ID}`,
      );

      if (productos.length === 1) {
        // Magia: El escáner encontró un código de barras exacto. Directo al carrito.
        agregarAlCarrito(productos[0]);
      } else if (productos.length > 1) {
        // Encontró varios y el usuario apretó Enter. Dejamos que elija de la lista abierta.
        setResultadosMultiples(productos);
        setIndiceSeleccionado(0);
      } else {
        alert("Producto no encontrado en la base de datos.");
        setBusqueda("");
        // Limpiamos el input visualmente si falla
        if (searchInputRef.current) searchInputRef.current.value = "";
      }
    } catch (error: unknown) {
      console.error(error);
      alert("Error al procesar el código de barras.");
    } finally {
      // Abrimos el candado al terminar
      procesandoEscaneoRef.current = false;
      setCargandoBusqueda(false);
    }
  };

  // navegación con teclado
  const handleKeyDownBuscador = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (resultadosMultiples.length > 0) {
      if (e.ctrlKey && e.key.toLowerCase() === "j") {
        e.preventDefault();
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setIndiceSeleccionado((prev) =>
          prev < resultadosMultiples.length - 1 ? prev + 1 : prev,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIndiceSeleccionado((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === "Enter" && indiceSeleccionado >= 0) {
        e.preventDefault();
        agregarAlCarrito(resultadosMultiples[indiceSeleccionado]);
      }
    }
  };

  // --- LÓGICA DEL CARRITO ---
  const agregarAlCarrito = (producto: Producto) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.producto.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.producto.id === producto.id
            ? {
                ...item,
                cantidad: item.cantidad + 1,
                subtotal: (item.cantidad + 1) * producto.precioVentaActual,
              }
            : item,
        );
      }
      return [
        ...prev,
        { producto, cantidad: 1, subtotal: producto.precioVentaActual },
      ];
    });

    // Limpieza post-inserción
    setBusqueda("");
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
    setResultadosMultiples([]);
    setIndiceSeleccionado(-1);
    searchInputRef.current?.focus();
  };

  const modificarCantidad = (productoId: number, delta: number) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (item.producto.id === productoId) {
          const nuevaCantidad = Math.max(1, item.cantidad + delta);
          return {
            ...item,
            cantidad: nuevaCantidad,
            subtotal: nuevaCantidad * item.producto.precioVentaActual,
          };
        }
        return item;
      }),
    );
  };

  const eliminarDelCarrito = (productoId: number) => {
    setCarrito((prev) =>
      prev.filter((item) => item.producto.id !== productoId),
    );
    searchInputRef.current?.focus();
  };

  // --- PROCESAR VENTA ---
  const handleCobrar = async () => {
    if (carrito.length === 0 || !cajaActual) return;
    setCargandoCobro(true);

    const payload = {
      negocioId: NEGOCIO_ID,
      sesionCajaId: cajaActual.id,
      totalEsperado: totalVenta,
      items: carrito.map((item) => ({
        productoId: item.producto.id,
        cantidad: item.cantidad,
      })),
      pagos: [{ tipoPago: "EFECTIVO", monto: totalVenta }],
    };

    try {
      const response = await apiFetch<VentaResponse>("/ventas", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      alert(`¡Venta #${response.id} procesada con éxito!`);
      setCarrito([]);
      setBusqueda("");
      setResultadosMultiples([]);
    } catch (error: unknown) {
      const mensajeError =
        error instanceof Error ? error.message : "Error desconocido";
      alert(`Error al procesar la venta: ${mensajeError}`);
    } finally {
      setCargandoCobro(false);
      searchInputRef.current?.focus();
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] gap-4">
      <div className="flex flex-col flex-1 gap-4">
        {/* BUSCADOR */}
        <Card className="p-4 bg-gray-900 border-gray-800 relative overflow-visible">
          <form
            id="form-buscador"
            onSubmit={handleEnter}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search
                  size={20}
                  className={
                    cargandoBusqueda
                      ? "text-orange-500 animate-spin"
                      : "text-gray-500"
                  }
                />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                onKeyDown={handleKeyDownBuscador}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Escanee el código o busque el producto (Ej: Coca)..."
                className="w-full bg-gray-950 border border-gray-700 text-white p-4 pl-12 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono text-xl shadow-inner"
                autoFocus
                autoComplete="off"
              />
            </div>
          </form>

          {/* MENÚ FLOTANTE AUTOCOMPLETE */}
          {resultadosMultiples.length > 0 && (
            <div className="absolute top-[80px] left-4 right-4 bg-gray-800 border border-gray-600 rounded-md shadow-2xl z-50 max-h-[400px] overflow-y-auto">
              <div className="p-3 bg-gray-700 text-xs font-bold text-gray-300 uppercase tracking-wider border-b border-gray-600 flex justify-between">
                <span>Resultados Encontrados</span>
                <span className="text-gray-400">Use ↑ ↓ y Enter </span>
              </div>
              {resultadosMultiples.map((prod, index) => (
                <div
                  key={prod.id}
                  onClick={() => agregarAlCarrito(prod)}
                  className={`p-4 border-b border-gray-700 cursor-pointer flex justify-between items-center transition-colors ${
                    index === indiceSeleccionado
                      ? "bg-gray-600 border-l-4 border-l-orange-500"
                      : "hover:bg-gray-700"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <PackageOpen
                      size={24}
                      className={
                        index === indiceSeleccionado
                          ? "text-orange-400"
                          : "text-gray-400"
                      }
                    />
                    <div>
                      <div className="font-bold text-white text-lg">
                        {prod.nombre}
                      </div>
                      <div className="text-sm text-gray-400 font-mono mt-1">
                        Stock:{" "}
                        <span
                          className={
                            prod.stockActual <= 10
                              ? "text-red-400"
                              : "text-green-400"
                          }
                        >
                          {prod.stockActual}
                        </span>{" "}
                        | SKU: {prod.sku || "N/A"}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-orange-400 font-bold text-2xl">
                    ${prod.precioVentaActual.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* LISTA DEL CARRITO (Se mantiene exactamente igual al código anterior) */}
        <Card className="flex-1 bg-gray-900 border-gray-800 flex flex-col overflow-hidden p-0">
          <div className="grid grid-cols-12 gap-4 p-4 border-b border-gray-800 bg-gray-950 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <div className="col-span-5">Producto</div>
            <div className="col-span-2 text-center">P. Unitario</div>
            <div className="col-span-3 text-center">Cantidad</div>
            <div className="col-span-2 text-right">Subtotal</div>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {carrito.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-4">
                <ShoppingCart size={64} className="opacity-20" />
                <p className="text-lg font-medium">
                  Escanee un producto para comenzar
                </p>
              </div>
            ) : (
              carrito.map((item) => (
                <div
                  key={item.producto.id}
                  className="grid grid-cols-12 gap-4 p-3 items-center hover:bg-gray-800/50 rounded-md transition-colors border-b border-gray-800/50 last:border-0"
                >
                  <div className="col-span-5 flex flex-col">
                    <span className="font-bold text-gray-100 text-lg">
                      {item.producto.nombre}
                    </span>
                  </div>

                  <div className="col-span-2 text-center font-mono text-gray-300">
                    ${item.producto.precioVentaActual.toFixed(2)}
                  </div>

                  <div className="col-span-3 flex justify-center items-center gap-3">
                    <button
                      title="disminuir-cantidad"
                      onClick={() => modificarCantidad(item.producto.id, -1)}
                      className="p-2 bg-gray-800 text-gray-400 hover:text-white rounded border border-gray-700 transition-colors active:scale-90"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-bold text-white text-lg">
                      {item.cantidad}
                    </span>
                    <button
                      title="aumentar-cantidad"
                      onClick={() => modificarCantidad(item.producto.id, 1)}
                      className="p-2 bg-gray-800 text-gray-400 hover:text-white rounded border border-gray-700 transition-colors active:scale-90"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="col-span-2 flex justify-end items-center gap-4">
                    <span className="font-bold text-orange-400 text-xl font-mono">
                      ${item.subtotal.toFixed(2)}
                    </span>
                    <button
                      title="eliminar-del-carrito"
                      onClick={() => eliminarDelCarrito(item.producto.id)}
                      className="text-gray-500 hover:text-red-500 transition-colors p-2 rounded hover:bg-red-950/30"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* PANEL DERECHO (Se mantiene exactamente igual al código anterior) */}
      <Card className="w-96 bg-gray-900 border-gray-800 flex flex-col p-0 overflow-hidden">
        <div className="p-6 border-b border-gray-800 bg-gray-950 flex justify-between items-center">
          <h2 className="font-bold text-gray-100 uppercase tracking-widest text-sm">
            Resumen
          </h2>
          <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded border border-gray-700">
            Turno: #{cajaActual?.id || "---"}
          </span>
        </div>

        <div className="p-8 flex-1 flex flex-col justify-between">
          <div className="space-y-4 text-lg">
            <div className="flex justify-between text-gray-400">
              <span>Artículos Totales</span>
              <span className="font-bold text-gray-200">
                {carrito.reduce((acc, item) => acc + item.cantidad, 0)} u.
              </span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Descuentos</span>
              <span className="font-bold text-gray-200">$0.00</span>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-800">
            <div className="text-sm text-gray-500 uppercase tracking-widest mb-2">
              Total a Cobrar
            </div>
            <div className="text-6xl font-extrabold text-white font-mono tracking-tighter">
              ${totalVenta.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-950">
          <Button
            id="btn-cobrar"
            onClick={handleCobrar}
            disabled={carrito.length === 0 || cargandoCobro}
            className="w-full h-20 text-2xl tracking-wide flex items-center justify-center gap-3 shadow-lg"
          >
            {cargandoCobro ? (
              "PROCESANDO..."
            ) : (
              <>
                <CreditCard size={28} />
                COBRAR (F12)
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default PuntoDeVenta;
