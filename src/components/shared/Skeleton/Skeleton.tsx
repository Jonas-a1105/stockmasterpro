import React from 'react';
import styles from './Skeleton.module.css';

interface SkeletonProps {
  className?: string;
  [key: string]: unknown;
}

export const Skeleton = ({ className = '', ...props }: SkeletonProps) => {
  return (
    <div 
      className={`${styles.skeleton} ${className}`} 
      {...props} 
    />
  );
};

export const DashboardSkeleton = () => {
  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <Skeleton className={styles.headerTitle} />
          <Skeleton className={styles.headerSubtitle} />
        </div>
        <Skeleton className={styles.headerButton} />
      </div>

      <div className={styles.gridStats}>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className={styles.statCard} />
        ))}
      </div>

      <div className={styles.contentGrid}>
        <Skeleton className={styles.mainContent} />
        <Skeleton className={styles.sideContent} />
      </div>
    </div>
  );
};

export default Skeleton;