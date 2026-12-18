# 01 — Diferencial de Dominio: TinMarket -> BurguerZone

Este documento define qué módulos de la base heredada (`TinMarket`) se conservan intactos, qué conceptos de minimarket se eliminan y qué entidades nuevas se introducen para operar **BurguerZone**.

---

## 1. Modelo Operativo Confirmado
- **Modalidad:** Exclusivamente **Take Away** (sin gestión de mesas, mozos ni cuentas abiertas).
- **Cobro:** **100% prepago** al momento de confirmar el pedido en mostrador.
- **Cocina:** **Impresora térmica** (ej. 58mm/80mm) para emisión de comanda/ticket de preparación (no se requiere pantalla KDS en esta versión).
- **Control de Stock:** **Escandallo / Insumos por receta desde el día 1**. Al confirmar la venta de un producto o combo, se descuentan automáticamente los insumos correspondientes en la base de datos.
- **Menú y Personalización:** Productos individuales, combos y modificadores (agregados con costo extra y exclusiones sin costo).

---

## 2. Mapa de Transformación de Módulos

| Módulo en TinMarket | Destino en BurguerZone | Acción Requerida |
| :--- | :--- | :--- |
| **Auth / JWT / Roles / Multi-tenant** | Se conserva igual | Reutilizar tal cual. Solo renombrar referencias de paquete/configuración a `burguerzone`. |
| **Caja (Apertura / Cierre / Arqueo)** | Se conserva igual | Conservar toda la lógica de movimientos, medios de pago y cierre de turno. |
| **Productos (SKU / Código de Barras)** | **Carta / Menú (`MenuItem`)** | Eliminar obligatoriedad de código de barras. Separar el concepto de *Producto Vendible* del *Insumo de Cocina*. |
| **Stock (Descuento unitario directo)** | **Insumos (`Ingredient`) + Recetas (`RecipeItem`)** | Reemplazar el descuento directo sobre el producto por el descuento de insumos según su receta (y modificadores elegidos). |
| **Venta de mostrador (`Sale`)** | **Pedido / Comanda (`Order`)** | Mantener la transacción financiera prepaga, agregando número corto de turno/retiro, nombre del cliente (opcional), notas de cocina y disparo de impresión térmica. |
| **Ajuste masivo por inflación** | Secundario / Opcional | Mantener solo si se desea actualización porcentual rápida de precios de carta. |
| **N/A (No existía en TinMarket)** | **Modificadores y Combos** | Nuevas entidades para soportar extras con costo (`+ Extra Cheddar`), exclusiones (`Sin cebolla`) y agrupaciones de combo. |
| **N/A (No existía en TinMarket)** | **Tickets / Impresión Térmica** | Generación de payload/formato de ticket de cocina (80mm/58mm) y comprobante de cliente. |

---

## 3. Nuevas Entidades y Modelo de Datos Propuesto

### A. Insumos (`Ingredient`)
Representa la materia prima real que entra y sale del inventario.
- `id`: Long
- `name`: String (ej. `"Pan de papa"`, `"Medallón 120g"`, `"Feta Cheddar"`, `"Papas bastón"`, `"Gaseosa 500ml"`)
- `unitOfMeasure`: Enum (`UNIT`, `GRAM`, `MILLILITER`)
- `currentStock`: BigDecimal (permite decimales para gramos/ml)
- `minStockAlert`: BigDecimal (umbral para alerta de reposición)
- `unitCost`: BigDecimal (para cálculo futuro de costo de receta / margen)
- `active`: Boolean

### B. Productos de Carta (`MenuItem`)
Lo que el cliente ve y compra (puede ser individual o un combo).
- `id`: Long
- `categoryId`: FK -> `Category`
- `name`: String (ej. `"Doble Cheddar"`, `"Combo Doble Cheddar"`)
- `description`: String
- `price`: BigDecimal
- `isCombo`: Boolean
- `active`: Boolean

### C. Receta / Escandallo (`RecipeItem`)
Relaciona cada `MenuItem` con los `Ingredient` que consume al venderse.
- `id`: Long
- `menuItemId`: FK -> `MenuItem`
- `ingredientId`: FK -> `Ingredient`
- `quantityRequired`: BigDecimal (ej. `2.0` medallones, `1.0` pan, `4.0` fetas cheddar)

### D. Modificadores (`Modifier`)
Extras con cargo o exclusiones sin cargo aplicables a un producto.
- `id`: Long
- `name`: String (ej. `"Extra Cheddar"`, `"Sin cebolla"`, `"Extra Bacon"`)
- `type`: Enum (`ADDITION`, `REMOVAL`)
- `extraPrice`: BigDecimal (`0.00` para exclusiones o agregados sin cargo)
- `ingredientId`: FK nullable -> `Ingredient` (si el modificador suma o resta stock)
- `ingredientQuantity`: BigDecimal (cuánto suma o descuenta del insumo si se aplica)
- `active`: Boolean

### E. Pedido / Comanda (`Order` y `OrderItem`)
Evolución de `Sale` para cubrir el flujo prepago de Take Away.
- `orderNumber`: Integer (correlativo diario reiniciable, ej. `#014`, para llamar al cliente)
- `customerName`: String (opcional, para anotar en el ticket)
- `kitchenNotes`: String (observaciones generales del pedido)
- `totalAmount`: BigDecimal
- `paymentMethod`: Enum (heredado de TinMarket: Efectivo, Mercado Pago/Transferencia, Débito, Crédito)
- `printed`: Boolean (indica si ya se envió/imprimió en cocina)
- `createdAt`: LocalDateTime
- **Detalle (`OrderItem`):** referencia a `MenuItem`, cantidad, precio unitario congelado, y lista de `OrderItemModifier` seleccionados (para que quede reflejado en el ticket de cocina).

---

## 4. Regla Crítica de Negocio (Transacción Atómica)
Al confirmar un `Order` desde el POS, el backend debe ejecutar dentro de un mismo `@Transactional`:
1. Registrar el cobro en la caja activa (`CashRegister`).
2. Persistir el `Order`, sus `OrderItem` y los `OrderItemModifier`.
3. Por cada `OrderItem`, calcular y descontar los `Ingredient` de su `RecipeItem` multiplicados por la cantidad vendida.
4. Ajustar el descuento de `Ingredient` según los modificadores:
   - Si es `ADDITION` y tiene `ingredientId`: descontar `ingredientQuantity` adicional.
   - Si es `REMOVAL` y tiene `ingredientId`: omitir el descuento de ese insumo base.
5. Retornar el DTO completo listo para disparar la impresión térmica de la comanda de cocina y el ticket de cliente.

---

## 5. Alcance de Impresión Térmica
- **Ticket de Cocina (Prioritario):** Encabezado con número de turno grande (`#014`), hora, nombre del cliente (si se cargó), lista de productos en fuente grande y **modificadores destacados** (`+ EXTRA CHEDDAR`, `SIN CEBOLLA`). **No incluye precios.**
- **Ticket de Cliente:** Resumen de productos, precios, total pagado, medio de pago y número de orden para retirar.
- **Reimpresión:** Endpoint y botón en el historial de pedidos del día para reimprimir una comanda en caso de atasco de papel.