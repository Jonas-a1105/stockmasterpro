import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Loader2 } from 'lucide-react';
import styles from './InfiniteGrid.module.css';
import clsx from 'clsx';

/**
 * InfiniteGrid - Componente de lista optimizado.
 * Versión simplificada que funciona bien en móvil y desktop.
 */
export const InfiniteGrid = ({
  items = [],
  renderItem,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  isLoading,
  gridClassName,
  containerClassName
}) => {
  const parentRef = useRef(null);
  const [columns, setColumns] = useState(2);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1536) setColumns(6);
      else if (width >= 1024) setColumns(4);
      else if (width >= 768) setColumns(3);
      else setColumns(2);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const rows = useMemo(() => {
    const r = [];
    for (let i = 0; i < items.length; i += columns) {
      r.push(items.slice(i, i + columns));
    }
    return r;
  }, [items, columns]);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 380,
    overscan: 3,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  
  useEffect(() => {
    if (virtualRows.length > 0) {
      const lastItem = virtualRows[virtualRows.length - 1];
      if (lastItem.index >= rows.length - 2 && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }
  }, [virtualRows, rows.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading && items.length === 0) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} size={40} />
      </div>
    );
  }

  // Si no hay items, mostrar mensaje vacío
  if (items.length === 0) {
    return (
      <div className={styles.loadingContainer}>
        <span>No hay elementos</span>
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      className={clsx(styles.viewport, gridClassName)}
    >
      <div className={styles.simpleContainer}>
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className={styles.row}
          >
            {row.map((item, index) => (
              <div key={item.id || `${rowIndex}-${index}`} className={styles.cell}>
                {renderItem(item, rowIndex * columns + index)}
              </div>
            ))}
          </div>
        ))}
      </div>

      {isFetchingNextPage && (
        <div style={{ padding: '20px', display: 'flex', justifyContent: 'center' }}>
          <Loader2 className="animate-spin text-sky-500" size={28} />
        </div>
      )}
    </div>
  );
};