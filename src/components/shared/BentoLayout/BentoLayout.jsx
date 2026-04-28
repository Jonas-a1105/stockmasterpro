import React from 'react';
import styles from './BentoLayout.module.css';

/**
 * Reusable Bento Layout Component
 * @param {Object} props
 * @param {React.ReactNode} props.sidebar - Left column content
 * @param {React.ReactNode} props.main - Center column content
 * @param {React.ReactNode} props.details - Right column content
 * @param {string} props.className - Optional additional container classes
 */
export const BentoLayout = ({ sidebar, main, details, className = '' }) => {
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
