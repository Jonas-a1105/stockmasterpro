import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { ModernCard } from '@/components/ModernCard';
import styles from './SupplierCard.module.css';

export const SupplierCard = React.memo(({ supplier, theme = 'light' }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/suppliers/${supplier.id}`);
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    const { openModal } = useStore.getState();
    openModal('editSupplier', supplier);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    const { openModal } = useStore.getState();
    openModal('deleteSupplier', supplier);
  };

  return (
    <ModernCard
      data={supplier}
      type="supplier"
      theme={theme}
      onClick={handleClick}
      onEdit={handleEdit}
      onDelete={handleDelete}
      showActions={true}
    />
  );
});