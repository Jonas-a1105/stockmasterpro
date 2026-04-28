import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Download, Package, ChevronDown,
  SlidersHorizontal, FileText, Check, ChevronsUpDown,
  ArrowLeft, Box, Zap, AlertTriangle, TrendingUp
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { formatDateLong, formatPrice } from '@/utils/formatters.js';
import { useTranslation } from 'react-i18next';
import { useProductsQuery, useInfiniteProductsQuery } from '@/features/inventory/services/useProducts.js';
import { 
  Button, 
  StatusBadge, 
  LoadingOverlay,
  Pagination as SharedPagination
} from '@/components/shared';
import { useEffect, useRef, useCallback } from 'react';
import { InventoryRow } from '../InventoryRow/InventoryRow';
import { InventoryCard } from '../InventoryCard/InventoryCard';
import { SyncIndicator } from '@/components/shared/SyncIndicator';
import { InventoryBento } from '../InventoryBento/InventoryBento';
import { useMobile } from '@/hooks/useMobile.js';
import styles from './InventoryDashboard.module.css';

export const InventoryDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openModal, systemSettings } = useStore();
  const inventoryLayout = systemSettings?.inventoryLayout || 'bento';
  
  const bcvRate = systemSettings?.exchangeRateMode === 'auto' 
    ? systemSettings?.automaticExchangeRate 
    : systemSettings?.manualExchangeRate || 1;

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  // Detectar dispositivos de forma reactiva
  const isMobile = useMobile(768);
  const isDesktop = !useMobile(1024);

  // Hook para Desktop (Paginación estándar)
  const { data: desktopData, isLoading: isDesktopLoading, isFetching: isDesktopFetching } = useProductsQuery({
    search: searchTerm,
    status: activeTab === 'all' ? '' :
      activeTab === 'in_stock' ? 'DISPONIBLE' :
        activeTab === 'low_stock' ? 'BAJO_STOCK' : 'AGOTADO',
    page,
    limit: 20
  }, { enabled: !isMobile });

  // Hook para Móvil (Infinite Scroll)
  const { 
    data: infiniteData, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage,
    isLoading: isInfiniteLoading,
    isFetching: isInfiniteFetching
  } = useInfiniteProductsQuery({
    search: searchTerm,
    status: activeTab === 'all' ? '' :
      activeTab === 'in_stock' ? 'DISPONIBLE' :
        activeTab === 'low_stock' ? 'BAJO_STOCK' : 'AGOTADO',
    limit: 20
  }, { enabled: isMobile });

  // Consolidar datos según dispositivo
  const products = isMobile 
    ? (infiniteData?.pages?.flatMap(page => page.data) || [])
    : (desktopData?.data || []);

  const pagination = isMobile
    ? { total: infiniteData?.pages?.[0]?.pagination?.total || 0 }
    : (desktopData?.pagination || { page: 1, total: 0, totalPages: 1 });

  const isLoading = isMobile ? isInfiniteLoading : isDesktopLoading;
  const isFetching = isMobile ? isInfiniteFetching : isDesktopFetching;

  // Observador para Infinite Scroll
  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (isLoading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    if (node) observer.current.observe(node);
  }, [isLoading, hasNextPage, fetchNextPage]);

  const criticalItemsCount = useMemo(() =>
    products.filter(p => p && p.stock <= (p.stockMin || 5)).length,
    [products]);

  const optimizedPercent = useMemo(() => {
    if (!pagination.total) return 100;
    return Math.round(((pagination.total - criticalItemsCount) / pagination.total) * 100);
  }, [pagination.total, criticalItemsCount]);

  const totalPortfolioValue = useMemo(() => {
    return products.reduce((acc, p) => acc + (p.precio * p.stock), 0);
  }, [products]);

  // Select first product by default in Bento view
  useEffect(() => {
    if (!isMobile && !selectedId && products?.length > 0) {
      setSelectedId(products[0].id);
    }
  }, [products, selectedId, isMobile]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const stats = [
    { label: t('inventory.kpis.total_products'), value: pagination.total, icon: <Box size={20} /> },
    { label: t('inventory.optimized'), value: `${optimizedPercent}%`, icon: <Zap size={20} /> },
    { label: t('inventory.kpis.critical'), value: criticalItemsCount, icon: <AlertTriangle size={20} /> },
    { label: t('inventory.kpis.valuation'), value: formatPrice(totalPortfolioValue), icon: <TrendingUp size={20} /> }
  ];

  const handleExport = () => {
    // Basic CSV export logic
    const rows = products.map(p => [
      p.sku,
      p.nombre,
      p.categoria,
      p.stock,
      p.precio
    ]);

    const headers = [
      t('exports.columns.sku'),
      t('exports.columns.name'),
      t('exports.columns.category'),
      t('exports.columns.stock'),
      t('exports.columns.price')
    ];

    let csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventario_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // SI ES PC Y EL USUARIO PREFIERE BENTO, USAR LA NUEVA ESTRUCTURA
  if (isDesktop && inventoryLayout === 'bento') {
    return (
      <div className={`${styles.page} ${styles.pageEntry}`} style={{ padding: '24px', height: '100vh', overflow: 'hidden' }}>
        <SyncIndicator isFetching={isFetching} hasData={products.length > 0} />
        <InventoryBento 
          products={products}
          selectedProduct={products.find(p => p.id === selectedId) || products[0]}
          onSelect={(p) => setSelectedId(p.id)}
          onAdd={() => openModal('form')}
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          criticalItemsCount={criticalItemsCount}
          totalPortfolioValue={totalPortfolioValue}
          optimizedPercent={optimizedPercent}
          bcvRate={bcvRate}
        />
      </div>
    );
  }

  return (
    <div className={`${styles.page} ${styles.pageEntry}`}>
      <SyncIndicator isFetching={isFetching} hasData={products.length > 0} />

      {/* ── HEADING ── */}
      <h1 className="ftui-heading">{t('inventory.title')}</h1>

      <div className={styles.topbar}>
        <div className={styles.bars}>
          {stats.map((stat, idx) => (
            <div key={idx} className={styles.statItem}>
              <span className={styles.statLabel}>{stat.label}</span>
              <div className={`${styles.statPill} ${idx === 1 ? styles.statPillYellow : idx === 2 ? styles.statPillHatch : styles.statPillDark}`}>
                <span className={styles.statValue}>{stat.value}</span>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.pills}>
          <button className={styles.pill} onClick={() => navigate('/reports')}>
            {t('inventory.quick_actions.monthly_report')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
          <button className={styles.pill} onClick={handleExport}>
            {t('inventory.quick_actions.export_excel')}
            <ChevronDown size={14} className={styles.pillIcon} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ── FOLDER TAB UI ── */}
      <div className={styles.folder}>
        <div className={styles.folderHeader}>
          {/* White Tab */}
          <div className={styles.tab}>
            <div className={styles.tabFilters}>
              {[
                { id: 'all', label: t('inventory.tabs.all') },
                { id: 'in_stock', label: t('inventory.tabs.in_stock') },
                { id: 'low_stock', label: t('inventory.tabs.low_stock') }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`${styles.tabFilter} ${activeTab === tab.id ? styles.tabFilterActive : ''}`}
                >
                  {tab.label}
                  {tab.id === 'low_stock' && criticalItemsCount > 0 && (
                    <div className={styles.dotPulse} />
                  )}
                  <ChevronDown size={14} className={styles.tabFilterIcon} />
                </button>
              ))}
            </div>

            <div className={styles.search}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder={t('inventory.search_placeholder')}
                className={styles.searchInput}
                value={searchTerm}
                onChange={handleSearchChange}
              />
            </div>

            {/* Bézier curve connector */}
            <svg className={styles.tabCurve} viewBox="0 0 48 48" fill="currentColor">
              <path d="M0,0 C0,26.5 21.5,48 48,48 L0,48 Z" />
            </svg>
          </div>

          {/* Floating action buttons */}
          <div className={styles.folderActions}>
            <button
              className={styles.actionBtn}
              title={t('inventory.add_product')}
              onClick={() => openModal('form')}
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionBtn} title={t('inventory.filters.title')}>
              <SlidersHorizontal size={16} strokeWidth={2.5} />
            </button>
            <button className={styles.actionExport} onClick={handleExport}>
              <Download size={16} strokeWidth={2.5} className={styles.actionExportIcon} />
              <span className={styles.actionText}>{t('common.actions.export')}</span>
            </button>
          </div>
        </div>

        <div className={styles.body}>
          <LoadingOverlay isLoading={isLoading} hasData={products.length > 0} className={styles.loadingOverlay} />

          <div className={styles.cardsContainer}>
            {products.map((product, index) => (
              <InventoryCard
                key={product.id}
                product={product}
                theme={index % 2 === 0 ? 'light' : 'yellow'}
              />
            ))}
            
            {/* Sentinel para Infinite Scroll */}
            {isMobile && hasNextPage && (
              <div ref={lastElementRef} className={styles.sentinel}>
                {isFetchingNextPage ? (
                  <div className={styles.sentinelLoading}>{t('common.cargando')}</div>
                ) : null}
              </div>
            )}
          </div>

          <div className={styles.tableWrap}>
            <div className={styles.tableInner}>
              {/* Table Header */}
              <div className={`${styles.thead} ${styles.gridInventory}`}>
                <div className="ftui-checkbox" />
                <span className={styles.th}>{t('common.labels.name')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('common.labels.category')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('inventory.table.stock')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>{t('inventory.table.pricing')} <ChevronsUpDown size={12} /></span>
                <span className={styles.th}>Estado <ChevronsUpDown size={12} /></span>
              </div>

              {/* Table Body */}
              <div className={styles.tbody}>
                {products.length > 0 ? (
                  products.map((product) => (
                    <InventoryRow
                      key={product.id}
                      product={product}
                      isActive={selectedId === product.id}
                      onSelect={(val) => setSelectedId(val ? product.id : null)}
                    />
                  ))
                ) : !isLoading && (
                  <div className={styles.empty}>
                    <Package size={48} className={styles.opacity15} />
                    <p className={styles.emptyTitle}>{t('inventory.empty.title')}</p>
                    <p className={styles.emptySub}>{t('inventory.empty.subtitle')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pagination */}
          <div className={styles.paginationWrapper}>
            <SharedPagination 
              currentPage={page}
              totalPages={pagination.totalPages}
              totalItems={pagination.total}
              itemsShown={products.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

