import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().min(3, 'El usuario debe tener al menos 3 caracteres'),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres'),
});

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
  cantidadMayoreo: z.coerce
    .number()
    .int()
    .min(1, 'La cantidad de mayoreo debe ser al menos 1')
    .optional()
    .default(1),
  margenMayoreo: z.coerce.number().nonnegative().optional().default(10),
  batches: z.array(z.object({
    id: z.coerce.number().optional(),
    batchNumber: z.string().min(1, 'Número de lote obligatorio'),
    expirationDate: z.string().optional().nullable(),
    stock: z.coerce.number().int().nonnegative(),
  })).optional().default([]),
});

export const clientSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  rif: z.string().min(5, 'El RIF debe tener al menos 5 caracteres'),
  tipoIdentificacion: z.string().optional().default('RIF'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional().default(''),
  direccion: z.string().optional().default(''),
  limiteCredito: z.coerce.number().nonnegative().optional().default(0),
  diasCredito: z.coerce.number().int().nonnegative().optional().default(0),
});

export const supplierSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  rif: z.string().min(5, 'El RIF es obligatorio'),
  tipoIdentificacion: z.string().optional().default('RIF'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefono: z.string().optional().default(''),
  direccion: z.string().optional().default(''),
  diasCredito: z.coerce.number().int().nonnegative().optional().default(0),
});

export const saleSchema = z.object({
  cliente_id: z.coerce.number().positive('Debe seleccionar un cliente'),
  metodo_pago: z.string().min(1, 'El método de pago es obligatorio'),
  items: z
    .array(
      z.object({
        producto_id: z.coerce.number().positive(),
        cantidad: z.coerce.number().int().positive('La cantidad debe ser mayor a 0'),
        precio_unitario: z.coerce.number().positive(),
      })
    )
    .min(1, 'Debe agregar al menos un producto'),
  subtotal: z.coerce.number().nonnegative(),
  iva: z.coerce.number().nonnegative(),
  total: z.coerce.number().positive(),
});

export const purchaseSchema = z.object({
  supplierId: z.coerce.number().positive('Debe seleccionar un proveedor'),
  metodoPago: z.string().min(1, 'El método de pago es obligatorio'),
  items: z
    .array(
      z.object({
        id: z.coerce.number().positive(),
        cantidad: z.coerce.number().int().positive('La cantidad debe ser mayor a 0'),
        costo: z.coerce.number().positive(),
      })
    )
    .min(1, 'Debe agregar al menos un producto'),
  total: z.coerce.number().positive(),
  referencia: z.string().optional().default(''),
  notas: z.string().optional().default(''),
});

interface ValidationResult<T> {
  success: boolean;
  data: T | null;
  errors: Record<string, string> | null;
}

export const validateSchema = <T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> => {
  try {
    const validData = schema.parse(data);
    return { success: true, data: validData, errors: null };
  } catch (err) {
    if (err instanceof z.ZodError) {
      const fieldErrors: Record<string, string> = {};
      (err as any).errors.forEach((e: any) => {
        const path = e.path[0] as string;
        if (!fieldErrors[path]) {
          fieldErrors[path] = e.message;
        }
      });
      return { success: false, data: null, errors: fieldErrors };
    }
    return {
      success: false,
      data: null,
      errors: { _global: 'Error de validación desconocido' },
    };
  }
};
