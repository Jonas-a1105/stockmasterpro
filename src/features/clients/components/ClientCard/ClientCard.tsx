import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { ModernCard } from '@/components/ModernCard/ModernCard';
import styles from './ClientCard.module.css';

interface Client {
  id: number | string;
  nombre: string;
  rif: string;
  email?: string;
  telefono?: string;
  estado?: string;
  saldo: number;
}

interface ClientCardProps {
  client: Client;
  theme?: 'light' | 'dark';
  onSelect?: () => void;
}

export const ClientCard = React.memo(({ client, theme = 'light', onSelect }: ClientCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    if (onSelect) {
      onSelect();
    } else {
      navigate(`/clients/${client.id}`);
    }
  };

  const handleEdit = () => {
    const { openModal } = useStore.getState();
    openModal('clientForm', client, 'edit');
  };

  const handleDelete = () => {
    const { openConfirmModal } = useStore.getState();
    openConfirmModal({
      title: t('clients.modals.delete_title'),
      message: t('clients.modals.delete_message', { name: client.nombre }),
      onConfirm: async () => {
        // Lógica de eliminación
      }
    });
  };

  return (
    <ModernCard
      data={client}
      type="client"
      theme={theme}
      onClick={handleClick}
      onEdit={handleEdit}
      onDelete={handleDelete}
      showActions={true}
    />
  );
});

export default ClientCard;