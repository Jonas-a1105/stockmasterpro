import { useState, useCallback } from 'react';
import { Client } from '@/store/types';

interface ClientFormData {
  nombre: string;
  rif: string;
  tipoIdentificacion: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  codigoPostal: string;
  limiteCredito: string;
  diasCredito: string;
  exentoIva: boolean;
  retencion: string;
  notas: string;
}

export const getInitialData = (client: Client | null): ClientFormData => {
  if (!client) {
    return {
      nombre: '',
      rif: '',
      email: '',
      telefono: '',
      direccion: '',
      ciudad: '',
      codigoPostal: '',
      limiteCredito: '',
      diasCredito: '0',
      exentoIva: false,
      retencion: '0',
      notas: '',
    };
  }

  return {
    nombre: client.nombre || '',
    rif: client.rif || '',
    tipoIdentificacion: client.tipoIdentificacion || 'RIF',
    email: client.email || '',
    telefono: client.telefono || '',
    direccion: client.direccion || '',
    ciudad: (client as any).ciudad || '',
    codigoPostal: (client as any).codigoPostal || '',
    limiteCredito:
      typeof client.limiteCredito === 'number'
        ? String(client.limiteCredito)
        : (client.limiteCredito?.replace('$', '').replace(',', '') || ''),
    diasCredito: String(client.diasCredito || '0'),
    exentoIva: (client as any).exentoIva || false,
    retencion: (client as any).retencion || '0',
    notas: (client as any).notas || '',
  };
};

export const useClientForm = () => {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggleSection = useCallback((section: string) => {
    setExpandedSection((prev) => (prev === section ? null : section));
  }, []);

  return {
    expandedSection,
    toggleSection,
    setExpandedSection,
  };
};
