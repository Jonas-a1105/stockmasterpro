import { useState, useEffect, useCallback } from 'react';

const getInitialData = (supplier) => {
  if (!supplier) {
    return {
      nombre: '', rif: '', email: '', telefono: '',
      direccion: '', ciudad: '', codigoPostal: '',
      categoria: 'GENERAL', notas: '',
      estado: 'ACTIVO'
    };
  }

  return {
    nombre: supplier.nombre || '',
    rif: supplier.rif || '',
    email: supplier.email || '',
    telefono: supplier.telefono || '',
    direccion: supplier.direccion || '',
    ciudad: supplier.ciudad || '',
    codigoPostal: supplier.codigoPostal || '',
    categoria: supplier.categoria || 'GENERAL',
    notas: supplier.notas || '',
    estado: supplier.estado || 'ACTIVO'
  };
};

export const useSupplierForm = (supplier, isOpen) => {
  const [expandedSection, setExpandedSection] = useState('datos');
  const [formData, setFormData] = useState(() => getInitialData(supplier));

  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialData(supplier));
    }
  }, [supplier, isOpen]);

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
