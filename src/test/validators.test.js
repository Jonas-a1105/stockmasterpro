import { describe, it, expect } from 'vitest';
import { productSchema, saleSchema, validateSchema } from '../utils/validators';

describe('Validators Logic', () => {
  describe('Product Schema', () => {
    it('should validate a valid product', () => {
      const data = {
        nombre: 'Teclado Mecánico',
        sku: 'KB-100',
        precio: 50.5,
        stock: 10
      };
      const result = validateSchema(productSchema, data);
      expect(result.success).toBe(true);
      expect(result.data.nombre).toBe('Teclado Mecánico');
    });

    it('should fail if precio is negative', () => {
      const data = {
        nombre: 'Teclado Mecánico',
        sku: 'KB-100',
        precio: -10,
        stock: 10
      };
      const result = validateSchema(productSchema, data);
      expect(result.success).toBe(false);
      expect(result.errors.precio).toBeDefined();
    });

    it('should fail if nombre is empty', () => {
      const data = {
        nombre: '',
        sku: 'KB-100',
        precio: 50,
        stock: 10
      };
      const result = validateSchema(productSchema, data);
      expect(result.success).toBe(false);
      expect(result.errors.nombre).toBeDefined();
    });
  });

  describe('Sale Schema', () => {
    it('should validate a correct sale with items', () => {
      const data = {
        cliente_id: 1,
        metodo_pago: 'EFECTIVO',
        items: [
          { producto_id: 10, cantidad: 2, precio_unitario: 25.0 }
        ],
        subtotal: 50.0,
        iva: 0,
        total: 50.0
      };
      const result = validateSchema(saleSchema, data);
      expect(result.success).toBe(true);
    });

    it('should fail if items are empty', () => {
      const data = {
        cliente_id: 1,
        metodo_pago: 'EFECTIVO',
        items: [],
        subtotal: 0,
        iva: 0,
        total: 0
      };
      const result = validateSchema(saleSchema, data);
      expect(result.success).toBe(false);
      expect(result.errors.items).toBeDefined();
    });
  });
});
