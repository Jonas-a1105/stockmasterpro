import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Download, Package,
  ChevronsUpDown, X, Filter, Box, Zap, AlertTriangle, TrendingUp, DollarSign, Activity, Target
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import clsx from 'clsx';
import { formatPrice } from '@/utils/formatters.js';
import { useTranslation } from 'react-i18next';
import { useInfiniteProductsQuery } from '@/features/inventory/services/useProducts.js';
import {
  LoadingOverlay,
  SimpleGrid,
  SyncIndicator,
  StatsBar
} from '@/components/shared';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import { InventoryCard } from '../InventoryCard/InventoryCard';
import styles from './InventoryDashboard.module.css';

export const InventoryDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openModal = useStore(state => state.openModal);
  const systemSettings = useStore(state => state.systemSettings);
  const isMobile = useMobile(768);
  const [isScrolled, viewportRef] = useScrollThreshold(100);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Hook para Infinite Scroll (Global para todos los dispositivos)
  const {
    data: infiniteData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching
  } = useInfiniteProductsQuery({
    search: searchTerm,
    status: activeTab === 'all' ? '' :
      activeTab === 'in_stock' ? 'DISPONIBLE' :
        activeTab === 'low_stock' ? 'BAJO_STOCK' : 'AGOTADO',
    limit: 20
  });

  // Consolidar datos
  const products = infiniteData?.pages?.flatMap(page => page.data) || [];
  const totalItems = infiniteData?.pages?.[0]?.pagination?.total || 0;

  const criticalItemsCount = useMemo(() =>
    products.filter(p => p && p.stock <= (p.stockMin || 5)).length,
    [products]);

  const optimizedPercent = useMemo(() => {
    if (!totalItems) return 100;
    return Math.round(((totalItems - criticalItemsCount) / totalItems) * 100);
  }, [totalItems, criticalItemsCount]);

  const totalPortfolioValue = useMemo(() => {
    return products.reduce((acc, p) => acc + (p.precio * p.stock), 0);
  }, [products]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleExport = () => {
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

  return (
    <div className={`${styles.page} ${styles.animateIn}`}>
      <SyncIndicator isFetching={isFetching} hasData={products.length > 0} />

      <div className={styles.mainContent}>
        {/* ── HEADING ── */}
        <div className={styles.headerInfo}>
          <h1 className="ftui-heading">{t('inventory.title')}</h1>
        </div>

        <StatsBar 
          stats={[
            { 
              label: t('inventory.kpis.total_products'), 
              value: totalItems, 
              icon: <Box size={18} />,
              color: 'info'
            },
            { 
              label: t('common.labels.total_value'), 
              value: formatPrice(totalPortfolioValue), 
              icon: <TrendingUp size={18} />,
              color: 'success'
            },
            { 
              label: t('common.labels.critical_stock'), 
              value: criticalItemsCount, 
              icon: <AlertTriangle size={18} />,
              color: criticalItemsCount > 0 ? 'danger' : 'info'
            },
            { 
              label: t('common.labels.stock_health'), 
              value: `${optimizedPercent}%`, 
              icon: <Zap size={18} />,
              color: optimizedPercent > 80 ? 'success' : 'warning'
            }
          ]}
        />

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
              <button className={styles.clearSearchBtn} onClick={() => { setSearchTerm(''); setIsSearchFocused(false); }}>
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
          <div className={styles.gridWrapper}>
            <div className={styles.gridContainer}>
              <SimpleGrid
                items={products}
                renderItem={(product, index) => (
                  <InventoryCard
                    key={product.id}
                    product={product}
                    theme="light"
                    onSelect={() => navigate(`/inventory/${product.id}`)}
                  />
                )}
                isLoading={isLoading}
                hasNextPage={hasNextPage}
                fetchNextPage={fetchNextPage}
                isFetchingNextPage={isFetchingNextPage}
                viewportRef={viewportRef}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Add Product FAB for Mobile - Only visible when scrolling to avoid redundancy */}
      {isMobile && isScrolled && createPortal(
        <button
          className={styles.floatingAddFab}
          onClick={() => openModal('form')}
          aria-label={t('inventory.add_product')}
        >
          <div className={styles.fabIconWrapper}>
            <Plus size={24} strokeWidth={2.5} />
          </div>
          <span className={styles.fabText}>{t('inventory.add_product')}</span>
        </button>,
        document.body
      )}
    </div>
  );
};
