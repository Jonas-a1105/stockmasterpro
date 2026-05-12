import React from 'react';
import { ChevronRight } from 'lucide-react';
import styles from './Pagination.module.css';

interface PaginationProps {
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  itemsShown?: number;
  onPageChange?: (page: number) => void;
}

export const Pagination = ({ 
  currentPage = 1, 
  totalPages = 1, 
  totalItems = 0, 
  itemsShown = 0,
  onPageChange 
}: PaginationProps) => {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className={styles.container}>
      <div className={styles.info}>
        Mostrando <span>{itemsShown}</span> de <span>{totalItems}</span> registros
      </div>

      <div className={styles.nav}>
        <button
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          className={styles.btn}
          aria-label="Anterior"
        >
          <ChevronRight className={styles.chevronLeft} size={18} />
        </button>

        <div className={styles.pages}>
          {getPageNumbers().map(pageNum => (
            <button
              key={pageNum}
              onClick={() => onPageChange?.(pageNum)}
              className={`${styles.pageBtn} ${currentPage === pageNum ? styles.pageBtnActive : styles.pageBtnInactive}`}
            >
              {pageNum}
            </button>
          ))}
        </div>

        <button
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          className={styles.btn}
          aria-label="Siguiente"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;