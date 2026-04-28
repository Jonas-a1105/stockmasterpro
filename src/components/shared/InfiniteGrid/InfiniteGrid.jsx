import React, { useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import styles from './InfiniteGrid.module.css';
import clsx from 'clsx';

/**
 * InfiniteGrid - Componente de lista optimizado con scroll infinito simple
 * utilizando IntersectionObserver en lugar de virtualización 1D para soportar
 * CSS Grids responsive sin romper el layout.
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
  const observerTarget = useRef(null);

  // Detectar cuando llegamos al final para cargar más
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading && items.length === 0) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} size={40} />
      </div>
    );
  }

  return (
    <div
      className={clsx(styles.viewport, gridClassName)}
      style={{
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        overflowX: 'visible',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        position: 'relative'
      }}
    >
      <div className={clsx(styles.container, containerClassName)}>
        {items.map((item, index) => renderItem(item, index))}
      </div>
      
      {/* Elemento observador para el infinite scroll */}
      <div ref={observerTarget} style={{ height: '10px', width: '100%' }}></div>
      
      {isFetchingNextPage && (
        <div className={styles.bottomLoader} style={{ padding: '20px', display: 'flex', justifyContent: 'center' }}>
          <Loader2 className="animate-spin text-sky-500" size={28} />
        </div>
      )}
    </div>
  );
};
