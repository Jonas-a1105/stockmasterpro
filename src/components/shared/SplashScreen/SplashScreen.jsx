import React, { useEffect, useState } from 'react';
import { Logo } from '../Logo/Logo.jsx';
import styles from './SplashScreen.module.css';

/**
 * SplashScreen Component
 * Displays the stacked logo with a premium loading animation.
 * Animation: slides up on exit like nixtio.com
 */
export const SplashScreen = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 150);

    return () => clearInterval(interval);
  }, []);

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
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className={styles.loadingText}>INICIALIZANDO ECOSISTEMA...</p>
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
