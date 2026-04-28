import React from 'react';
import { 
  Package, Search, Plus, User, Home, Banknote, Truck, 
  ArrowUp, ArrowDown, DollarSign, Box, Zap, AlertTriangle, TrendingUp, ScanLine
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BentoLayout } from '@/components/shared';
import { formatPrice } from '@/utils/formatters';
import styles from './InventoryBento.module.css';

// --- SUB-COMPONENTE: GRÁFICO DE BARRAS ---
const BarcodeGraphic = ({ sku }) => {
  const barPattern = [3, 1, 2, 4, 1, 1, 3, 2, 1, 2, 3, 1, 4, 2, 1, 1, 2, 3, 1, 2];
  return (
    <div className={styles.barcodeContainer}>
      <div className={styles.barcodeBars}>
        {barPattern.map((w, i) => (
          <div 
            key={i} 
            className={styles.barcodeBar} 
            style={{ 
              width: `${w * 2}px`, 
              height: w === 2 ? '30px' : '40px',
              opacity: 0.8
            }} 
          />
        ))}
      </div>
      <span className={styles.barcodeText}>{sku}</span>
    </div>
  );
};

export const InventoryBento = ({
  products = [],
  selectedProduct,
  onSelect,
  onAdd,
  searchTerm,
  onSearchChange,
  activeTab,
  onTabChange,
  criticalItemsCount = 0,
  totalPortfolioValue = 0,
  optimizedPercent = 0,
  bcvRate = 1
}) => {
  const { t } = useTranslation();

  // Left Column Content
  const SidebarContent = (
    <>
      <div className={styles.profile}>
        <div className={styles.avatar}>
          <User size={20} />
        </div>
        <div className={styles.profileInfo}>
          <span className={styles.userName}>Stock Master</span>
          <span className={styles.userRole}>{t('inventory.admin')}</span>
        </div>
      </div>

      <div className={styles.navSection}>
        <span className={styles.sectionLabel}>{t('common.navigation')}</span>
        <button className={styles.navBtn}><Home size={16} /> {t('common.home')}</button>
        <button className={`${styles.navBtn} ${styles.navBtnActive}`}><Package size={16} /> {t('inventory.title')}</button>
        <button className={styles.navBtn}><Banknote size={16} /> {t('sales.title')}</button>
        <button className={styles.navBtn}><Truck size={16} /> {t('suppliers.title')}</button>
      </div>

      <div className={styles.navSection}>
        <span className={styles.sectionLabel}>{t('common.labels.categories')}</span>
        {[
          { id: 'all', label: t('inventory.tabs.all') },
          { id: 'in_stock', label: t('inventory.tabs.in_stock') },
          { id: 'low_stock', label: t('inventory.tabs.low_stock') }
        ].map(cat => (
          <button 
            key={cat.id}
            onClick={() => onTabChange(cat.id)}
            className={`${styles.catBtn} ${activeTab === cat.id ? styles.catBtnActive : ''}`}
          >
            {cat.label}
            {cat.id === 'low_stock' && criticalItemsCount > 0 && (
              <span className={styles.catCount}>{criticalItemsCount}</span>
            )}
          </button>
        ))}
      </div>
    </>
  );

  // Center Column Content
  const MainContent = (
    <>
      <div className={styles.searchBar}>
        <div className={styles.searchField}>
          <Search size={18} className={styles.searchIcon} />
          <input 
            type="text" 
            placeholder={t('inventory.search_placeholder')} 
            className={styles.searchInput}
            value={searchTerm}
            onChange={onSearchChange}
          />
        </div>
        <button className={styles.addBtn} onClick={onAdd} title={t('inventory.add_product')}>
          <Plus size={24} />
        </button>
      </div>

      <div className={styles.productList}>
        {products.map((product) => {
          const isSelected = selectedProduct?.id === product.id;
          const isLowStock = product.stock <= (product.stockMin || 5);
          const isOutOfStock = product.stock <= 0;

          return (
            <div 
              key={product.id} 
              onClick={() => onSelect(product)}
              className={`${styles.productCard} ${isSelected ? styles.productCardActive : ''}`}
            >
              {isSelected && <div className={styles.activeIndicator} />}
              
              <div className={styles.cardIcon}>
                <Package size={18} />
              </div>

              <div className={styles.cardMain}>
                <h3 className={styles.cardName}>{product.nombre}</h3>
                <div className={styles.cardSub}>
                  <span>{product.categoria || t('common.labels.uncategorized')}</span>
                  <span className={styles.dot} />
                  <span>{product.sku}</span>
                </div>
              </div>

              <div className={styles.cardPriceCol}>
                <span className={styles.cardPrice}>{formatPrice(product.precio)}</span>
                <span className={`${styles.cardStock} ${isOutOfStock ? styles.stockEmpty : isLowStock ? styles.stockLow : styles.stockOk}`}>
                  {product.stock} {t('inventory.table.stock').toUpperCase()}
                </span>
              </div>
            </div>
          );
        })}
        {products.length === 0 && (
          <div className={styles.emptyState}>
            <Box size={40} />
            <p>{t('inventory.empty.title')}</p>
          </div>
        )}
      </div>
    </>
  );

  // Right Column Content
  const DetailsContent = (
    <>
      <div className={styles.kpiCard}>
        <div className={styles.kpiGlow} />
        <span className={styles.kpiLabel}>{t('inventory.kpis.valuation')}</span>
        <span className={styles.kpiValue}>{formatPrice(totalPortfolioValue)}</span>
        <div className={styles.kpiStats}>
          <div className={styles.kpiStatPill}><strong>{products.length}</strong> {t('inventory.kpis.total_products')}</div>
          <div className={styles.kpiStatPill}><strong style={{ color: '#10b981' }}>{optimizedPercent}%</strong> {t('inventory.optimized')}</div>
        </div>
      </div>

      <div className={styles.detailsCard}>
        {selectedProduct ? (
          <div className={styles.detailsContent}>
            <div className={styles.detailsHeader}>
              <div className={styles.productIcon}>
                <Package size={28} />
              </div>
              <div className={styles.headerInfo}>
                <h2 className={styles.productName}>{selectedProduct.nombre}</h2>
                <span className={styles.productSku}>{selectedProduct.sku}</span>
              </div>
            </div>

            <div className={styles.detailsBody}>
              <div className={styles.bentoGrid}>
                <div className={styles.bentoItem}>
                  <span className={styles.bentoLabel}>{t('common.labels.price')}</span>
                  <span className={styles.bentoValue} style={{ color: '#10b981' }}>{formatPrice(selectedProduct.precio)}</span>
                  <span className={styles.priceSub}>Bs. {(selectedProduct.precio * bcvRate).toFixed(2)}</span>
                </div>
                <div className={styles.bentoItem}>
                  <span className={styles.bentoLabel}>{t('inventory.table.stock')}</span>
                  <div className={styles.stockFlex}>
                    <span className={styles.bentoValue}>{selectedProduct.stock}</span>
                    <span className={styles.unitText}>{t('common.labels.units')}</span>
                  </div>
                </div>
              </div>

              <div className={styles.barcodeSection}>
                <BarcodeGraphic sku={selectedProduct.sku} />
              </div>

              <div className={styles.activitySection}>
                <span className={styles.activityTitle}>{t('inventory.last_move')}</span>
                <div className={styles.activityItem}>
                  <div className={styles.activityIcon} style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                    <ArrowUp size={14} />
                  </div>
                  <div className={styles.activityInfo}>
                    <span className={styles.activityType}>{t('inventory.entry')}</span>
                    <span className={styles.activityTime}>Hoy, 14:30</span>
                  </div>
                  <span className={styles.activityValue} style={{ color: '#10b981' }}>+50</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <ScanLine size={40} />
            <p>{t('inventory.select_product_hint')}</p>
          </div>
        )}
      </div>
    </>
  );

  return (
    <BentoLayout 
      sidebar={SidebarContent}
      main={MainContent}
      details={DetailsContent}
      className={styles.container}
    />
  );
};

export default InventoryBento;
