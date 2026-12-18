# Frontend Standards — BurguerZone

Estas reglas son obligatorias para cualquier modificación, refactorización o nueva vista en el repositorio `BurguerZone-frontend`.

## 1. Stack Tecnológico Fijo
- **Framework:** React 18/19 con Vite.
- **Lenguaje:** TypeScript en modo estricto (`strict: true`). Evitar el uso de `any`; tipar todos los DTOs, props y respuestas de API.
- **Estilos:** Tailwind CSS.

## 2. Sistema de Diseño y Reglas de UI
- **Cero colores hardcodeados:** Prohibido usar valores hexadecimales o RGB directos en clases (`bg-[#...]`, `text-[#...]`) o estilos en línea. Utilizar únicamente los tokens semánticos definidos en `tailwind.config.js` / variables CSS del sistema de diseño.
- **Sin emojis en la interfaz:** No usar emojis en botones, títulos, alertas, estados ni copy de la aplicación. Utilizar iconos vectoriales consistentes (ej. `lucide-react`).
- **Ergonomía operativa según pantalla:**
  - **POS / Mostrador:** Botones amplios y claros aptos para uso rápido con mouse o pantalla táctil. Minimizar la cantidad de clics para agregar productos, modificadores y cobrar.
  - **KDS / Cocina:** Alto contraste, tipografía legible a distancia y colores semánticos claros para los estados de comanda (`PENDIENTE`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`).
  - **Administración:** Tablas limpias de alta densidad para gestionar insumos, recetas, carta y arqueo de caja.

## 3. Estructura de Código y Consumo de API
- Mantener las llamadas HTTP centralizadas en la capa de servicios (`src/services/` o `src/api/`) usando las variables de entorno (`import.meta.env.VITE_API_URL`). Nunca hardcodear URLs de backend.
- Separar componentes reutilizables de UI (`src/components/`) de las vistas de dominio (`src/pages/` o `src/features/`).
- Manejar explícitamente los estados de carga (`loading`), error (`error`) y estado vacío (`empty`) en cada consulta al backend.

## 4. Limpieza de Herencia (TinMarket)
- No dejar referencias visibles a "TinMarket" en títulos HTML, `package.json`, textos de la interfaz, placeholders ni logos.
- Antes de crear componentes nuevos, revisar si existe un componente equivalente heredado de TinMarket que pueda reutilizarse y adaptarse.

## 5. Reglas de Trabajo con Git y Flujo del Agente
- **Aprobación obligatoria para Git:** Antes de ejecutar cualquier comando de escritura en Git (`git add`, `git commit`, `git push`, `git checkout -b`, `git merge`, `git reset`), detenerse y pedir confirmación explícita al usuario.
- **Validación:** Después de realizar cambios significativos en TypeScript o componentes, verificar que el proyecto compile sin errores (`npm run build`).