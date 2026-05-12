import { useState, useCallback } from 'react';

export const useSupplierForm = () => {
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
