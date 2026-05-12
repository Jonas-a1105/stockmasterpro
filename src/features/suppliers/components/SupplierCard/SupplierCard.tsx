import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { ModernCard } from '@/components/ModernCard/ModernCard';
import styles from './SupplierCard.module.css';

interface SupplierCardProps {
  supplier: {
    id: number | string;
    nombre: string;
    rif?: string;
    telefono?: string;
    email?: string;
    categoria?: string;
    estado?: string;
    ultimaCompra?: string;
  };
  theme?: 'light' | 'dark';
}

export const SupplierCard = React.memo(({ supplier, theme = 'light' }: SupplierCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/suppliers/${supplier.id}`);
  };

  const handleEdit = () => {
    const { openModal } = useStore.getState();
    openModal('supplierForm', supplier, 'edit');
  };

  const handleDelete = () => {
    const { openConfirmModal } = useStore.getState();
    openConfirmModal({
      title: t('suppliers.modals.delete_title'),
      message: t('suppliers.modals.delete_message', { name: supplier.nombre }),
      onConfirm: async () => {
        // Lógica de eliminación
      }
    });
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

export default SupplierCard;