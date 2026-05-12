import React, { useState, useMemo, useEffect, useRef } from 'react';
import { History, X, Calendar, Filter, Download as DownloadIcon, Search, ChevronLeft, ChevronRight, List, MousePointer2 } from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { Modal } from '@/components/shared';
import styles from './KardexModal.module.css';

interface Movement {
  id?: string | number;
  product_id: number | string;
  fecha?: string | Date;
  tipo: string;
  cantidad?: number;
  motivo?: string;
  usuario?: string;
}

export const KardexModal = () => {
  const modals = useStore(state => state.modals);
  const closeModal = useStore(state => state.closeModal);
  const movements = useStore(state => state.movements) as Movement[];
  const { isOpen, product: prod } = modals?.kardex || {};
  const { t, i18n } = useTranslation('common');

  const [viewMode, setViewMode] = useState('paginated');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [visibleCount, setVisibleCount] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const filteredHistorial = useMemo(() => {
    if (!prod) return [];
    const safeMovements = Array.isArray(movements) ? movements : [];
    let result = safeMovements.filter(m => Number(m.product_id) === Number(prod.id));

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(m =>
        (m.motivo || '').toLowerCase().includes(term) ||
        (m.tipo || '').toLowerCase().includes(term) ||
        (m.usuario || '').toLowerCase().includes(term)
      );
    }

    return result.sort((a, b) => {
      const dateA = a.fecha ? new Date(a.fecha).getTime() : 0;
      const dateB = b.fecha ? new Date(b.fecha).getTime() : 0;
      return dateB - dateA;
    });
  }, [movements, prod?.id, searchTerm]);

  const totalPages = itemsPerPage > 0 ? Math.ceil(filteredHistorial.length / itemsPerPage) : 0;
  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredHistorial.slice(Math.max(0, start), Math.max(0, start + itemsPerPage));
  }, [filteredHistorial, currentPage, itemsPerPage]);

  const scrollItems = useMemo(() => {
    return filteredHistorial.slice(0, visibleCount);
  }, [filteredHistorial, visibleCount]);

  useEffect(() => {
    if (viewMode !== 'scroll' || !isOpen) {
      if (observerRef.current) observerRef.current.disconnect();
      return;
    }

    const sentinel = document.getElementById('kardex-sentinel');
    if (!sentinel) return;

    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setVisibleCount(prev => prev + 10);
      }
    }, {
      threshold: 0.1,
      root: scrollContainerRef.current
    });

    observerRef.current.observe(sentinel);

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [viewMode, isOpen, filteredHistorial?.length]);

  if (!isOpen || !prod) return null;

  const displayedItems = viewMode === 'paginated' ? pagedItems : scrollItems;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => closeModal('kardex')}
      maxWidth="max-w-5xl"
      className="h-[85vh] flex flex-col"
    >
      <Modal.Header
        icon={History}
        title={t('modals.kardex_modal.title')}
        subtitle={`${prod.nombre} (${prod.sku || t('common.not_available', 'S/N')})`}
        onClose={() => closeModal('kardex')}
        className={styles.header}
      >
        <div className={styles.tabsGroup}>
          <button
            onClick={() => setViewMode('paginated')}
            className={`${styles.tabItem} ${viewMode === 'paginated' ? styles.tabItemActive : styles.tabItemInactive}`}
          >
            <List size={14} /> {t('modals.kardex_modal.tab_pagination')}
          </button>
          <button
            onClick={() => setViewMode('scroll')}
            className={`${styles.tabItem} ${viewMode === 'scroll' ? styles.tabItemActive : styles.tabItemInactive}`}
          >
            <MousePointer2 size={14} /> {t('modals.kardex_modal.tab_scroll')}
          </button>
        </div>
      </Modal.Header>

      <div className={styles.filterBar}>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className={`${styles.searchContainer} group`}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="text"
              placeholder={t('modals.kardex_modal.placeholder_search')}
              className={styles.searchInput}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
                setVisibleCount(10);
              }}
            />
          </div>
          <div className={styles.dateFilter}>
            <Calendar size={16} /> <span className="hidden sm:inline">{t('modals.kardex_modal.label_since')}</span>
            <input type="date" className={styles.dateInput} />
          </div>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button className={styles.exportBtn}>
            <DownloadIcon size={16} /> {t('modals.kardex_modal.btn_export')}
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className={`${styles.tableContainer} custom-scrollbar`}
      >
        <table className={styles.table}>
          <thead className={styles.thead}>
            <tr>
              <th className={styles.th}>{t('modals.kardex_modal.col_date')}</th>
              <th className={styles.th}>{t('modals.kardex_modal.col_type')}</th>
              <th className={styles.th}>{t('modals.kardex_modal.col_quantity')}</th>
              <th className={styles.th}>{t('modals.kardex_modal.col_reason')}</th>
              <th className={styles.th}>{t('modals.kardex_modal.col_user')}</th>
            </tr>
          </thead>
          <tbody>
            {(displayedItems || []).length > 0 ? (
              displayedItems.map((mov, i) => {
                const isEntry = ['ENTRADA', 'AJUSTE', 'CORRECCION_SUMA'].includes(mov.tipo);
                const typeClass = mov.tipo === 'ENTRADA' ? styles.pillEntrada :
                                mov.tipo === 'SALIDA' ? styles.pillSalida :
                                styles.pillAjuste;
                
                return (
                  <tr key={mov.id || `mov-${i}`} className={styles.tr}>
                    <td className={styles.tdDate}>
                      {mov.fecha ? new Date(mov.fecha).toLocaleDateString(i18n.language === 'es' ? 'es-ES' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                    </td>
                    <td className={styles.tdType}>
                      <span className={`${styles.pill} ${typeClass}`}>
                        {mov.tipo ? t(`modals.kardex_modal.type_${mov.tipo.toLowerCase()}`, mov.tipo) : t('modals.kardex_modal.type_unknown')}
                      </span>
                    </td>
                    <td className={`${styles.tdQty} ${isEntry ? styles.qtyPositive : styles.qtyNegative}`}>
                      {isEntry ? '+' : '-'}{mov.cantidad || 0}
                    </td>
                    <td className={styles.tdReason}>
                      <div>{mov.motivo || t('modals.kardex_modal.reason_empty')}</div>
                    </td>
                    <td className={styles.tdUser}>
                      {mov.usuario || t('common.admin')}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className={styles.emptyState}>
                  {t('modals.kardex_modal.empty_movements')}
                </td>
              </tr>
            )}

            {viewMode === 'scroll' && visibleCount < (filteredHistorial?.length || 0) && (
              <tr id="kardex-sentinel">
                <td colSpan={5} className={styles.sentinel}>
                  {t('common.processing')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewMode === 'paginated' && totalPages > 1 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            <Trans
              i18nKey="modals.kardex.pagination_info"
              values={{ current: currentPage, total: totalPages }}
            >
              Página <span className={styles.pageInfoHighlight}>{currentPage}</span> de <span className={styles.pageInfoHighlight}>{totalPages}</span>
            </Trans>
          </span>
          <div className={styles.paginationBtns}>
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              className={styles.pageBtn}
              title={t('modals.kardex_modal.tooltip_prev')}
            >
              <ChevronLeft size={20} />
            </button>

            <div className="flex items-center gap-1">
              <span className={styles.activePage}>
                {currentPage}
              </span>
            </div>

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => prev + 1)}
              className={styles.pageBtn}
              title={t('modals.kardex_modal.tooltip_next')}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default KardexModal;