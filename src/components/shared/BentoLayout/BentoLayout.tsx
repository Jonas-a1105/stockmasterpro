import React from 'react';
import styles from './BentoLayout.module.css';

interface BentoLayoutProps {
  sidebar?: React.ReactNode;
  main?: React.ReactNode;
  details?: React.ReactNode;
  className?: string;
}

export const BentoLayout = ({ sidebar, main, details, className = '' }: BentoLayoutProps) => {
  return (
    <div className={`${styles.container} ${className}`}>
      {sidebar && (
        <aside className={styles.sidebar}>
          {sidebar}
        </aside>
      )}
      
      <main className={styles.main}>
        {main}
      </main>
      
      {details && (
        <section className={styles.details}>
          {details}
        </section>
      )}
    </div>
  );
};

export default BentoLayout;