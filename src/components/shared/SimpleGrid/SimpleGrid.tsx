import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import styles from './SimpleGrid.module.css';
import clsx from 'clsx';

interface SimpleGridProps {
  items?: unknown[];
  renderItem?: (item: unknown, index: number) => React.ReactNode;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  columns?: number;
  singleColumn?: boolean;
  mobileTwoColumns?: boolean;
  className?: string;
  gridClassName?: string;
  viewportRef?: React.RefObject<HTMLDivElement>;
}

export const SimpleGrid = ({
  items = [],
  renderItem,
  isLoading,
  isFetchingNextPage,
  singleColumn = false,
  mobileTwoColumns = false,
  className = '',
  gridClassName = '',
  viewportRef
}: SimpleGridProps) => {
  const [cols, setCols] = useState(() => {
    if (typeof window === 'undefined') return 1;
    if (singleColumn) return 1;
    const w = window.innerWidth;
    if (w < 768) return mobileTwoColumns ? 2 : 1;
    if (w < 1024) return 2;
    if (w < 1440) return 3;
    return 4;
  });

  useEffect(() => {
    const handleResize = () => {
      if (singleColumn) {
        setCols(1);
        return;
      }
      const w = window.innerWidth;
      if (w < 768) {
        setCols(mobileTwoColumns ? 2 : 1);
      } else if (w < 1024) {
        setCols(2);
      } else if (w < 1440) {
        setCols(3);
      } else {
        setCols(4);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileTwoColumns, singleColumn]);

  if (isLoading && items.length === 0) {
    return (
      <div className={styles.statusContainer}>
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={`${styles.statusContainer} ${styles.emptyState}`}>
        No hay elementos para mostrar
      </div>
    );
  }

  return (
    <div ref={viewportRef} className={clsx(styles.viewport, className)}>
      <div
        className={clsx(styles.grid, gridClassName)}
        style={{  } as React.CSSProperties}
      >
        {items.map((item: unknown, index: number) => (
          <div
            key={(item as { id?: string | number })?.id || `item-${index}`}
            className={styles.itemWrapper}
          >
            {renderItem?.(item, index)}
          </div>
        ))}
      </div>

      {isFetchingNextPage && (
        <div className={styles.fetchLoaderContainer}>
          <Loader2 className={`${styles.fetchLoaderIcon} animate-spin`} size={24} />
        </div>
      )}
    </div>
  );
};

export default SimpleGrid;