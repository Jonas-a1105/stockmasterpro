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
  columns = 2
}) => {
  const [cols, setCols] = useState(columns);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 1024) setCols(4);
      else if (w >= 768) setCols(3);
      else setCols(2);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  // Crear filas de elementos
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    rows.push(items.slice(i, i + cols));
  }

  return (
    <div style={{
      width: '100%',
      padding: '12px',
      boxSizing: 'border-box',
    }}>
      {rows.map((row, rowIdx) => (
        <div 
          key={rowIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          {row.map((item, itemIdx) => (
            <div 
              key={item.id || `item-${rowIdx}-${itemIdx}`}
              style={{ width: '100%' }}
            >
              {renderItem(item, rowIdx * cols + itemIdx)}
            </div>
          ))}
        </div>
      ))}
      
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