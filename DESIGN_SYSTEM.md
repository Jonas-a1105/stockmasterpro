# StockMaster Pro - Modern Design System

Este documento define los estándares visuales y técnicos para la interfaz "Premium Matte" de StockMaster Pro, basada en el estilo del MainDashboard.

## 1. Design Tokens (Variables Globales)

Los componentes deben priorizar el uso de estas variables (definidas en `main.css` o estilos base):

| Categoría | Variable | Valor / Descripción |
| :--- | :--- | :--- |
| **Fondos** | `--db-card-bg` | `rgba(255, 255, 255, 0.4)` (Efecto Cristal) |
| **Blur** | `--db-card-blur` | `20px` |
| **Radio** | `--db-card-radius` | `24px` |
| **Sombra** | `--db-card-shadow` | `0 8px 32px rgba(0, 0, 0, 0.08)` |
| **Borde** | `--db-card-border` | `1px solid rgba(255, 255, 255, 0.3)` |
| **Éxito/Acción**| `--db-color-success`| `#10b981` (Esmeralda) |
| **Peligro** | `--db-color-danger` | `#ef4444` |
| **Texto P** | `--db-text-primary` | `#111827` (Matte Dark) |
| **Texto S** | `--db-text-secondary`| `#4b5563` |
| **Muted** | `--db-text-muted` | `#9ca3af` |

## 2. Reglas de Construcción

### 2.1 CSS Modules (Obligatorio)
- **NUNCA** usar estilos inline extensos ni Tailwind global para componentes principales.
- Estructura: `NombreComponente.jsx` + `NombreComponente.module.css`.
- Clase raíz siempre llamada `.container` o `.root`.

### 2.2 Glassmorphism (Efecto Cristal)
Cada tarjeta o modal debe implementar:
```css
.card {
    background: var(--db-card-bg);
    backdrop-filter: blur(var(--db-card-blur));
    -webkit-backdrop-filter: blur(var(--db-card-blur));
    border-radius: var(--db-card-radius);
    border: 1px solid var(--db-card-border);
    box-shadow: var(--db-card-shadow);
}
```

### 2.3 Botones Premium
Los botones de acción principal (`btnAdd`) deben tener:
- Elevación con "glow" del color de acento.
- Texto en negrita (`700`).
- Radio de botón consistente (`var(--db-btn-radius)`).
- Transición suave en `hover`.

### 2.4 Tipografía Matte
- Títulos: `font-weight: 700` o `800`, tracking ligero.
- Etiquetas (Labels): `font-size: 11px`, `text-transform: uppercase`, `letter-spacing: 0.05em`.
- Datos numéricos: Usar colores destacados (Verde para dinero, Rojo para deudas).

## 3. Estructura de Archivos
```text
src/features/[feature]/components/
  └── [ComponentName]/
      ├── [ComponentName].jsx
      └── [ComponentName].module.css
```
