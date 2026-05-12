import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SyncIndicator.module.css';

interface SyncIndicatorProps {
  isFetching?: boolean;
  hasData?: boolean;
  className?: string;
}

export const SyncIndicator = ({ isFetching, hasData, className = '' }: SyncIndicatorProps) => {
  const { t } = useTranslation();

  if (!isFetching || !hasData) return null;

  return (
    <div className={`${styles.wrapper} ${className}`}>
      <div className={styles.indicator}>
        <div className={styles.dot} />
        {t('dashboard.syncing')}
      </div>
    </div>
  );
};

export default SyncIndicator;