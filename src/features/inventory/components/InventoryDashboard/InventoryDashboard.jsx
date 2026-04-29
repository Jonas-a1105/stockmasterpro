import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Download, Package, ChevronDown,
  SlidersHorizontal, FileText, Check, ChevronsUpDown,
  ArrowLeft, Box, Zap, AlertTriangle, TrendingUp, X, Filter
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import clsx from 'clsx';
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
import { SimpleGrid } from '@/components/shared/SimpleGrid/SimpleGrid';
import styles from './InventoryDashboard.module.css';

export const InventoryDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openModal = useStore(state => state.openModal);
  const systemSettings = useStore(state => state.systemSettings);
  const inventoryLayout = systemSettings?.inventoryLayout || 'bento';
  
  const bcvRate = systemSettings?.exchangeRateMode === 'auto' 
    ? systemSettings?.automaticExchangeRate 
    : systemSettings?.manualExchangeRate || 1;

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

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
      <div className={`${styles.page} ${styles.animateIn}`} style={{ padding: '24px', height: '100vh', overflow: 'hidden' }}>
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
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={isFetching} hasData={products.length > 0} />

      <div className={styles.mainContent}>
        {/* ── HEADING ── */}
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('inventory.title')}</h1>
          <p className={styles.subtitle}>{pagination.total} {t('inventory.kpis.total_products')}</p>
        </div>

        <div className={styles.headerActions}>
          <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="text"
              placeholder={t('inventory.search_placeholder')}
              value={searchTerm}
              onChange={handleSearchChange}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
            />
            {(isSearchFocused || searchTerm) && (
              <button className={styles.clearSearchBtn} onClick={() => { setSearchTerm(''); setIsSearchFocused(false); setPage(1); }}>
                <X size={16} />
              </button>
            )}
          </div>
          {!isSearchFocused && (
            <div className={styles.actionShortcuts}>
              <button
                className={styles.iconActionBtn}
                onClick={() => openModal('form')}
                title={t('inventory.add_product')}
              >
                <Plus size={20} />
              </button>
              <button
                className={styles.iconActionBtn}
                onClick={handleExport}
                title={t('common.actions.export')}
              >
                <Download size={20} />
              </button>
              <button
                className={clsx(styles.iconActionBtn, isFilterOpen && styles.activeAction)}
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                title={t('common.actions.filter')}
              >
                <Filter size={20} />
              </button>
            </div>
          )}
        </div>

        {isFilterOpen && (
          <div className={styles.filterBar}>
            {[
              { id: 'all', label: t('inventory.tabs.all'), icon: '📦' },
              { id: 'in_stock', label: t('inventory.tabs.in_stock'), icon: '✅' },
              { id: 'low_stock', label: t('inventory.tabs.low_stock'), icon: '⚠️' }
            ].map((tab) => (
              <button
                key={tab.id}
                className={clsx(styles.filterChip, activeTab === tab.id && styles.activeChip)}
                onClick={() => handleTabChange(tab.id)}
              >
                <span className={styles.chipIcon}>{tab.icon}</span>
                {tab.label}
                {tab.id === 'low_stock' && criticalItemsCount > 0 && (
                  <div className={styles.dotPulse} />
                )}
              </button>
            ))}
          </div>
        )}

        <div className={styles.body}>
          <LoadingOverlay isLoading={isLoading} hasData={products.length > 0} className={styles.loadingOverlay} />

          {isMobile ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
              <div style={{ flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
                <SimpleGrid
                  items={products}
                  renderItem={(product, index) => (
                    <InventoryCard
                      key={product.id}
                      product={product}
                      theme={index % 2 === 0 ? 'light' : 'yellow'}
                    />
                  )}
                  isLoading={isLoading}
                  isFetchingNextPage={isFetchingNextPage}
                />
              </div>
            </div>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};

