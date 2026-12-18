---
name: diseno-sistema-restaurante
description: Estilo y diseño del sistema interno de Burger Zone (caja, comandas de cocina y administración). Usar siempre que se diseñe, programe o modifique una pantalla, un componente, un texto de interfaz o una comanda impresa de este sistema, aunque el pedido no mencione el diseño.
---

# Diseño del sistema interno — Burger Zone

Borrador 0.3. Lo marcado como [PENDIENTE] todavía no está definido: no lo inventes, preguntá.

## Contexto
- Marca visible en interfaz y ticket: **Burger Zone** (el repositorio lleva el nombre técnico `BurguerZone`).
- Lo usan empleados, muchas veces apurados y con fila.
- Caja y administración usan PC con mouse y teclado.
- Cocina no tiene pantalla: recibe comandas impresas.
- El objetivo es cargar, preparar y revisar pedidos rápido y sin errores. Ante una duda, gana lo que evite un error.

## Base común
- Colores (tomados del menú y el logo):
  - Fondo `#000000`, superficie `#161616`, líneas `#2C2C2C`.
  - Texto `#FFFFFF`, secundario `#B5B5B5`.
  - Naranja `#F8A020`: solo la acción principal, con texto negro.
  - Celeste `#58E8E8`: lo seleccionado.
  - Verde `#78D858`: productos veggie.
  - Rojo `#F83828`: anular y errores.
  - *Regla de implementación:* Declarar estos valores en `tailwind.config.js` o variables CSS y usarlos en el código únicamente mediante tokens semánticos (ej. `bg-brand-orange`, `border-surface-line`). Prohibido hardcodear colores hexadecimales en las clases de los componentes.
- El brillo de neón vive solo en el logo. Nada de resplandores en textos, bordes ni botones.
- Tipografía: Barlow para la interfaz y Barlow Condensed 700 para productos y totales. Texto de 16 px como mínimo y números de ancho fijo en precios y totales.
- Nombres de productos: exactamente los del menú. No traducirlos, embellecerlos ni abreviarlos sin una lista aprobada.
- Precios con separador de miles: $8.000.
- Espaciado en múltiplos de 4 px.
- Un estado se indica siempre con texto, además del color.

## Menú
Precios de referencia para maquetas; en el sistema mandan los que carga administración.

| Categoría | Productos (simple / doble) |
|---|---|
| Burgers | Clásica 8.000/10.000, Zone 8.500/10.500, Tropical 8.500/10.500, Napolitana 8.500/10.500, Chesse 6.500/8.500, Libra 8.000/10.000, Candy Fort 8.500/10.500, Burger XL 8.000, Especial XL 9.000 |
| Veggie (lenteja) | Clásica 8.000/10.000, Tropical 8.500/10.500, Napolitana 8.500/10.500 |
| Lomos | Clásico 14.000, Palta 15.000 |
| Choripán | Chori 9.000 |
| Pizzas | Muzzarella 9.000, Especial 10.000, Super especial 10.500 |
| Papas | Chicas 4.000, Grandes 7.000, Agregado de papas 2.000 |
| Empanadas | Carne 10.000 [PENDIENTE: ¿por docena?] |
| Zone Kids | 10.000 [PENDIENTE: qué incluye] |

- Clásica, Tropical y Napolitana existen en carne y en veggie: en pedido y comanda, las de lenteja dicen siempre "VEGGIE".
- Lomo Clásico: pedir elección de pan (francés o árabe). Chori: pedir aderezos.
- [PENDIENTE: confirmar "Chesse" (¿Cheese?) y "cebolla fresa" (¿fresca?)].

## Logo
Usarlo una vez, chico, en el encabezado y sobre negro. No va en la comanda. [PENDIENTE: archivo original en alta calidad].

## Flujo del pedido
En preparación → Listo → Entregado. También: Anulado.
Provisorio: cocina avisa y caja marca "Listo".
Tiempo para considerar un pedido demorado: [PENDIENTE].

## Caja
- Productos, pedido actual y total visibles a la vez, sin cambiar de pantalla.
- Productos en filas, con columnas Simple y Doble. No usar una grilla de tarjetas con fotos.
- Cada producto conserva su lugar. No reordenar solo por popularidad: el cajero memoriza posiciones.
- Todo lo frecuente se puede hacer con teclado, y el atajo se muestra junto a la acción.
- Quitar un ítem se puede deshacer. Anular un pedido ya enviado pide confirmación.
- Si la impresión falla, decirlo en pantalla ("No se imprimió la comanda 47") y ofrecer reimprimir.

## Comanda de cocina
- Papel de 80 mm [PENDIENTE: confirmar]. Probar en la impresora real el ancho, las tildes y la ñ.
- Orden: número y hora, modalidad (**Take Away** / llevar), productos, nota. [PENDIENTE: confirmar si se agrega salón/delivery a futuro].
- Número y modalidad en letra doble. Cantidad antes del producto ("2x").
- Modificaciones debajo del producto, con sangría y empezando por "SIN" o "EXTRA".
- Sin precios, logo ni frases de cortesía.
- El papel no se actualiza: un cambio o anulación imprime otra comanda encabezada "CAMBIO" o "ANULADO". Una copia dice "REIMPRESIÓN".

## Administración
- Tablas con búsqueda y orden, números alineados a la derecha.
- Gráficos solo si responden una pregunta concreta, como "¿a qué hora vendemos más?".
- Al cambiar un precio, mostrar el valor anterior y el nuevo antes de guardar.

## Textos
- Español rioplatense, frases cortas y verbos concretos: "Cobrar", "Anular pedido".
- El mismo nombre para la misma acción en todo el sistema.
- Un error dice qué pasó y cómo resolverlo.

## Prohibido, y qué hacer en su lugar
| No | Sí |
|---|---|
| Degradados, vidrio esmerilado, sombras decorativas | Color plano y bordes donde separen algo |
| Emojis como íconos | Texto, o un solo juego de íconos |
| Tarjetas iguales para todo | Tablas y listas para datos |
| Pantalla de inicio con saludo y métricas | Abrir directo en la tarea del puesto |
| Ventanas emergentes para confirmar todo | Deshacer, y confirmar solo lo irreversible |
| Animaciones que hagan esperar | Respuesta inmediata |
| Datos o productos inventados | Datos reales, o [PENDIENTE] |

## Antes de entregar
1. ¿Se puede completar la tarea principal sin leer instrucciones?
2. ¿Cada elemento ayuda a decidir o actuar? Si no, sacarlo.
3. ¿Se entienden los estados en blanco y negro?
4. ¿Están resueltos los casos de lista vacía, error e impresora sin papel?