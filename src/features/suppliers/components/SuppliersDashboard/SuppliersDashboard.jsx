import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator, LoadingOverlay } from '@/components/shared';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import { useSuppliersQuery } from '@/features/clients/services/useContacts.js';
import { ChevronDown, Search, Plus, SlidersHorizontal, Download, ChevronsUpDown, Check, Truck, ArrowLeft } from 'lucide-react';
import { SupplierCard } from '../SupplierCard/SupplierCard.jsx';
import styles from './SuppliersDashboard.module.css';

export const SuppliersDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { activeSupplierTab, setActiveSupplierTab, openModal } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState(null);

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
  const inactiveSuppliers = suppliers.filter(s => s.estado?.toUpperCase() === 'INACTIVO').length;
  const totalSupplyValue = suppliers.reduce((acc, s) => acc + (s.totalSuministrado || 0), 0);
  const uniqueCategories = new Set(suppliers.map(s => s.categoria).filter(Boolean)).size;

  const activePct = totalSuppliers > 0 ? Math.round((activeSuppliers / totalSuppliers) * 100) : 0;
  const inactivePct = totalSuppliers > 0 ? Math.round((inactiveSuppliers / totalSuppliers) * 100) : 0;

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
    if (s === 'INACTIVO') return styles.statusPending;
    return styles.statusPending;
  };

  const getStatusLabel = (estado) => {
    const s = estado?.toUpperCase();
    if (s === 'ACTIVO') return t('suppliers.tabs.active');
    if (s === 'INACTIVO') return t('suppliers.tabs.inactive');
    return estado || '—';
  };

  const barScale = (pct) => Math.max(64, Math.min(256, (pct / 100) * 256));

  return (
    <div className={styles.container}>
      <SyncIndicator isFetching={suppliersFetching} hasData={suppliers.length > 0} />

      <div className={styles.mobileActions}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <div className={styles.mobileActionsRight}>
          <button className={styles.actionCircle} onClick={() => openModal('supplierForm')}>
            <Plus size={18} />
          </button>
          <button className={styles.actionCircle}>
            <SlidersHorizontal size={18} />
          </button>
          <button className={styles.actionPill} onClick={handleExport}>
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      <h1 className="ftui-heading">{t('suppliers.title')}</h1>

      <div className={styles.topbar}>
        <div className={styles.bars}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('sidebar.suppliers')}</span>
            <div className={`${styles.statPill} ${styles.statPillDark}`}>
              <span className={styles.statValue}>{totalSuppliers}</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('suppliers.tabs.active')}</span>
            <div className={`${styles.statPill} ${styles.statPillYellow}`}>
              <span className={styles.statValue}>{activePct}%</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('suppliers.tabs.inactive')}</span>
            <div className={`${styles.statPill} ${styles.statPillHatch}`}>
              <span className={styles.statValue}>{inactivePct}%</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>{t('common.total')}</span>
            <div className={`${styles.statPill} ${styles.statPillOutline}`}>
              <span className={styles.statValue}>{formatPrice(totalSupplyValue)}</span>
            </div>
          </div>
        </div>

        <div className={styles.pills}>
          <button className={styles.pill} onClick={() => navigate('/purchases')}>
            {t('suppliers.quick_actions.new_order')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
          <button className={styles.pill} onClick={handleExport}>
            {t('suppliers.quick_actions.export_list')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className={styles.folder}>
        <div className={styles.folderHeader}>
          <div className={styles.tab}>
            <div className={styles.tabFilters}>
              {['todos', 'activo', 'inactivo'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveSupplierTab(tab)}
                  className={`${styles.tabFilter} ${activeSupplierTab === tab ? styles.tabFilterActive : ''}`}
                >
                  {tab === 'todos'
                    ? t('suppliers.tabs.all')
                    : tab === 'activo'
                      ? t('suppliers.tabs.active')
                      : t('suppliers.tabs.inactive')}
                  <ChevronDown size={14} className={styles.tabFilterIcon} />
                </button>
              ))}
            </div>

            <div className={styles.search}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder={t('suppliers.search_placeholder')}
                className={styles.searchInput}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <svg className={styles.tabCurve} viewBox="0 0 48 48" fill="currentColor">
              <path d="M0,0 C0,26.5 21.5,48 48,48 L0,48 Z" />
            </svg>
          </div>

          <div className={styles.folderActions}>
            <button
              className={styles.actionBtn}
              title={t('suppliers.add_supplier')}
              onClick={() => openModal('supplierForm')}
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionBtn} title="Filtros">
              <SlidersHorizontal size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionExport} onClick={handleExport}>
              <Download size={16} strokeWidth={2.5} className={styles.actionExportIcon} />
              Export
            </button>
          </div>
        </div>

        <div className={styles.body}>
          <LoadingOverlay
            isLoading={suppliersLoading}
            hasData={suppliers.length > 0}
            className={styles.loadingOverlay}
          />

          <div className={styles.cardsContainer}>
            {filteredSuppliers.map((supplier, index) => (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                theme={index % 2 === 0 ? 'light' : 'yellow'}
              />
            ))}
          </div>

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
                      className={`${styles.tr} ${styles.gridSuppliers} ${isActive ? styles.trActive : ''}`}
                      onClick={() => navigate(`/suppliers/${supplier.id}`)}
                    >
                      <div
                        className={`${styles.checkbox} ${isActive ? styles.checkboxChecked : ''}`}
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

                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {supplier.categoria || '—'}
                      </span>

                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {supplier.rif || '—'}
                      </span>

                      <span className={styles.cellAmount}>
                        {formatPrice(supplier.totalSuministrado || 0)}
                      </span>

                      <span className={`${styles.cellData} ${isActive ? styles.cellDataActive : ''}`}>
                        {supplier.email || supplier.telefono || '—'}
                      </span>

                      <div>
                        <span className={`${styles.statusPill} ${isActive ? styles.statusActiveRow : getStatusClass(supplier.estado)}`}>
                          <div className={isActive ? styles.statusDotActive : styles.statusDot} />
                          {getStatusLabel(supplier.estado)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredSuppliers.length === 0 && !suppliersLoading && (
                <div className={styles.empty}>
                  <Truck size={48} className={styles.emptyIcon} />
                  <p className={styles.emptyTitle}>{t('suppliers.empty.title')}</p>
                  <p className={styles.emptySub}>{t('suppliers.empty.subtitle')}</p>
                </div>
              )}

              {filteredSuppliers.length > 0 && (
                <button className={styles.loadMore}>
                  {t('suppliers.tabs.all')} ({filteredSuppliers.length} / {totalSuppliers}) ↓
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};