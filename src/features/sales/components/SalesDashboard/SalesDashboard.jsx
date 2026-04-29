import React, { useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search, Trash2, User, CreditCard,
  ShoppingCart, Filter, Camera, X, DollarSign,
  Package, Info, Loader2, ArrowRight, Minus, Plus
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { useTranslation } from 'react-i18next';
import { useInfiniteProductsQuery, fetchProductBySku } from '@/features/inventory/services/useProducts';
import {
  Button,
  Input,
  Select,
  LoadingOverlay
} from '@/components/shared';
import { useNotify } from '@/hooks/useNotify';
import { useClientsQuery } from '@/features/clients/services/useContacts';
import { useProcessSaleMutation } from '../../services/useSales';
import { useMobile } from '@/hooks/useMobile';
import { ProductImage } from '@/features/inventory/components/ProductImage/ProductImage';
import { BarcodeScannerModal } from '@/features/inventory/components/modals';
import { SimpleGrid } from '@/components/shared/SimpleGrid/SimpleGrid';
import styles from './SalesDashboard.module.css';
import clsx from 'clsx';

const ProductCard = React.memo(({ product, cartItem, onAdd, t, bcvRate }) => {
  const isLowStock = product.stock > 0 && product.stock <= (product.stockMin || 5);
  const isOutStock = product.stock <= 0;

  return (
    <div
      className={clsx(styles.productCard, isOutStock && styles.outOfStock)}
    >
      <div className={styles.imageWrapper}>
        <ProductImage
          src={product.img}
          alt={product.nombre}
          category={product.categoria}
          className={styles.productImage}
        />
        {isLowStock && (
          <div className={styles.lowStockBadge}>
            <span>{t('inventory.status.low_stock')}</span>
          </div>
        )}
        {isOutStock && (
          <div className={styles.outOfStockOverlay}>
            <span className={styles.outOfStockBadge}>{t('inventory.status.out_of_stock')}</span>
          </div>
        )}
      </div>

      <div className={styles.cardContent}>
        <h3 className={styles.cardTitle}>{product.nombre}</h3>
        <div className={styles.cardInfoRow}>
          <span className={styles.cardSku}>{product.codigo || product.sku}</span>
          <span className={styles.cardCategory}>{product.categoria}</span>
        </div>

        <div className={styles.priceContainer}>
          <span className={styles.cardPriceVES}>{formatPriceVES(product.precio * bcvRate)}</span>
          <span className={styles.cardPriceUSD}>{formatPrice(product.precio)}</span>
        </div>

        <div className={styles.cardFooter}>
          <div className={styles.stockRow}>
            <span className={styles.stockLabel}>{t('inventory.stock')}</span>
            <span className={clsx(styles.stockValue, isLowStock && styles.lowStockText)}>
              {product.stock} <span className={styles.stockUnit}>{t(`inventory.units.${product.unidad || 'und'}`).includes('inventory.units') ? (product.unidad || 'und') : t(`inventory.units.${product.unidad || 'und'}`)}</span>
            </span>
          </div>
          <div className={styles.progressBarWrap}>
            <div
              className={clsx(styles.progressBar, isLowStock && styles.progressBarLow)}
              style={{ width: `${Math.min((product.stock / (product.stockMin * 2 || 20)) * 100, 100)}%` }}
            />
          </div>
          <button
            className={styles.btnAddCart}
            disabled={isOutStock}
            onClick={(e) => {
              e.stopPropagation();
              onAdd(product);
            }}
          >
            <ShoppingCart size={16} />
            {t('common.actions.add')}
          </button>
        </div>
      </div>
    </div>
  );
});

export const SalesDashboard = () => {
  const cart = useStore(state => state.cart);
  const addToCart = useStore(state => state.addToCart);
  const updateCartQuantity = useStore(state => state.updateCartQuantity);
  const removeFromCart = useStore(state => state.removeFromCart);
  const clearCart = useStore(state => state.clearCart);
  const salesActiveTab = useStore(state => state.salesActiveTab);
  const setSalesActiveTab = useStore(state => state.setSalesActiveTab);
  const openConfirmModal = useStore(state => state.openConfirmModal);
  const isMobileCartOpen = useStore(state => state.isMobileCartOpen);
  const setMobileCartOpen = useStore(state => state.setMobileCartOpen);
  const systemSettings = useStore(state => state.systemSettings);

  const { t } = useTranslation();
  const notify = useNotify();
  const isMobile = useMobile(768);

  const bcvRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const {
    data: productsData,
    isLoading: productsLoading,
    isFetching: productsFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteProductsQuery({
    limit: 24,
    search: search,
    category: salesActiveTab === 'todos' ? '' : salesActiveTab
  });

  const products = useMemo(() => productsData?.pages.flatMap(page => page.data) || [], [productsData]);

  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (productsLoading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    if (node) observer.current.observe(node);
  }, [productsLoading, hasNextPage, fetchNextPage]);

  const { data: clientsData } = useClientsQuery();
  const processSaleMutation = useProcessSaleMutation();
  const clients = Array.isArray(clientsData) ? clientsData : [];

  const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.quantity), 0);
  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  const handleAddToCart = (product) => {
    if (product.stock <= 0) {
      notify.error(t('inventory.status.out_of_stock'));
      return;
    }
    addToCart(product);
    notify.success(t('sales.added_to_cart', { name: product.nombre }));
  };

  const handleScan = async (sku) => {
    try {
      const product = await fetchProductBySku(sku);
      if (product) {
        handleAddToCart(product);
        setIsScannerOpen(false);
      } else {
        notify.error(t('sales.not_found'));
      }
    } catch (error) {
      notify.error(t('common.errors.unexpected'));
    }
  };

  const categories = [
    { id: 'todos', label: t('sales.tabs.all'), icon: '📦' },
    { id: 'Alimentos', label: t('sales.tabs.alimentos'), icon: '🍎' },
    { id: 'Limpieza', label: t('sales.tabs.limpieza'), icon: '🧹' },
    { id: 'General', label: t('sales.tabs.general'), icon: '✨' }
  ];

  const handleConfirmSale = () => {
    if (cart.length === 0) return;
    openConfirmModal({
      title: t('sales.confirm.process_sale_title'),
      message: t('sales.confirm.process_sale_msg', { total: total.toFixed(2) }),
      onConfirm: async () => {
        await processSaleMutation.mutateAsync({
          cliente_id: parseInt(selectedClientId),
          metodo_pago: metodoPago,
          items: cart.map(item => ({ producto_id: item.id, cantidad: item.quantity, precio_unitario: item.precio })),
          subtotal, iva: tax, total
        });
        clearCart();
        setMobileCartOpen(false);
      }
    });
  };

  const CartContent = ({ isMobileView = false }) => (
    <div className={clsx(styles.cartContainer, isMobileView && styles.mobileCartInner)}>
      <div className={styles.sidebarHeader}>
        <h2 className={styles.sidebarTitle}>{t('sales.checkout.title')}</h2>
        <div className="flex gap-2">
          {isMobileView && (
            <button className={styles.mobileCloseBtn} onClick={() => setMobileCartOpen(false)}>
              <X size={24} />
            </button>
          )}
          {!isMobileView && (
            <button className={styles.moreButton} onClick={clearCart}>
              <Trash2 size={20} className={styles.clearCartIcon} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.sidebarControls}>
        <div className={styles.selectOverride}>
          <Select
            label={t('sales.checkout.label_client')}
            name="client"
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            options={clients.map(c => ({ label: c.nombre, value: c.id }))}
            icon={User}
          />
        </div>
        <div className={styles.selectOverride}>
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
          />
        </div>
      </div>

      <div className={styles.orderList}>
        {cart.length === 0 ? (
          <div className={styles.emptyCartState}>
            <ShoppingCart size={48} className={styles.emptyCartIcon} />
            <p className={styles.emptyCartText}>{t('sales.checkout.empty_cart')}</p>
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.id} className={styles.orderItem}>
              <div className={styles.itemInfo}>
                <h4 className={styles.itemName}>{item.nombre}</h4>
                <div className={styles.itemControls}>
                  <div className={styles.quantityControls}>
                    <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.quantity - 1)}><Minus size={12} /></button>
                    <span className={styles.qtyVal}>{item.quantity}</span>
                    <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.quantity + 1)}><Plus size={12} /></button>
                  </div>
                  <button className={styles.removeBtn} onClick={() => removeFromCart(item.id)}>{t('common.remove')}</button>
                </div>
              </div>
              <span className={styles.itemPrice}>{formatPrice(item.precio * item.quantity)}</span>
            </div>
          ))
        )}
      </div>

      <div className={styles.orderSummary}>
        <div className={styles.summaryRow}>
          <span>{t('sales.checkout.summary.subtotal')}</span>
          <span className={styles.summaryVal}>{formatPrice(subtotal)}</span>
        </div>

        <div className={styles.summaryRow}>
          <span>Tasa BCV</span>
          <span className={styles.summaryVal}>{formatPrice(bcvRate)}</span>
        </div>
        <div className={styles.totalBox}>
          <div className="flex flex-col">
            <span className={styles.totalLabel}>{t('sales.checkout.summary.total')}</span>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>{formatPriceVES(total * bcvRate)}</span>
          </div>
          <span className={styles.totalAmount}>{formatPrice(total)}</span>
        </div>
        <Button
          fullWidth
          onClick={handleConfirmSale}
          disabled={cart.length === 0 || !selectedClientId || processSaleMutation.isLoading}
        >
          {processSaleMutation.isLoading ? <Loader2 className="animate-spin" /> : t('sales.checkout.finish_sale')}
        </Button>
      </div>
    </div>
  );

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <div className={clsx(styles.dbRoot, styles.animateIn)}>
      <LoadingOverlay isLoading={productsLoading && !products.length} />

      <div className={styles.mainLayout}>
        <main className={styles.mainContent}>
          <div className={styles.headerInfo}>
            <h1 className="ftui-heading">{t('sales.catalog.title')}</h1>
            <p className={styles.subtitle}>{products.length} {t('sales.catalog.products_available')}</p>
          </div>

          <div className={styles.headerActions}>
            <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
              <Search className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder={t('inventory.search_placeholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
              />
              {(isSearchFocused || search) && (
                <button className={styles.clearSearchBtn} onClick={() => { setSearch(''); setIsSearchFocused(false); }}>
                  <X size={16} />
                </button>
              )}
            </div>
            {!isSearchFocused && (
              <div className={styles.actionShortcuts}>
                <button
                  className={clsx(styles.iconActionBtn, isScannerOpen && styles.activeAction)}
                  onClick={() => setIsScannerOpen(true)}
                  title={t('common.actions.scan')}
                >
                  <Camera size={20} />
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
              {categories.map(cat => (
                <button
                  key={cat.id}
                  className={clsx(styles.filterChip, salesActiveTab === cat.id && styles.activeChip)}
                  onClick={() => setSalesActiveTab(cat.id)}
                >
                  <span className={styles.chipIcon}>{cat.icon}</span>
                  {cat.label}
                </button>
              ))}
            </div>
          )}

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <div style={{ flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
              <SimpleGrid
                items={products}
                renderItem={(product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartItem={cart.find(i => i.id === product.id)}
                    onAdd={handleAddToCart}
                    t={t}
                    bcvRate={bcvRate}
                  />
                )}
                isLoading={productsLoading}
                isFetchingNextPage={isFetchingNextPage}
              />
            </div>
          </div>
        </main>

        {!isMobile && (
          <aside className={styles.orderSidebar}>
            <CartContent />
          </aside>
        )}
      </div>

      {isMobileCartOpen && createPortal(
        <div className={styles.mobileCartOverlay} onClick={() => setMobileCartOpen(false)}>
          <div className={styles.mobileCartContent} onClick={e => e.stopPropagation()}>
            <div className={styles.mobileGrabHandle} />
            <CartContent isMobileView />
          </div>
        </div>,
        document.body
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleScan}
      />
    </div>
  );
};
