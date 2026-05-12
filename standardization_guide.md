# Guía de Estandarización StockMasterPro 🚀

Esta guía detalla los estándares visuales y de componentes para unificar todas las secciones del sistema StockMasterPro. El objetivo es lograr una interfaz **Premium, Fluida y Coherente**.

## 1. Fundamentos de Diseño (Tokens)

Utilizar siempre los tokens definidos en `src/theme/main.css`. No usar valores fijos (hardcoded).

| Elemento | Valor / Token | Uso |
| :--- | :--- | :--- |
| **Fuente Principal** | `Outfit` | Todo el texto del sistema. |
| **Títulos (Heading)** | `34px`, `200` weight | Títulos de nivel 1 (`h1` o `.ftui-heading`). |
| **Color Marca** | `#0ea5a4` (Teal) | Botones primarios, iconos de marca, estados activos. |
| **Color Acento** | `#fbbf24` (Gold) | KPIs importantes, alertas, estados de atención. |
| **Radio de Borde** | `32px` (Grande) | Contenedores principales (Island), Modales. |
| **Radio de Borde** | `16px` (Medio) | Tarjetas, inputs, filas de tabla. |
| **Sombras** | `var(--db-shadow-warm)` | Elevación suave para componentes flotantes. |

---

## 2. Componentes Estándar

### 2.1 Estructura de Dashboard (The "Island")
Cada sección principal debe seguir esta jerarquía:
1.  **Contenedor**: `.page` con `overflow: hidden`.
2.  **Dashboard Island**: Un contenedor principal con fondo gris muy claro (`#f4f7fa`) y bordes de `48px`.
3.  **Topbar**: Clase `.ftui-topbar` para el título y acciones rápidas.
4.  **StatsBar**: Componente `<StatsBar stats={...} />` para KPIs inmediatos.

### 2.2 Modales
Usar exclusivamente el componente compartido `src/components/shared/Modal`.
-   **Estructura**:
    ```jsx
    <Modal isOpen={isOpen} onClose={closeModal} maxWidth="max-w-2xl">
      <Modal.Header title="Título" subtitle="Descripción corta" icon={Icon} onClose={closeModal} />
      <Modal.Body> ... </Modal.Body>
      <Modal.Footer> ... </Modal.Footer>
    </Modal>
    ```

### 2.3 Tablas y Listas
-   Usar `SimpleGrid` para cuadrículas de tarjetas o listas.
-   Las filas deben tener un efecto hover sutil y bordes redondeados (`16px`).
-   Incluir siempre `LoadingOverlay` para estados de carga.

---

## 3. Comportamiento y Animaciones

-   **Entrada**: Usar la clase `.animate-entrance` o `.animateIn` para un fade-in con desplazamiento hacia arriba (0.3s - 0.4s).
-   **Interacción**: Los botones de acción deben tener un ligero `translateY(-2px)` al hacer hover.
-   **Mobile**: 
    -   Esconder barras de scroll.
    -   Usar el **Floating Action Button (FAB)** para la acción principal (ej: Añadir Cliente, Nueva Venta) solo cuando el usuario hace scroll.

---

## 4. Checklist de Estandarización por Sección

### [ ] Clientes (En progreso)
- [x] Dashboard principal refactorizado.
- [ ] Detalle de Cliente (`ClientDetail`).
- [ ] Modal de Estado de Cuenta (`ClientStatementModal`).

### [ ] Proveedores (Pendiente)
- [ ] Dashboard principal (Migrar a FTUI System).
- [ ] Detalle de Proveedor (`SupplierDetail`).
- [ ] Modales de Formulario.

### [ ] Compras (Pendiente)
- [ ] Dashboard de Compras (`PurchasesDashboard`).
- [ ] Proceso de Registro de Compra.
- [ ] Historial de Compras.

### [ ] Ventas (Parcialmente estandarizado)
- [ ] Refinar Sales History.
- [ ] Estandarizar Modales de Tickets y Devoluciones.

### [ ] Reportes y Configuración (Pendiente)
- [ ] Unificar estilos de filtros y selectores.
- [ ] Dashboard de analíticas con el sistema de "Islands".

---

## 5. Mejores Prácticas

1.  **CSS Modules**: Mantener los estilos locales en archivos `.module.css`, pero referenciar variables globales de `main.css`.
2.  **Lucide React**: Usar consistentemente este set de iconos.
3.  **Responsividad**: Probar siempre en resoluciones móviles. El padding global para móvil es `var(--app-px-mobile)`.
4.  **No usar !important**: A menos que sea estrictamente necesario para sobreescribir estilos de librerías externas.
