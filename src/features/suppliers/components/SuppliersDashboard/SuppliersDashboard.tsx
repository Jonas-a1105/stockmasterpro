import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search, Plus, Download, X, Filter
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice } from '@/utils/formatters';
import { useSuppliersQuery } from '@/features/clients/services/useContacts';
import {
  SyncIndicator,
  LoadingOverlay,
  SimpleGrid,
  StatsBar
} from '@/components/shared';
import { SupplierCard } from '../SupplierCard/SupplierCard';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import styles from './SuppliersDashboard.module.css';

interface Supplier {
  id: number | string;
  nombre: string;
  rif: string;
  telefono?: string;
  categoria?: string;
  totalSuministrado?: number;
  estado?: string;
}

export const SuppliersDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeSupplierTab = useStore(state => state.activeSupplierTab);
  const setActiveSupplierTab = useStore(state => state.setActiveSupplierTab);
  const openModal = useStore(state => state.openModal);
  const isMobile = useMobile(768);
  const [isScrolled, viewportRef] = useScrollThreshold(100);

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { data: suppliersData, isLoading: suppliersLoading, isFetching: suppliersFetching } = useSuppliersQuery();
  const suppliers = (Array.isArray(suppliersData) ? suppliersData : []) as Supplier[];

  const filteredSuppliers = React.useMemo(() => {
    return suppliers.filter(s => {
      const matchesTab = activeSupplierTab === 'todos' || s.estado?.toLowerCase() === activeSupplierTab;
      const matchesSearch =
        s.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.rif?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.categoria?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [suppliers, activeSupplierTab, searchTerm]);

  const totalSupplyValue = suppliers.reduce((acc, s) => acc + (s.totalSuministrado || 0), 0);

  const handleExport = () => {
    const headers = [
      t('exports.columns.name'),
      t('exports.columns.rif'),
      t('exports.columns.phone'),
      t('exports.columns.category'),
      t('exports.columns.amount'),
      'Estado'
    ];
    const rows = filteredSuppliers.map(s => [
      s.nombre,
      s.rif || 'N/A',
      s.telefono || 'N/A',
      s.categoria || 'N/A',
      s.totalSuministrado || 0,
      s.estado
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `proveedores_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={suppliersFetching} hasData={suppliers.length > 0} />

      <div className={styles.mainContent}>
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('suppliers.title')}</h1>
        </div>

        <StatsBar
          stats={[
            {
              label: t('sidebar.suppliers'),
              value: suppliers.length,
              icon: <Search size={18} />,
              color: 'info'
            },
            {
              label: t('common.labels.total_supply'),
              value: formatPrice(totalSupplyValue),
              icon: <Download size={18} />,
              color: 'success'
            },
            {
              label: t('common.labels.active'),
              value: suppliers.filter(s => s.estado?.toLowerCase() === 'activo').length,
              icon: <Plus size={18} />,
              color: 'success'
            },
            {
              label: t('common.labels.inactive'),
              value: suppliers.filter(s => s.estado?.toLowerCase() === 'inactivo').length,
              icon: <X size={18} />,
              color: 'danger'
            }
          ]}
        />

        <div className={styles.headerActions}>
          <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="text"
              placeholder={t('suppliers.search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
            />
            {(isSearchFocused || searchTerm) && (
              <button
                className={styles.clearSearchBtn}
                onClick={() => { setSearchTerm(''); setIsSearchFocused(false); }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {!isSearchFocused && (
            <div className={styles.actionShortcuts}>
              <button
                className={styles.iconActionBtn}
                onClick={() => openModal('supplierForm')}
                title={t('suppliers.add_supplier')}
              >
                <Plus size={20} />
              </button>
              <button
                className={styles.iconActionBtn}
                title={t('common.actions.export')}
                onClick={handleExport}
              >
                <Download size={20} />
              </button>
              <button
                className={clsx(styles.iconActionBtn, (isFilterOpen || activeSupplierTab !== 'todos') && styles.activeAction)}
                title={t('common.actions.filter')}
                onClick={() => setIsFilterOpen(!isFilterOpen)}
              >
                <Filter size={20} />
              </button>
            </div>
          )}
        </div>

        {isFilterOpen && (
          <div className={styles.filterBar}>
            {[
              { id: 'todos', label: t('clients.tabs.all'), icon: '👥' },
              { id: 'activo', label: t('suppliers.tabs.active'), icon: '✅' },
              { id: 'inactivo', label: t('suppliers.tabs.inactive'), icon: '❌' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSupplierTab(tab.id)}
                className={clsx(styles.filterChip, activeSupplierTab === tab.id && styles.activeChip)}
              >
                <span className={styles.chipIcon}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className={styles.body}>
          <LoadingOverlay isLoading={suppliersLoading} hasData={suppliers.length > 0} className={styles.loadingOverlay} />

          <div className={styles.gridWrapper}>
            <div className={styles.gridContainer}>
              <SimpleGrid
                items={filteredSuppliers}
                renderItem={(supplier: Supplier) => (
                  <SupplierCard
                    key={supplier.id}
                    supplier={supplier}
                    theme="light"
                    onSelect={() => navigate(`/suppliers/${supplier.id}`)}
                  />
                )}
                isLoading={suppliersLoading}
                viewportRef={viewportRef}
              />
            </div>
          </div>
        </div>
      </div>

      {isMobile && isScrolled && createPortal(
        <button
          className={styles.floatingAddFab}
          onClick={() => openModal('supplierForm')}
          aria-label={t('suppliers.add_supplier')}
        >
          <div className={styles.fabIconWrapper}>
            <Plus size={24} strokeWidth={2.5} />
          </div>
          <span className={styles.fabText}>{t('suppliers.add_supplier')}</span>
        </button>,
        document.body
      )}
    </div>
  );
};

export default SuppliersDashboard;