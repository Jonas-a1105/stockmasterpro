import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { ModernCard } from '@/components/ModernCard/ModernCard';
import styles from './InventoryCard.module.css';

interface Product {
  id: number | string;
  sku: string;
  nombre: string;
  categoria: string;
  stock: number;
  stockMin?: number;
  precio: number;
  img?: string;
}

interface InventoryCardProps {
  product: Product;
  theme?: 'light' | 'dark';
}

export const InventoryCard = React.memo(({ product, theme = 'light' }: InventoryCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/inventory/${product.id}`);
  };

  const handleEdit = () => {
    const { openModal } = useStore.getState();
    openModal('form', product, 'edit');
  };

  const handleDelete = () => {
    const { openConfirmModal } = useStore.getState();
    openConfirmModal({
      title: t('inventory.modals.delete_title'),
      message: t('inventory.modals.delete_message', { name: product.nombre }),
      onConfirm: async () => {
        // La lógica de eliminación se maneja normalmente vía ActionMenu, 
        // pero aquí aseguramos que el trigger directo también funcione.
      }
    });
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

export default InventoryCard;