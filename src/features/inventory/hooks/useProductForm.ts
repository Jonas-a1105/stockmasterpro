import { useCallback } from 'react';
import { useStore } from '@/store/useStore';

interface PriceCalculation {
  baseImponible: string;
  montoIva: string;
  precioVenta: string;
  precioSugeridoPuro: string;
  precioMinimoSugerido: string;
  precioMayoreoVenta: string;
  isAtSecurityFloor: boolean;
  isWholesaleAtSecurityFloor: boolean;
}

export const calculatePrices = (
  cost: string | number,
  margin: string | number,
  taxRate: string | number,
  safetyMargin: number = 5,
  wholesaleMargin: number = 10
): PriceCalculation => {
  const costNum = parseFloat(String(cost)) || 0;
  const marginNum = parseFloat(String(margin)) || 0;
  const taxRateNum = parseFloat(String(taxRate)) || 0;
  const safetyMarginNum = safetyMargin || 5;
  const wholesaleMarginNum = wholesaleMargin || 10;

  const costWithTax = costNum * (1 + taxRateNum / 100);
  const minSecurityPrice = costWithTax * (1 + safetyMarginNum / 100);

  const baseVenta = costNum * (1 + marginNum / 100);
  const totalVenta = baseVenta * (1 + taxRateNum / 100);
  const finalPrecioVenta = Math.max(totalVenta, minSecurityPrice);

  const baseMayoreo = costNum * (1 + wholesaleMarginNum / 100);
  const totalMayoreo = baseMayoreo * (1 + taxRateNum / 100);

  const finalPrecioMayoreo = Math.max(
    Math.min(totalMayoreo, finalPrecioVenta),
    minSecurityPrice
  );

  return {
    baseImponible: (finalPrecioVenta / (1 + taxRateNum / 100)).toFixed(2),
    montoIva: (
      finalPrecioVenta -
      finalPrecioVenta / (1 + taxRateNum / 100)
    ).toFixed(2),
    precioVenta: finalPrecioVenta.toFixed(2),
    precioSugeridoPuro: totalVenta.toFixed(2),
    precioMinimoSugerido: minSecurityPrice.toFixed(2),
    precioMayoreoVenta: finalPrecioMayoreo.toFixed(2),
    isAtSecurityFloor: finalPrecioVenta <= minSecurityPrice + 0.001,
    isWholesaleAtSecurityFloor: finalPrecioMayoreo <= minSecurityPrice + 0.001,
  };
};

export const useProductForm = () => {
  const expandedSection = useStore((state) => state.productFormExpandedSection);
  const setExpandedSection = useStore((state) => state.setProductFormExpandedSection);

  const toggleSection = useCallback(
    (section: string) => {
      setExpandedSection(expandedSection === section ? null : section);
    },
    [expandedSection, setExpandedSection]
  );

  return {
    expandedSection,
    toggleSection,
    setExpandedSection,
  };
};
