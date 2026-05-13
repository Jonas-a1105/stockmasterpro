import React, { useEffect, useState, useCallback } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import styles from './ConnectivityBanner.module.css';

type ConnectionState = 'online' | 'offline' | 'restored';

export const ConnectivityBanner: React.FC = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState | null>(null);

  const handleOnline = useCallback(() => {
    setConnectionState('restored');
    setTimeout(() => setConnectionState('online'), 3000);
  }, []);

  const handleOffline = useCallback(() => {
    setConnectionState('offline');
  }, []);

  useEffect(() => {
    if (!navigator.onLine) {
      setConnectionState('offline');
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline]);

  if (!connectionState || connectionState === 'online') return null;

  const isOffline = connectionState === 'offline';
  const isRestored = connectionState === 'restored';

  return (
    <div className={`${styles.banner} ${isOffline ? styles.bannerOffline : styles.bannerRestored}`}>
      <div className={styles.bannerContent}>
        {isOffline ? (
          <>
            <WifiOff size={16} className={styles.icon} />
            <span className={styles.message}>
              Sin conexión a internet — Los cambios se sincronizarán cuando vuelva la conexión
            </span>
          </>
        ) : isRestored ? (
          <>
            <Wifi size={16} className={styles.icon} />
            <span className={styles.message}>Conexión restaurada ✓</span>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default ConnectivityBanner;
