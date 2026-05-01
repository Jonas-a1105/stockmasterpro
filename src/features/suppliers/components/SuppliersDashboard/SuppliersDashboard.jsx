import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator, LoadingOverlay, SimpleGrid } from '@/components/shared';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import { useSuppliersQuery } from '@/features/clients/services/useContacts.js';
import { 
  Search, 
  Plus, 
  Download, 
  X,
  Filter
} from 'lucide-react';
import { SupplierCard } from '../SupplierCard/SupplierCard.jsx';
import clsx from 'clsx';
import styles from './SuppliersDashboard.module.css';

export const SuppliersDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeSupplierTab = useStore(state => state.activeSupplierTab);
  const setActiveSupplierTab = useStore(state => state.setActiveSupplierTab);
  const openModal = useStore(state => state.openModal);

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { data: suppliersData, isLoading: suppliersLoading, isFetching: suppliersFetching } = useSuppliersQuery();
  const suppliers = Array.isArray(suppliersData) ? suppliersData : [];

  const filteredSuppliers = useMemo(() => {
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

    let csvContent = "data:text/csv;charset=utf-8,"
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
          <p className={styles.subtitle}>
            {suppliers.length} {t('sidebar.suppliers')} • {formatPrice(totalSupplyValue)} {t('common.total')}
          </p>
        </div>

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
              <button className={styles.iconActionBtn} title="Exportar" onClick={handleExport}>
                <Download size={20} />
              </button>
              <button 
                className={clsx(styles.iconActionBtn, (isFilterOpen || activeSupplierTab !== 'todos') && styles.activeAction)} 
                title="Filtros"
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

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <div style={{ flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
              <SimpleGrid
                items={filteredSuppliers}
                singleColumn={true}
                renderItem={(supplier, index) => (
                  <SupplierCard
                    key={supplier.id}
                    supplier={supplier}
                    theme="light"
                    onSelect={() => navigate(`/suppliers/${supplier.id}`)}
                  />
                )}
                isLoading={suppliersLoading}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuppliersDashboard;