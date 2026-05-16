import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Loader2 } from 'lucide-react';
import styles from './SimpleGrid.module.css';
import clsx from 'clsx';

/* ------------------------------------------------------------------ */
/*  Virtualization kicks in above this threshold to keep the DOM lean  */
/* ------------------------------------------------------------------ */
const VIRTUALIZE_THRESHOLD = 50;
const DEFAULT_ROW_HEIGHT = 260;

interface SimpleGridProps {
  items?: unknown[];
  renderItem?: (item: unknown, index: number) => React.ReactNode;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
  columns?: number;
  singleColumn?: boolean;
  mobileTwoColumns?: boolean;
  className?: string;
  gridClassName?: string;
  viewportRef?: React.RefObject<HTMLDivElement>;
  rowHeight?: number;
}

export const SimpleGrid = ({
  items = [],
  renderItem,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  fetchNextPage,
  singleColumn = false,
  mobileTwoColumns = false,
  className = '',
  gridClassName = '',
  viewportRef,
  rowHeight = DEFAULT_ROW_HEIGHT
}: SimpleGridProps) => {
  const internalScrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  /* Merge the external viewportRef (used by useScrollThreshold) with
     our own internal ref so the virtualizer can read scrollTop.       */
  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      internalScrollRef.current = node;
      if (viewportRef) {
        (viewportRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [viewportRef]
  );

  /* ---- responsive columns ---- */
  const [cols, setCols] = useState(() => {
    if (typeof window === 'undefined') return 1;
    if (singleColumn) return 1;
    const w = window.innerWidth;
    if (w < 640) return mobileTwoColumns ? 2 : 1;
    if (w < 768) return mobileTwoColumns ? 2 : 1;
    if (w < 1024) return 2;
    if (w < 1440) return 3;
    return 4;
  });

  useEffect(() => {
    const handleResize = () => {
      if (singleColumn) { setCols(1); return; }
      const w = window.innerWidth;
      if (w < 640) setCols(mobileTwoColumns ? 2 : 1);
      else if (w < 768) setCols(mobileTwoColumns ? 2 : 1);
      else if (w < 1024) setCols(2);
      else if (w < 1440) setCols(3);
      else setCols(4);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileTwoColumns, singleColumn]);

  /* ---- virtualizer (always created – hooks can't be conditional) ---- */
  const rowCount = Math.ceil(items.length / cols);
  const shouldVirtualize = items.length > VIRTUALIZE_THRESHOLD;

  const rowVirtualizer = useVirtualizer({
    count: shouldVirtualize ? rowCount : 0,
    getScrollElement: () => internalScrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 5,
  });

  /* ---- infinite-scroll sentinel via IntersectionObserver ---- */
  useEffect(() => {
    if (!hasNextPage || !fetchNextPage || isFetchingNextPage || isLoading) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => { if (entries[0]?.isIntersecting) fetchNextPage(); },
      { rootMargin: '300px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage, isFetchingNextPage, isLoading]);

  /* ---- loading / empty states ---- */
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

  /* ================================================================ */
  /*  VIRTUALIZED PATH  –  only ~15-20 rows exist in the DOM at once  */
  /* ================================================================ */
  if (shouldVirtualize) {
    const virtualRows = rowVirtualizer.getVirtualItems();

    return (
      <div
        ref={mergedRef}
        className={clsx(styles.viewport, styles.virtualViewport, className)}
      >
        <div
          className={styles.virtualContainer}
          style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
        >
          {virtualRows.map((virtualRow) => {
            const startIndex = virtualRow.index * cols;
            const rowItems = items.slice(startIndex, startIndex + cols);

            return (
              <div
                key={virtualRow.key}
                className={clsx(styles.virtualRow, gridClassName)}
                data-index={virtualRow.index}
                ref={rowVirtualizer.measureElement}
                style={{
                  '--grid-cols': cols,
                  transform: `translateY(${virtualRow.start}px)`,
                } as React.CSSProperties}
              >
                {rowItems.map((item, subIndex) => (
                  <div
                    key={
                      (item as { id?: string | number })?.id ||
                      `vr-${virtualRow.index}-${subIndex}`
                    }
                    className={styles.itemWrapper}
                  >
                    {renderItem?.(item, startIndex + subIndex)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* sentinel triggers fetchNextPage when scrolled into view */}
        <div ref={sentinelRef} className={styles.sentinel} />

        {isFetchingNextPage && (
          <div className={styles.fetchLoaderContainer}>
            <Loader2
              className={`${styles.fetchLoaderIcon} animate-spin`}
              size={24}
            />
          </div>
        )}
      </div>
    );
  }

  /* ================================================================ */
  /*  STANDARD PATH  –  small lists, no virtualisation overhead       */
  /* ================================================================ */
  return (
    <div ref={mergedRef} className={clsx(styles.viewport, className)}>
      <div
        className={clsx(styles.grid, gridClassName)}
        style={{ '--grid-cols': cols } as React.CSSProperties}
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

      <div ref={sentinelRef} className={styles.sentinel} />

      {isFetchingNextPage && (
        <div className={styles.fetchLoaderContainer}>
          <Loader2
            className={`${styles.fetchLoaderIcon} animate-spin`}
            size={24}
          />
        </div>
      )}
    </div>
  );
};

export default SimpleGrid;