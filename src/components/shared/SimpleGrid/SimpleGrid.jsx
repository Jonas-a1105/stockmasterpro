import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

/**
 * SimpleGrid - Versión ultra-simple de lista
 * Sin virtualización, sin dependencias complejas
 * El scroll debe estar en el contenedor padre
 */
export const SimpleGrid = ({
  items = [],
  renderItem,
  isLoading,
  isFetchingNextPage,
  columns = 2,
  singleColumn = false
}) => {
  const [cols, setCols] = useState(() => {
    if (singleColumn) {
      if (typeof window !== 'undefined' && window.innerWidth < 480) return 1;
      if (typeof window !== 'undefined' && window.innerWidth < 640) return 2;
      if (typeof window !== 'undefined' && window.innerWidth < 900) return 2;
      if (typeof window !== 'undefined' && window.innerWidth < 1400) return 3;
      return 4;
    }
    if (typeof window !== 'undefined' && window.innerWidth >= 1400) return 4;
    if (typeof window !== 'undefined' && window.innerWidth >= 768) return 3;
    if (typeof window !== 'undefined' && window.innerWidth >= 480) return 2;
    return 1;
  });

  useEffect(() => {
    if (singleColumn) {
      const handleResize = () => {
        const w = window.innerWidth;
        if (w < 480) setCols(1);
        else if (w < 640) setCols(2);
        else if (w < 900) setCols(2);
        else if (w < 1400) setCols(3);
        else setCols(4);
      };
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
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
  }, [singleColumn]);

  if (isLoading && items.length === 0) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '200px',
        color: '#94a3b8'
      }}>
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '200px',
        color: '#94a3b8',
        padding: '20px'
      }}>
        No hay elementos para mostrar
      </div>
    );
  }

  return (
    <div style={{
      width: '100%',
      boxSizing: 'border-box',
      overflowY: 'auto',
      overflowX: 'hidden',
      flex: 1,
      minHeight: 0,
      height: '100%'
    }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: '16px',
          width: '100%',
          paddingBottom: '20px'
        }}
      >
        {items.map((item, index) => (
          <div
            key={item.id || `item-${index}`}
            style={{ display: 'flex' }}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>

      {isFetchingNextPage && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <Loader2 className="animate-spin" size={24} style={{ color: '#3b82f6' }} />
        </div>
      )}
    </div>
  );
};

export default SimpleGrid;