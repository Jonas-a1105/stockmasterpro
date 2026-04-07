import { useState, useEffect, useCallback } from 'react';

/**
 * Helper to get initial form data from a client object.
 */
const getInitialData = (client) => {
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
 * Custom hook to handle client form logic.
 */
export const useClientForm = (client, isOpen) => {
  const [expandedSection, setExpandedSection] = useState('datos');
  const [formData, setFormData] = useState(() => getInitialData(client));

  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialData(client));
    }
  }, [client, isOpen]);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }, []);

  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => prev === section ? null : section);
  }, []);

  return {
    formData,
    expandedSection,
    handleChange,
    toggleSection,
    setFormData
  };
};
