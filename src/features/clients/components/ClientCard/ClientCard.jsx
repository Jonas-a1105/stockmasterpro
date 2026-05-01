import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { ModernCard } from '@/components/ModernCard';
import styles from './ClientCard.module.css';

export const ClientCard = React.memo(({ client, theme = 'light' }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/clients/${client.id}`);
  };

  const handleEdit = () => {
    const { openModal } = useStore.getState();
    openModal('editClient', client);
  };

  const handleDelete = () => {
    const { openModal } = useStore.getState();
    openModal('deleteClient', client);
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