import React from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './LoadingOverlay.module.css';

interface LoadingOverlayProps {
  isLoading?: boolean;
  hasData?: boolean;
  message?: string;
  className?: string;
}

export const LoadingOverlay = ({ 
  isLoading, 
  hasData, 
  message, 
  className = '' 
}: LoadingOverlayProps) => {
  const { t } = useTranslation();

  if (!isLoading || hasData) return null;

  return (
    <div className={`${styles.overlay} ${className}`}>
      <div className={styles.content}>
        <Loader2 className={styles.spinner} size={40} />
        {message && (
          <p className={styles.message}>{message}</p>
        )}
      </div>
    </div>
  );
};

export default LoadingOverlay;