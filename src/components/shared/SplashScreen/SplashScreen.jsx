import React, { useEffect, useState } from 'react';
import { Logo } from '../Logo/Logo.jsx';
import styles from './SplashScreen.module.css';

/**
 * SplashScreen Component
 * Displays the stacked logo with a premium loading animation.
 */
export const SplashScreen = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        // Random progress increments for a "natural" feel
        return prev + Math.random() * 15;
      });
    }, 150);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.root}>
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
      
      {/* Background decoration */}
      <div className={styles.glowTop} />
      <div className={styles.glowBottom} />
    </div>
  );
};

export default SplashScreen;
