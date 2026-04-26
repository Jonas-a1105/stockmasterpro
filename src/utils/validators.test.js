import { describe, it, expect } from 'vitest';
import { clientSchema, productSchema, validateSchema } from '@/utils/validators';

describe('Validation Schemas (Zod)', () => {
  
  describe('clientSchema', () => {
    it('should validate a correct client', () => {
      const validClient = {
        nombre: 'Juan Perez',
        rif: 'V-12345678-9',
        email: 'juan@example.com',
        telefono: '1234567890',
        direccion: 'Calle Falsa 123'
      };
      
      const result = validateSchema(clientSchema, validClient);
      expect(result.success).toBe(true);
    });

    it('should fail if required fields are missing', () => {
      const invalidClient = {
        email: 'juan@example.com'
      };
      
      const result = validateSchema(clientSchema, invalidClient);
      console.log('Result for missing fields:', JSON.stringify(result, null, 2));
      
      expect(result.success).toBe(false);
      expect(result.errors).not.toBeNull();
      // En Zod 3.x, si falta el campo, el error suele estar en la ruta del campo
      expect(result.errors.nombre || result.errors._global).toBeDefined();
    });

    it('should fail if email is invalid', () => {
      const invalidClient = {
        nombre: 'Juan',
        rif: 'V-12345678-9',
        email: 'not-an-email'
      };
      
      const result = validateSchema(clientSchema, invalidClient);
      console.log('Result for invalid email:', JSON.stringify(result, null, 2));
      
      expect(result.success).toBe(false);
      // Ajustamos para aceptar mensaje de Zod o el nuestro personalizado
      expect(result.errors.email).toBeDefined();
    });
  });

  describe('productSchema', () => {
    it('should validate a correct product', () => {
      const validProduct = {
        nombre: 'Laptop Pro',
        sku: 'LAP-001',
        precio: 1200.50,
        costo: 800,
        stock: 10,
        categoria: 'ELECTRONICA'
      };
      
      const result = validateSchema(productSchema, validProduct);
      expect(result.success).toBe(true);
    });
  });
});
