import React from 'react';
import { ChevronRight } from 'lucide-react';
import styles from './Pagination.module.css';

/**
 * Universal Pagination Component
 * Follows "Matte BI" design tokens.
 * 
 * @param {Object} props
 * @param {number} props.currentPage - Current active page
 * @param {number} props.totalPages - Total number of pages
 * @param {number} props.totalItems - Total total records
 * @param {number} props.itemsShown - Records shown in current page
 * @param {Function} props.onPageChange - Callback for page change
 */
export const Pagination = ({ 
  currentPage, 
  totalPages, 
  totalItems, 
  itemsShown,
  onPageChange 
}) => {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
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
          onClick={() => onPageChange(currentPage - 1)}
          className={styles.btn}
          aria-label="Anterior"
        >
          <ChevronRight className={styles.chevronLeft} size={18} />
        </button>

        <div className={styles.pages}>
          {getPageNumbers().map(pageNum => (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className={`${styles.pageBtn} ${currentPage === pageNum ? styles.pageBtnActive : styles.pageBtnInactive}`}
            >
              {pageNum}
            </button>
          ))}
        </div>

        <button
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={styles.btn}
          aria-label="Siguiente"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};