import { useState, useCallback } from 'react';

/**
 * Custom hook for the Supplier Form UI logic.
 * Delegating form state to React Hook Form.
 */
export const useSupplierForm = () => {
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
