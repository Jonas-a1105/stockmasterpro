import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Download, Box, Zap, AlertTriangle, TrendingUp, X, Filter, FileUp, Clock, Mic
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import clsx from 'clsx';
import { formatPrice } from '@/utils/formatters';
import { useTranslation } from 'react-i18next';
import { useInfiniteProductsQuery } from '@/features/inventory/services/useProducts';
import {
  LoadingOverlay,
  SimpleGrid,
  SyncIndicator,
  StatsBar
} from '@/components/shared';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import { InventoryCard } from '../InventoryCard/InventoryCard';
import { CsvImportModal } from '../modals/CsvImportModal/CsvImportModal';
import { VoiceAuditModal } from '../VoiceAudit/VoiceAuditModal';
import { TimeMachineModal } from '../modals/TimeMachineModal/TimeMachineModal';
import styles from './InventoryDashboard.module.css';

interface Product {
  id: number | string;
  sku: string;
  nombre: string;
  categoria: string;
  stock: number;
  stockMin?: number;
  precio: number;
  img?: string;
}

interface PageData {
  data: Product[];
  pagination?: {
    total: number;
  };
}

interface InfiniteData {
  pages: PageData[];
}

export const InventoryDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openModal = useStore(state => state.openModal);
  const isMobile = useMobile(768);
  const [isScrolled, viewportRef] = useScrollThreshold(100);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [showTimeMachine, setShowTimeMachine] = useState(false);
  const [showVoiceAudit, setShowVoiceAudit] = useState(false);
  const selectedBranchId = useStore(state => state.selectedBranchId);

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
    limit: 20,
    branchId: selectedBranchId
  });

  const products = (infiniteData as InfiniteData | undefined)?.pages?.flatMap(page => page.data) || [];
  const totalItems = (infiniteData as InfiniteData | undefined)?.pages?.[0]?.pagination?.total || 0;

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

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const csvContent = "data:text/csv;charset=utf-8,"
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
                className={styles.iconActionBtn}
                onClick={() => setShowCsvImport(true)}
                title="Carga Masiva CSV"
              >
                <FileUp size={20} />
              </button>
              <button
                className={styles.iconActionBtn}
                onClick={() => setShowTimeMachine(true)}
                title="Time Machine (Auditoría Forense)"
              >
                <Clock size={20} />
              </button>
              <button
                className={styles.iconActionBtn}
                onClick={() => setShowVoiceAudit(true)}
                title="Asistente de Voz"
                style={{ color: 'var(--accent-primary)', background: 'rgba(99, 102, 241, 0.1)' }}
              >
                <Mic size={20} />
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
                renderItem={(product: Product) => (
                  <InventoryCard
                    key={product.id}
                    product={product}
                    theme="light"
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
      <CsvImportModal
        isOpen={showCsvImport}
        onClose={() => setShowCsvImport(false)}
        onSuccess={() => { setShowCsvImport(false); }}
      />
      <TimeMachineModal 
        isOpen={showTimeMachine} 
        onClose={() => setShowTimeMachine(false)} 
      />
      {showVoiceAudit && (
        <VoiceAuditModal onClose={() => setShowVoiceAudit(false)} />
      )}
    </div>
  );
};

export default InventoryDashboard;