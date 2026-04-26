import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './StatusBadge.module.css';

export const StatusBadge = ({ estado }) => {
  const { t } = useTranslation();

  const getStatusClass = (e) => {
    switch (e?.toUpperCase()) {
      case 'ESTABLE': case 'AL DIA':
        return styles.isStable;
      case 'AGOTADO':
        return styles.isOut;
      case 'BAJO STOCK': case 'PENDIENTE':
        return styles.isLow;
      default:
        return styles.isDefault;
    }
  };

  const getTranslation = (e) => {
    switch (e?.toUpperCase()) {
      case 'ESTABLE': return t('inventory.status.stable');
      case 'AL DIA': return t('inventory.status.up_to_date');
      case 'AGOTADO': return t('inventory.status.out_of_stock');
      case 'BAJO STOCK': return t('inventory.status.low_stock');
      case 'PENDIENTE': return t('inventory.status.pending');
      default: return e;
    }
  };

  return (
    <span className={`${styles.badge} ${getStatusClass(estado)}`}>
      {getTranslation(estado)}
    </span>
  );
};
