import { useState, useEffect, useCallback, useMemo } from 'react';

/**
 * Helper to get initial form data from a product object.
 */
const getInitialData = (product) => {
  if (!product) {
    return {
      nombre: '', codigo: '', categoria: '', cantidad: '',
      unidad: 'und', costoUnitario: '', porcentaje: '', precioVenta: '',
      stockMin: '', ubicacion: '', vencimiento: '', presentacion: '',
      proveedor: '', contactoProveedor: '', iva: '16'
    };
  }

  return {
    nombre: product.nombre || '',
    codigo: product.sku || '',
    categoria: product.categoria || '',
    cantidad: product.stock || '',
    unidad: product.unidad || 'und',
    costoUnitario: typeof product.costo === 'number' ? String(product.costo) : (product.costo?.replace('$', '') || ''),
    porcentaje: typeof product.margen === 'number' ? String(product.margen) : (product.margen?.replace('%', '') || ''),
    precioVenta: typeof product.precio === 'number' ? String(product.precio) : (product.precio?.replace('$', '') || ''),
    stockMin: product.stockMin || '',
    ubicacion: product.ubicacion || '',
    vencimiento: product.vencimiento || '',
    presentacion: product.presentacion || '',
    proveedor: product.proveedor || '',
    contactoProveedor: product.contactoProveedor || '',
    iva: product.iva || '16',
  };
};

/**
 * Custom hook to handle product form logic and financial calculations.
 * Optimized for instant initialization and minimal re-renders.
 */
export const useProductForm = (product, isOpen) => {
  const [expandedSection, setExpandedSection] = useState('principal');
  
  // Initialize state eagerly to avoid post-mount re-renders
  const [formData, setFormData] = useState(() => getInitialData(product));

  // Still sync if product changes (e.g. switching between items without closing modal)
  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialData(product));
    }
  }, [product, isOpen]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    
    setFormData(prev => {
      const nextData = { ...prev, [name]: value };
      
      // Instant financial calculations to avoid double-renders
      if (['costoUnitario', 'porcentaje', 'iva'].includes(name)) {
        const cost = parseFloat(name === 'costoUnitario' ? value : prev.costoUnitario) || 0;
        const margin = parseFloat(name === 'porcentaje' ? value : prev.porcentaje) || 0;
        const tax = parseFloat(name === 'iva' ? value : prev.iva) || 0;
        
        if (cost > 0 && margin > 0) {
          const base = cost * (1 + margin / 100);
          nextData.precioVenta = (base * (1 + tax / 100)).toFixed(2);
        }
      }
      
      return nextData;
    });
  }, []);

  // Derived values for the UI summary - Memoized for speed
  const calculations = useMemo(() => {
    const cost = parseFloat(formData.costoUnitario) || 0;
    const margin = parseFloat(formData.porcentaje) || 0;
    const taxRate = parseFloat(formData.iva) || 0;
    
    const baseImponible = cost * (1 + margin / 100);
    const montoIva = baseImponible * (taxRate / 100);
    
    return {
      baseImponible: baseImponible.toFixed(2),
      montoIva: montoIva.toFixed(2)
    };
  }, [formData.costoUnitario, formData.porcentaje, formData.iva]);

  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => prev === section ? null : section);
  }, []);

  return {
    formData,
    expandedSection,
    handleChange,
    toggleSection,
    setFormData,
    calculations
  };
};
