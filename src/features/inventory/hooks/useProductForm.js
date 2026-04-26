import { useCallback } from 'react';
import { useStore } from '@/store/useStore.js';

/**
 * Utility to calculate financial values for products.
 */
export const calculatePrices = (cost, margin, taxRate, safetyMargin = 5, wholesaleMargin = 10) => {
  const costNum = parseFloat(cost) || 0;
  const marginNum = parseFloat(margin) || 0;
  const taxRateNum = parseFloat(taxRate) || 0;
  const safetyMarginNum = parseFloat(safetyMargin) || 5;
  const wholesaleMarginNum = parseFloat(wholesaleMargin) || 10;
  
  // Formula: Cost + Taxes + Margin of Safety
  const costWithTax = costNum * (1 + taxRateNum / 100);
  const minSecurityPrice = costWithTax * (1 + safetyMarginNum / 100);
  
  // Suggested retail price
  const baseVenta = costNum * (1 + marginNum / 100);
  const totalVenta = baseVenta * (1 + taxRateNum / 100);
  const finalPrecioVenta = Math.max(totalVenta, minSecurityPrice);

  // Wholesale pricing logic
  const baseMayoreo = costNum * (1 + wholesaleMarginNum / 100);
  const totalMayoreo = baseMayoreo * (1 + taxRateNum / 100);
  
  // Rule: Security Floor <= Wholesale <= Retail
  // 1. Must be at least the security price
  // 2. Should not exceed the retail price (capped at retail)
  const finalPrecioMayoreo = Math.max(Math.min(totalMayoreo, finalPrecioVenta), minSecurityPrice);
  
  return {
    baseImponible: (finalPrecioVenta / (1 + taxRateNum / 100)).toFixed(2),
    montoIva: (finalPrecioVenta - (finalPrecioVenta / (1 + taxRateNum / 100))).toFixed(2),
    precioVenta: finalPrecioVenta.toFixed(2),
    precioSugeridoPuro: totalVenta.toFixed(2),
    precioMinimoSugerido: minSecurityPrice.toFixed(2),
    precioMayoreoVenta: finalPrecioMayoreo.toFixed(2),
    isAtSecurityFloor: finalPrecioVenta <= minSecurityPrice + 0.001,
    isWholesaleAtSecurityFloor: finalPrecioMayoreo <= minSecurityPrice + 0.001
  };
};

/**
 * Custom hook for the Product Form UI logic.
 * Delegating form state to React Hook Form.
 */
export const useProductForm = () => {
  const expandedSection = useStore(state => state.productFormExpandedSection);
  const setExpandedSection = useStore(state => state.setProductFormExpandedSection);

  const toggleSection = useCallback((section) => {
    setExpandedSection(expandedSection === section ? null : section);
  }, [expandedSection, setExpandedSection]);

  return {
    expandedSection,
    toggleSection,
    setExpandedSection
  };
};
