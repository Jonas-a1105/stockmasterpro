import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { ModernCard } from '@/components/ModernCard';
import styles from './InventoryCard.module.css';

export const InventoryCard = React.memo(({ product, theme = 'light' }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/inventory/${product.id}`);
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    const { openModal } = useStore.getState();
    openModal('editProduct', product);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    const { openModal } = useStore.getState();
    openModal('deleteProduct', product);
  };

  return (
    <ModernCard
      data={product}
      type="product"
      theme={theme}
      onClick={handleClick}
      onEdit={handleEdit}
      onDelete={handleDelete}
      showActions={true}
    />
  );
});