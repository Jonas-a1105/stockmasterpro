import { useProductsQuery, fetchProductBySku } from '@/features/inventory/services/useProducts.js';
import { useClientsQuery } from '@/features/clients/services/useContacts.js';
import { useSalesQuery, useProcessSaleMutation } from '@/features/sales/services/useSales.js';
import { ProductImage } from '@/features/inventory/components/ProductImage/ProductImage.jsx';
import { BarcodeScannerModal } from '@/features/inventory/components/modals/BarcodeScannerModal/BarcodeScannerModal.jsx';
import {
  Search, ShoppingCart, Receipt, User, Trash2, DollarSign, Camera,
  CheckCircle2, AlertCircle, ChevronRight, X, ArrowUpRight,
  LayoutGrid, List, CreditCard, Wallet, Calendar, History,
  Box, TrendingUp, Scan, Plus, Loader2, Minus, MoreHorizontal, Edit2, ArrowRight, SlidersHorizontal
} from 'lucide-react';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { SyncIndicator } from '@/components/shared/SyncIndicator';
import { LoadingOverlay } from '@/components/shared/LoadingOverlay';
import { Button } from '@/components/shared/Button';
import { Input } from '@/components/shared/Input';
import { Select } from '@/components/shared/Select';
import { formatPrice, formatPriceVES, formatDateLong } from '@/utils/formatters.js';
import { useStore } from '@/store/useStore.js';
import { useNotify } from '@/hooks/useNotify.js';
import styles from './SalesDashboard.module.css';
export const SalesDashboard = () => {
  const {
    cart, addToCart,
    updateCartQuantity, removeFromCart, clearCart,
    salesActiveTab, setSalesActiveTab,
    salesViewMode, setSalesViewMode,
    openConfirmModal
  } = useStore();

  const { t } = useTranslation();
  const notify = useNotify();

  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [isScanningMode, setIsScanningMode] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const searchInputRef = useRef(null);
  const today = new Date().toISOString().split('T')[0];

  // 1. Queries
  const { data: productsData, isLoading: productsLoading, isFetching: productsFetching } = useProductsQuery({
    limit: 100,
    search: search,
    status: salesActiveTab === 'todos' ? '' : salesActiveTab
  });

  const { data: clientsData } = useClientsQuery();
  const { data: salesData } = useSalesQuery({ startDate: today, endDate: today });
  const processSaleMutation = useProcessSaleMutation();

  const products = productsData?.data || [];
  const clients = Array.isArray(clientsData) ? clientsData : [];
  const sales = salesData?.data || [];

  // Metrics calculation
  const salesStats = useMemo(() => {
    const todayRevenue = sales.reduce((acc, s) => acc + (s.total || 0), 0);
    const todayCount = sales.length;
    const avgTicket = todayCount > 0 ? todayRevenue / todayCount : 0;
    const goalAmount = 1000;
    const goalProgress = Math.min(Math.round((todayRevenue / goalAmount) * 100), 100);

    return {
      todayRevenue,
      todayCount,
      avgTicket,
      goalProgress,
      goalAmount
    };
  }, [sales]);

  // 2. Logic & Event Handlers
  const addByBarcode = async (code) => {
    if (!code || code.length < 2) return;
    const localMatch = (Array.isArray(products) ? products : []).find(p => p.sku?.toLowerCase() === code.toLowerCase());
    let product = localMatch;

    if (!product) {
      try {
        product = await fetchProductBySku(code);
      } catch (err) {
        console.error("API SKU fetch failed", err);
      }
    }

    if (product) {
      if (product.stock <= 0) {
        notify.alert('sales.notifications.error_title', 'sales.actions.out_of_stock');
      } else {
        addToCart(product);
        notify.success(t('sales.notifications.added_to_cart', { name: product.nombre }));
        setSearch('');
      }
      return true;
    }

    notify.error('sales.notifications.error_title', 'sales.notifications.not_found');
    return false;
  };

  const handleSearchAction = (term) => {
    const queryTerm = term || search;
    if (!queryTerm) return;
    if (term || queryTerm.length > 5) {
      addByBarcode(queryTerm);
      return;
    }
    const match = products.length === 1 ? products[0] : null;
    if (match) {
      if (match.stock <= 0) {
        notify.alert('sales.notifications.error_title', 'sales.actions.out_of_stock');
      } else {
        addToCart(match);
        notify.success(t('sales.notifications.added_to_cart', { name: match.nombre }));
        setSearch('');
      }
    }
  };

  useEffect(() => {
    let buffer = '';
    let lastKeyTime = Date.now();
    const handleGlobalKeyDown = (e) => {
      if (document.activeElement.tagName === 'INPUT' && document.activeElement !== searchInputRef.current) return;
      const now = Date.now();
      if (now - lastKeyTime > 50) buffer = '';
      if (e.key.length === 1) {
        buffer += e.key;
        lastKeyTime = now;
      }
      if (e.key === 'Enter' && buffer.length > 2) {
        addByBarcode(buffer);
        buffer = '';
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [products]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') handleSearchAction();
  };

  const subtotal = cart.reduce((acc, item) => {
    const priceFloat = typeof item.precio === 'number' ? item.precio : parseFloat(String(item.precio).replace('$', '').replace(',', ''));
    return acc + (priceFloat * item.quantity);
  }, 0);

  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  const handleConfirmSale = () => {
    if (cart.length === 0) {
      notify.alert('sales.notifications.warning_title', 'sales.notifications.empty_cart_msg');
      return;
    }
    if (!selectedClientId) {
      notify.alert('sales.notifications.warning_title', 'sales.notifications.client_required_msg');
      return;
    }

    const client = clients?.find(c => c.id === parseInt(selectedClientId));
    if (!client) {
      notify.alert('sales.notifications.error_title', 'sales.notifications.invalid_client');
      return;
    }

    openConfirmModal({
      title: t('sales.confirm.process_sale_title'),
      message: t('sales.confirm.process_sale_msg', { total: total.toFixed(2), client: client.nombre }),
      type: 'info',
      onConfirm: async () => {
        try {
          await processSaleMutation.mutateAsync({
            cliente_id: parseInt(selectedClientId),
            metodo_pago: metodoPago,
            items: cart.map(item => ({
              producto_id: item.id,
              cantidad: item.quantity,
              precio_unitario: typeof item.precio === 'string' ? parseFloat(item.precio.replace('$', '').replace(',', '')) : item.precio
            })),
            subtotal,
            iva: tax,
            total
          });
          setSelectedClientId('');
          setMetodoPago('EFECTIVO');
        } catch (err) {}
      }
    });
  };

  const categories = ['todos', 'alimentos', 'limpieza', 'general'];

  return (
    <div className={`${styles.dbRoot} animate-in fade-in`}>
      <LoadingOverlay isLoading={productsLoading} hasData={products.length > 0} />
      <SyncIndicator isFetching={productsFetching} hasData={products.length > 0} />

      {/* Top Header Section (full width) */}
      <div className={styles.topHeader}>
        <h1 className="ftui-heading">{t('sales.page_title')}</h1>
      </div>

      <div className={styles.mainLayout}>
        {/* Catalog Explorer Area */}
        <main className={styles.mainContent}>
          {/* Combined Search & Toolbar */}
          <div className={styles.headerSection}>
            <div className={styles.headerSearchWrapper}>
              {isScanningMode && (
                <div className={styles.scanActiveMini}>
                  <div className={styles.pulse}></div>
                </div>
              )}
              <div className={styles.searchWrapper}>
                <input
                  ref={searchInputRef}
                  className={styles.searchInput}
                  placeholder={t('sales.search_placeholder')}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                />
                <Search size={18} className={styles.searchIcon} />
              </div>
            </div>

            <div className={styles.headerActions}>
              <span className={styles.productCount}>{products.length} {t('common.items')}</span>
              <button className={styles.filterButton}>
                <SlidersHorizontal size={16} />
                <span>{t('inventory.filters.title')}</span>
              </button>
              <button 
                className={styles.scanButton}
                onClick={() => setIsCameraOpen(true)}
              >
                <Scan size={16} />
                <span>{t('sales.actions.scan')}</span>
              </button>
            </div>
          </div>

          {/* Product Grid (floating on background) */}
          <div className={styles.scrollableGrid}>
            <div className={styles.productGrid}>
              {products.map(product => {
                const isLowStock = product.stock <= (product.stockMinimo || 5);
                const isOutStock = product.stock <= 0;
                const stockPercent = Math.min((product.stock / ((product.stockMinimo || 5) * 3)) * 100, 100);

                return (
                  <div
                    key={product.id}
                    className={`${styles.productCard} ${salesViewMode === 'grid' ? styles.productCardGrid : styles.productCardList}`}
                  >
                    <div className={styles.imageWrapper}>
                      <ProductImage
                        src={product.img}
                        alt={product.nombre}
                        category={product.categoria}
                        className={styles.productImage}
                      />
                      {isOutStock && (
                        <div className={styles.outOfStockOverlay}>
                          <span className={styles.outOfStockBadge}>
                            {t('sales.actions.out_of_stock')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className={styles.cardContent}>
                      <h3 className={styles.cardTitle} title={product.nombre}>{product.nombre}</h3>
                      
                      <div className={styles.cardInfoRow}>
                        <span className={styles.cardSku}>{product.sku}</span>
                        <span className={styles.cardCategory}>{product.categoria}</span>
                      </div>

                      <div className={styles.priceContainer}>
                        <span className={styles.cardPriceVES}>{formatPriceVES(product.precioVES)}</span>
                        <span className={styles.cardPriceUSD}>{formatPrice(product.precio)}</span>
                      </div>
                      
                      <div className={styles.cardFooter}>
                        <div className={styles.stockRow}>
                          <span className={styles.stockLabel}>{t('inventory.stock')}</span>
                          <span className={`${styles.stockValue} ${isLowStock ? styles.lowStockText : ''}`}>
                            {product.stock} <span className={styles.stockUnit}>{t(`inventory.units.${product.unidad || 'und'}`)}</span>
                          </span>
                        </div>
                        <div className={styles.progressBarWrap}>
                          <div 
                            className={`${styles.progressBar} ${isLowStock ? styles.progressBarLow : ''}`}
                            style={{ '--progress': `${stockPercent}%` }}
                          />
                        </div>
                        <button
                          className={styles.btnAddCart}
                          onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                          disabled={isOutStock}
                        >
                          <ShoppingCart size={16} />
                          {t('sales.actions.add_to_cart')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>

        {/* Right Sidebar: Order Detail */}
        <aside className={styles.orderSidebar}>
          <div className={styles.sidebarHeader}>
            <div>
              <h2 className={styles.sidebarTitle}>{t('sales.checkout.title')}</h2>
            </div>
            <button className={styles.moreButton} onClick={clearCart} title={t('sales.checkout.empty_cart_button')}>
              <Trash2 size={20} className={styles.clearCartIcon} />
            </button>
          </div>

          {/* Client Selection */}
          <div className={styles.sidebarControls}>
             <Select
                label={t('sales.checkout.label_client')}
                name="client"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                options={clients.map(c => ({ label: c.nombre, value: c.id }))}
                icon={User}
                className={styles.selectOverride}
              />
              <Select
                label={t('sales.checkout.label_method')}
                name="metodoPago"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                options={[
                  { label: t('common.payment_methods.cash'), value: 'EFECTIVO' },
                  { label: t('common.payment_methods.transfer'), value: 'TRANSFERENCIA' },
                  { label: t('common.payment_methods.credit'), value: 'CRÉDITO' }
                ]}
                icon={CreditCard}
                className={styles.selectOverride}
              />
          </div>

          {/* Order List */}
          <div className={`${styles.orderList} custom-scrollbar`}>
            {cart.length === 0 ? (
              <div className={styles.emptyCartState}>
                <ShoppingCart size={48} className={styles.emptyCartIcon} />
                <p className={styles.emptyCartText}>{t('sales.checkout.empty_cart')}</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className={styles.orderItem}>
                  <div className={styles.itemImage}>
                    <img src={item.img} alt={item.nombre} />
                  </div>
                  <div className={styles.itemInfo}>
                    <div className={styles.itemNameRow}>
                      <h4 className={styles.itemName}>{item.nombre}</h4>
                      <span className={styles.itemPrice}>{formatPrice(item.precio * item.quantity)}</span>
                    </div>
                    <div className={styles.itemControls}>
                      <button className={styles.removeBtn} onClick={() => removeFromCart(item.id)}>
                        {t('common.remove')}
                      </button>
                      <div className={styles.quantityControls}>
                        <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.quantity - 1)}>
                          <Minus size={14} />
                        </button>
                        <span className={styles.qtyVal}>{item.quantity}</span>
                        <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.quantity + 1)}>
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Order Summary */}
          <div className={styles.orderSummary}>
            <div className={styles.summaryRow}>
              <span>{t('sales.checkout.summary.subtotal')}</span>
              <span className={styles.summaryVal}>{formatPrice(subtotal)}</span>
            </div>
            <div className={styles.summaryRow}>
              <span>{t('sales.checkout.summary.tax')} ({t('sales.checkout.summary.tax_rate', { rate: '16%' })})</span>
              <span className={styles.summaryVal}>{formatPrice(tax)}</span>
            </div>
            
            <div className={styles.totalBox}>
              <span className={styles.totalLabel}>{t('sales.checkout.summary.total')}</span>
              <span className={styles.totalAmount}>{formatPrice(total)}</span>
            </div>

            <div className={styles.actionButtons}>
              <button className={`${styles.btnSecondary} ${styles.fullWidth}`} onClick={clearCart}>
                {t('sales.checkout.empty_cart_button')}
              </button>
              <button 
                className={`${styles.btnPrimary} ${styles.fullWidth}`} 
                onClick={handleConfirmSale}
                disabled={cart.length === 0 || !selectedClientId || processSaleMutation.isLoading}
              >
                {processSaleMutation.isLoading ? (
                  <Loader2 className={styles.spin} size={20} />
                ) : (
                  <>
                    <span>{t('sales.checkout.finish_sale')}</span>
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <BarcodeScannerModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScan={addByBarcode}
      />
    </div>
  );
};
