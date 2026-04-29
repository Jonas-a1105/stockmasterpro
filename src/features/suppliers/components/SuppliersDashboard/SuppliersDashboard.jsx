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
  SlidersHorizontal, 
  Download, 
  Truck, 
  ChevronsUpDown, 
  Check, 
  X,
  Filter,
  TrendingUp,
  PackageCheck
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
  const [selectedId, setSelectedId] = useState(null);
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

  const totalSuppliers = suppliers.length;
  const activeSuppliers = suppliers.filter(s => s.estado?.toUpperCase() === 'ACTIVO').length;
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
    link.setAttribute("download", `${t('exports.filenames.suppliers')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusClass = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'ACTIVO') return styles.statusSuccess;
    return styles.statusPending;
  };

  const getStatusLabel = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'ACTIVO') return t('suppliers.tabs.active');
    if (s === 'INACTIVO') return t('suppliers.tabs.inactive');
    return estado || '—';
  };

  return (
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={suppliersFetching} hasData={suppliers.length > 0} />

      <div className={styles.mainContent}>
        {/* ── HEADING ── */}
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('suppliers.title')}</h1>
          <p className={styles.subtitle}>
            {totalSuppliers} {t('sidebar.suppliers')} • {formatPrice(totalSupplyValue)} {t('common.total')}
          </p>
        </div>

        {/* ── ACTIONS & SEARCH ── */}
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

        {/* ── FILTER BAR ── */}
        {isFilterOpen && (
          <div className={styles.filterBar}>
            {[
              { id: 'todos', label: t('suppliers.tabs.all'), icon: <Truck size={14} /> },
              { id: 'activo', label: t('suppliers.tabs.active'), icon: <PackageCheck size={14} /> },
              { id: 'inactivo', label: t('suppliers.tabs.inactive'), icon: <TrendingUp size={14} /> }
            ].map((tab) => (
              <div
                key={tab.id}
                className={clsx(styles.filterChip, activeSupplierTab === tab.id && styles.activeChip)}
                onClick={() => setActiveSupplierTab(tab.id)}
              >
                <span className={styles.chipIcon}>{tab.icon}</span>
                {tab.label}
              </div>
            ))}
          </div>
        )}

        {/* ── DASHBOARD BODY ── */}
        <div className={styles.body}>
          {/* Table View (Desktop) */}
          <div className={styles.tableWrap}>
            <div className={styles.tableInner}>
              <div className={`${styles.thead} ${styles.gridSuppliers}`}>
                <div className={styles.checkbox} />
                <span className={styles.th}>{t('common.labels.name')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.category')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.rif')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.supplied')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.contact')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>Estado <ChevronsUpDown size={12} /></span>
              </div>

              <div className={styles.tbody}>
                {filteredSuppliers.map((supplier) => {
                  const isActive = selectedId === supplier.id;
                  return (
                    <div
                      key={supplier.id}
                      className={clsx(styles.tr, styles.gridSuppliers, isActive && styles.trActive)}
                      onClick={() => navigate(`/suppliers/${supplier.id}`)}
                    >
                      <div
                        className={clsx(styles.checkbox, isActive && styles.checkboxChecked)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(isActive ? null : supplier.id);
                        }}
                      >
                        {isActive && <Check size={12} strokeWidth={3} />}
                      </div>

                      <div className={styles.cellNameWrap}>
                        <div className={isActive ? styles.avatarActive : styles.avatarInactive}>
                          {supplier.nombre?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className={styles.cellName}>{supplier.nombre}</span>
                      </div>

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {supplier.categoria || '—'}
                      </span>

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {supplier.rif || '—'}
                      </span>

                      <span className={styles.cellAmount}>
                        {formatPrice(supplier.totalSuministrado || 0)}
                      </span>

                      <span className={clsx(styles.cellData, isActive && styles.cellDataActive)}>
                        {supplier.email || supplier.telefono || '—'}
                      </span>

                      <div>
                        <span className={clsx(styles.statusPill, isActive ? styles.statusActiveRow : getStatusClass(supplier.estado))}>
                          <div className={isActive ? styles.statusDotActive : styles.statusDot} />
                          {getStatusLabel(supplier.estado)}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {filteredSuppliers.length === 0 && !suppliersLoading && (
                  <div className={styles.empty}>
                    <Truck size={48} className={styles.emptyIcon} />
                    <p className={styles.emptyTitle}>{t('suppliers.empty.title')}</p>
                    <p className={styles.emptySub}>{t('suppliers.empty.subtitle')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Cards View (Mobile/Infinite) */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <div style={{ flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
              <SimpleGrid
                items={filteredSuppliers}
                renderItem={(supplier, index) => (
                  <SupplierCard
                    key={supplier.id}
                    supplier={supplier}
                    theme={index % 2 === 0 ? 'light' : 'yellow'}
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