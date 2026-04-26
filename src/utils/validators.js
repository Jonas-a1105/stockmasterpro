
import { z } from 'zod';

/**
 * StockMaster PRO - Shared Validation Schemas (Frontend)
 * Senior Practice: Synchronized validation rules between Client and Server.
 */

// --- Auth Schemas ---
export const loginSchema = z.object({
  username: z.string().min(3, 'El usuario debe tener al menos 3 caracteres'),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres')
});

// --- Product Schemas ---
export const productSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  sku: z.string().min(3, 'El SKU debe tener al menos 3 caracteres'),
  categoria: z.string().optional().default('Sin Categoría'),
  subcategoria: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  descripcionLarga: z.string().optional().default(''),
  precio: z.coerce.number().positive('El precio debe ser mayor a 0'),
  costo: z.coerce.number().nonnegative().optional().default(0),
  stock: z.coerce.number().int().nonnegative('El stock no puede ser negativo'),
  stockMin: z.coerce.number().int().nonnegative().optional().default(0),
  puntoReorden: z.coerce.number().int().nonnegative().optional().default(0),
  unidad: z.string().optional().default('uds'),
  img: z.string().optional().default(''),
  vencimiento: z.string().optional().nullable(),
  ubicacion: z.string().optional().default(''),
  proveedor: z.string().optional().default(''),
  iva: z.string().optional().default('0%'),
  precioMinimo: z.coerce.number().nonnegative().optional().default(0),
  margenSeguridad: z.coerce.number().nonnegative().optional().default(5),
  precioMayoreo: z.coerce.number().nonnegative().optional().default(0),
  cantidadMayoreo: z.coerce.number().int().min(1, 'La cantidad de mayoreo debe ser al menos 1').optional().default(1),
  margenMayoreo: z.coerce.number().nonnegative().optional().default(10),
});

// --- Client Schemas ---
export const clientSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  rif: z.string().min(5, 'El RIF debe tener al menos 5 caracteres'),
  tipoIdentificacion: z.string().optional().default('RIF'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional().default(''),
  direccion: z.string().optional().default(''),
});

// --- Supplier Schemas ---
export const supplierSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  rif: z.string().min(5, 'El RIF es obligatorio'),
  tipoIdentificacion: z.string().optional().default('RIF'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional().default(''),
  direccion: z.string().optional().default(''),
});

// --- Sale Schemas ---
export const saleSchema = z.object({
  cliente_id: z.coerce.number().positive('Debe seleccionar un cliente'),
  metodo_pago: z.string().min(1, 'El método de pago es obligatorio'),
  items: z.array(z.object({
    producto_id: z.coerce.number().positive(),
    cantidad: z.coerce.number().int().positive('La cantidad debe ser mayor a 0'),
    precio_unitario: z.coerce.number().positive(),
  })).min(1, 'Debe agregar al menos un producto'),
  subtotal: z.coerce.number().nonnegative(),
  iva: z.coerce.number().nonnegative(),
  total: z.coerce.number().positive(),
});

// --- Purchase Schemas ---
export const purchaseSchema = z.object({
  supplierId: z.coerce.number().positive('Debe seleccionar un proveedor'),
  metodoPago: z.string().min(1, 'El método de pago es obligatorio'),
  items: z.array(z.object({
    id: z.coerce.number().positive(),
    cantidad: z.coerce.number().int().positive('La cantidad debe ser mayor a 0'),
    costo: z.coerce.number().positive(),
  })).min(1, 'Debe agregar al menos un producto'),
  total: z.coerce.number().positive(),
  referencia: z.string().optional().default(''),
  notas: z.string().optional().default(''),
});

/**
 * Utility to validate data and return errors or valid data
 */
export const validateSchema = (schema, data) => {
  try {
    const validData = schema.parse(data);
    return { success: true, data: validData, errors: null };
  } catch (err) {
    const issues = err.errors || err.issues;
    if (issues && Array.isArray(issues)) {
      const fieldErrors = {};
      issues.forEach(e => {
        const path = e.path[0] || '_global';
        if (!fieldErrors[path]) {
          fieldErrors[path] = e.message;
        }
      });
      return { success: false, data: null, errors: fieldErrors };
    }
    return { success: false, data: null, errors: { _global: err.message || 'Error de validación desconocido' } };
  }
};
