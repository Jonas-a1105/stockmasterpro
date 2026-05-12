import React, { useRef, useEffect, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Loader2 } from 'lucide-react';
import styles from './InfiniteGrid.module.css';

interface InfiniteGridProps {
  items?: unknown[];
  renderItem?: (item: unknown, index: number) => React.ReactNode;
  isLoading?: boolean;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
  isFetchingNextPage?: boolean;
  itemHeight?: number;
  estimateSize?: number;
  columns?: number;
}

export const InfiniteGrid = ({
  items = [],
  renderItem,
  isLoading,
  hasNextPage,
  fetchNextPage,
  isFetchingNextPage,
  itemHeight = 240,
  estimateSize = 240,
  columns = 0
}: InfiniteGridProps) => {
  const parentRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(() => {
    if (columns > 0) return columns;
    if (typeof window !== 'undefined' && window.innerWidth >= 1400) return 4;
    if (typeof window !== 'undefined' && window.innerWidth >= 768) return 3;
    if (typeof window !== 'undefined' && window.innerWidth >= 480) return 2;
    return 1;
  });

  useEffect(() => {
    if (columns > 0) {
        setCols(columns);
        return;
    }
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 1400) setCols(4);
      else if (w >= 768) setCols(3);
      else if (w >= 480) setCols(2);
      else setCols(1);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [columns]);

  const rowCount = Math.ceil(items.length / cols);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan: 5,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    const [lastItem] = [...virtualRows].reverse();
    if (!lastItem) return;

    if (
      lastItem.index >= rowCount - 1 &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isLoading
    ) {
      fetchNextPage?.();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virtualRows, rowCount, hasNextPage, isFetchingNextPage, isLoading]);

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
    <div ref={parentRef} className={styles.viewport}>
      <div
        className={styles.grid}
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          '--grid-cols': cols
        }}
      >
        {virtualRows.map((virtualRow) => {
          const startIndex = virtualRow.index * cols;
          const rowItems = items.slice(startIndex, startIndex + cols);

          return rowItems.map((item, subIndex) => (
            <div
              key={((item as { id?: string | number })?.id) || `row-${virtualRow.index}-col-${subIndex}`}
              className={styles.itemWrapper}
              style={{
                height: `${itemHeight}px`,
                transform: `translateY(${virtualRow.start}px) translateX(${(subIndex * 100)}%)`,
                width: `${100 / cols}%`,
              }}
            >
              {renderItem?.(item, startIndex + subIndex)}
            </div>
          ));
        })}
      </div>

      {isFetchingNextPage && (
        <div className={styles.fetchLoaderContainer}>
          <Loader2 className={`${styles.fetchLoaderIcon} animate-spin`} size={24} />
        </div>
      )}
    </div>
  );
};

export default InfiniteGrid;