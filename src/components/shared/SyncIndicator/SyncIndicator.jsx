import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SyncIndicator.module.css';

/**
 * Universal Sync Indicator (Token)
 * Shows a subtle "Syncing" message in the corner during background re-fetches.
 */
export const SyncIndicator = ({ isFetching, hasData, className = '' }) => {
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