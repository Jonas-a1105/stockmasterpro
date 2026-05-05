import React, { useEffect, useState } from 'react';
import { Logo } from '../Logo/Logo.jsx';
import { useStore } from '../../../store/useStore.js';
import styles from './SplashScreen.module.css';

/**
 * SplashScreen Component
 * Displays the stacked logo with a premium loading animation.
 * Animation: slides up on exit like nixtio.com
 */
export const SplashScreen = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const appInitialized = useStore(state => state.appInitialized);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        // If we reach 90% but the app is not yet initialized (warm-up in progress),
        // we hold it there to ensure the backend is ready before the "slide up".
        if (prev >= 90 && !appInitialized) {
          return 90;
        }

        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        
        // Random increments for a natural feel
        const increment = Math.random() * 12;
        return Math.min(prev + increment, 100);
      });
    }, 120);

    return () => clearInterval(interval);
  }, [appInitialized]);

  useEffect(() => {
    if (progress >= 100) {
      const exitTimer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(() => {
          if (onComplete) onComplete();
        }, 600);
      }, 400);
      return () => clearTimeout(exitTimer);
    }
  }, [progress, onComplete]);

  return (
    <div className={`${styles.root} ${isExiting ? styles.exit : ''}`}>
      <div className={styles.content}>
        <div className={styles.logoContainer}>
          <Logo variant="stacked" size="xl" className={styles.logo} />
        </div>

        <div className={styles.loaderContainer}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ '--progress': `${progress}%` }}
            />
          </div>
          <p className={styles.loadingText}>
            {progress < 90 ? 'INICIALIZANDO ECOSISTEMA...' : 
             !appInitialized ? 'SINCRONIZANDO CON NÚCLEO...' : 'SISTEMA LISTO'}
          </p>
        </div>
      </div>

      <div className={styles.footer}>
        <p>© 2026 StockMaster Pro • Advanced Inventory Intelligence</p>
      </div>

      <div className={styles.glowTop} />
      <div className={styles.glowBottom} />
    </div>
  );
};

export default SplashScreen;
