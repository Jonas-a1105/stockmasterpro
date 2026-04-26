import { useState, useCallback } from 'react';

/**
 * Helper to get initial form data from a client object.
 * Maps backend property names to form field names.
 */
export const getInitialData = (client) => {
  if (!client) {
    return {
      nombre: '', rif: '', email: '', telefono: '',
      direccion: '', ciudad: '', codigoPostal: '',
      limiteCredito: '', diasCredito: '0', 
      exentoIva: false, retencion: '0',
      notas: ''
    };
  }

  return {
    nombre: client.nombre || '',
    rif: client.rif || '',
    tipoIdentificacion: client.tipoIdentificacion || 'RIF',
    email: client.email || '',
    telefono: client.telefono || '',
    direccion: client.direccion || '',
    ciudad: client.ciudad || '',
    codigoPostal: client.codigoPostal || '',
    limiteCredito: client.limiteCredito?.replace('$', '') || '',
    diasCredito: client.diasCredito || '0',
    exentoIva: client.exentoIva || false,
    retencion: client.retencion || '0',
    notas: client.notas || ''
  };
};

/**
 * Custom hook to handle client form UI logic (accordions).
 * Data management is now handled by React Hook Form.
 */
export const useClientForm = () => {
  const [expandedSection, setExpandedSection] = useState('datos');

  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => prev === section ? null : section);
  }, []);

  return {
    expandedSection,
    toggleSection,
    setExpandedSection
  };
};
