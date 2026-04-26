import { describe, it, expect } from 'vitest';
import { formatPrice, formatPriceVES, formatDateLong } from '../utils/formatters';

describe('Formatters Utility', () => {
  describe('formatPrice', () => {
    it('should format numbers to USD currency', () => {
      expect(formatPrice(10)).toBe('$10.00');
      expect(formatPrice(1250.5)).toBe('$1250.50');
    });

    it('should handle string inputs correctly', () => {
      expect(formatPrice('10')).toBe('$10.00');
      expect(formatPrice('$10')).toBe('$10'); // Already formatted
    });

    it('should return $0.00 for invalid inputs', () => {
      expect(formatPrice(null)).toBe('$0.00');
      expect(formatPrice(undefined)).toBe('$0.00');
      expect(formatPrice('abc')).toBe('$0.00');
    });
  });

  describe('formatPriceVES', () => {
    it('should format numbers to VES currency (comma as decimal)', () => {
      expect(formatPriceVES(10)).toBe('Bs. 10,00');
      expect(formatPriceVES(1250.5)).toBe('Bs. 1250,50');
    });
  });

  describe('formatDateLong', () => {
    it('should format a date object correctly', () => {
      const date = new Date(2023, 3, 5); // April 5, 2023
      const result = formatDateLong(date);
      expect(result).toContain('5 de abril');
    });

    it('should capitalize the first letter', () => {
      const date = new Date(2023, 3, 5);
      const result = formatDateLong(date);
      expect(result.charAt(0)).toBe(result.charAt(0).toUpperCase());
    });
  });
});
