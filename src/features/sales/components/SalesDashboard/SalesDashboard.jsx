import React, { useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ShoppingCart, Filter, Camera, X, DollarSign,
  Package, Info, Loader2, ArrowRight, Minus, Plus,
  FileText, ChevronRight, ShoppingBag, Trash2, User, Activity,
  CreditCard, Search, CheckCircle2, Printer, Clock, Wallet, Check
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { useTranslation } from 'react-i18next';
import { useInfiniteProductsQuery, fetchProductBySku } from '@/features/inventory/services/useProducts';
import {
  Button,
  Input,
  Select,
  LoadingOverlay,
  StatsBar
} from '@/components/shared';
import { useDashboardStatsQuery } from '@/features/reports/services/useReports';
import { useNotify } from '@/hooks/useNotify';
import { useClientsQuery } from '@/features/clients/services/useContacts';
import { useProcessSaleMutation } from '../../services/useSales';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import { ProductImage } from '@/features/inventory/components/ProductImage/ProductImage';
import { BarcodeScannerModal } from '@/features/inventory/components/modals';
import { SimpleGrid } from '@/components/shared/SimpleGrid/SimpleGrid';
import { SaleTicketModal } from '../modals/SaleTicketModal/SaleTicketModal';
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
              style={{ '--progress': `${Math.min((product.stock / (product.stockMin * 2 || 20)) * 100, 100)}%` }}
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
  const [isScrolled, viewportRef] = useScrollThreshold(100);

  const bcvRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [saleStatus, setSaleStatus] = useState('idle'); // 'idle' | 'processing' | 'success'
  const [lastSale, setLastSale] = useState(null);
  const { data: statsData } = useDashboardStatsQuery();
  const [isTicketOpen, setIsTicketOpen] = useState(false);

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

  const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  const handleAddToCart = (product) => {
    if (product.stock <= 0) {
      notify.error(t('inventory.status.out_of_stock'));
      return;
    }
    addToCart(product);
    notify.success(t('sales.notifications.added_to_cart', { name: product.nombre }));
  };

  const handleScan = async (sku) => {
    try {
      const product = await fetchProductBySku(sku);
      if (product) {
        handleAddToCart(product);
        setIsScannerOpen(false);
      } else {
        notify.error(t('sales.notifications.not_found'));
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

  const handleConfirmSale = async () => {
    if (cart.length === 0 || !selectedClientId) return;

    setSaleStatus('processing');

    try {
      const result = await processSaleMutation.mutateAsync({
        clientId: parseInt(selectedClientId),
        metodoPago: metodoPago,
        cart: cart.map(item => ({
          id: item.id,
          quantity: item.cantidad,
          precio: item.precio
        })),
        total
      });

      setLastSale(result);
      setSaleStatus('success');

      // Clear cart
      clearCart();
      setMobileCartOpen(false);

    } catch (error) {
      setSaleStatus('idle');
      notify.error(t('common.errors.unexpected'));
    }
  };

  const paymentMethods = [
    { id: 'EFECTIVO', name: t('sales.checkout.payment_methods.cash') },
    { id: 'TRANSFERENCIA', name: t('sales.checkout.payment_methods.transfer') },
    { id: 'CRÉDITO', name: t('sales.checkout.payment_methods.credit') }
  ];

  const CartContent = ({ isMobileView = false }) => (
    <div className={clsx(styles.newCartContainer, isMobileView && styles.mobileCartInner)}>
      {/* === HEADER === */}
      <div className={styles.newHeader}>
        <div className={styles.newHeaderTitle}>
          <FileText size={22} strokeWidth={2} />
          <span>{t('sales.checkout.title')}</span>
        </div>
        <div className={styles.flexGap2}>
          {isMobileView && (
            <button className={styles.mobileCloseBtn} onClick={() => setMobileCartOpen(false)}>
              <X size={24} />
            </button>
          )}
          <button
            className={`${styles.p2} ${styles.textGray400} ${styles.hoverTextRed500} ${styles.hoverBgRed50} ${styles.roundedFull} ${styles.transitionAll}`}
            onClick={clearCart}
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {/* === TOP SELECTION AREA (Fixed) === */}
      <div className={styles.clientPaymentSection}>
        <div className={styles.spaceY2}>
          {/* Cliente Select */}
          <Select
            label={t('sales.checkout.client')}
            icon={User}
            options={clients.map(c => ({ value: c.id, label: c.nombre }))}
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            placeholder={t('sales.checkout.select_client')}
            className={styles.fullWidthSelect}
          />

          {/* Método de Pago Select */}
          <Select
            label={t('sales.checkout.payment_method')}
            icon={CreditCard}
            options={paymentMethods.map(m => ({ value: m.id, label: m.name }))}
            value={metodoPago}
            onChange={(e) => setMetodoPago(e.target.value)}
            className={styles.fullWidthSelect}
          />
        </div>
      </div>

      {/* === CONTENT AREA (Scrollable Products) === */}
      <div className={styles.cartScrollArea}>
        {cart.length === 0 ? (
          <div className={styles.emptyCartWrapper}>
            <ShoppingBag size={48} strokeWidth={1} />
            <p className={styles.textGray500}>{t('sales.checkout.empty_cart')}</p>
          </div>
        ) : (
          <div className={styles.cartProductsSection}>
            <div className={`${styles.itemsCenter} ${styles.gap2} ${styles.mb4}`}>
              <ShoppingBag size={16} className={styles.textGray400} />
              <span className={`${styles.textXs} ${styles.fontBold} ${styles.textGray500} ${styles.uppercase} ${styles.trackingWider}`}>
                {t('sales.checkout.products_in_cart')}
              </span>
            </div>

            <div className={styles.spaceY4}>
              {cart.map((item) => (
                <div key={item.id} className={`${styles.itemsCenter} ${styles.gap3}`}>
                  <div className={styles.productIconBox}>
                    ✨
                  </div>
                  <div className={styles.flex1}>
                    <div className={styles.justifyBetween}>
                      <span className={`${styles.textSm} ${styles.fontMedium} ${styles.textGray900}`}>
                        {item.nombre}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className={styles.textGray400}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className={`${styles.justifyBetween} ${styles.mt1}`}>
                      <span className={`${styles.textSm} ${styles.fontBold} ${styles.textGray900}`}>
                        {formatPriceVES(item.precio * item.cantidad * bcvRate)}
                      </span>
                      <div className={styles.qtyControlsSmall}>
                        <button
                          onClick={() => updateCartQuantity(item.id, item.cantidad - 1)}
                          className={styles.qtyBtnSmall}
                        >
                          <Minus size={12} />
                        </button>
                        <span className={styles.qtyValSmall}>{item.cantidad}</span>
                        <button
                          onClick={() => updateCartQuantity(item.id, item.cantidad + 1)}
                          className={styles.qtyBtnSmall}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* === BOTTOM BAR (Fixed) === */}
      <div className={styles.bottomBarNew}>
        <div className={`${styles.spaceY2} ${styles.mb4}`}>
          <div className={styles.justifyBetween}>
            <span className={styles.textGray500}>{t('sales.checkout.summary.subtotal')}</span>
            <span className={`${styles.textGray900} ${styles.fontBold}`}>{formatPriceVES(subtotal * bcvRate)}</span>
          </div>
          <div className={styles.justifyBetween}>
            <span className={styles.textGray500}>IVA (16%)</span>
            <span className={`${styles.textGray900} ${styles.fontBold}`}>{formatPriceVES(subtotal * 0.16 * bcvRate)}</span>
          </div>
          <div className={styles.justifyBetween}>
            <span className={styles.textGray500}>{t('sales.checkout.summary.bcv_rate')}</span>
            <span className={`${styles.textGray900} ${styles.fontBold}`}>Bs. {bcvRate.toFixed(2)}</span>
          </div>
        </div>

        <div className={`${styles.hPx} ${styles.wFull} ${styles.bgGray100} ${styles.mb4}`}></div>

        <div className={`${styles.itemsCenter} ${styles.justifyBetween} ${styles.gap4}`}>
          <div>
            <span className={`${styles.block} ${styles.textXs} ${styles.fontMedium} ${styles.textGray500} ${styles.mb05}`}>
              {t('sales.checkout.summary.total')}
            </span>
            <div className={`${styles.itemsBaseline} ${styles.gap1}`}>
              <span className={clsx("text-2xl font-bold", styles.textGradient)}>
                {formatPriceVES(total * bcvRate)}
              </span>
            </div>
          </div>

          <button
            onClick={handleConfirmSale}
            disabled={cart.length === 0 || !selectedClientId || saleStatus !== 'idle'}
            className={styles.btnFinalizar}
          >
            {t('sales.checkout.finish_sale')}
            <ArrowRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );


  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <>
      <div className={clsx(styles.dbRoot, styles.animateIn)}>
        <LoadingOverlay isLoading={productsLoading && !products.length} />

        <div className={styles.mainLayout}>
          <main className={styles.mainContent}>
            <div className={styles.headerInfo}>
              <h1 className="ftui-heading">{t('sales.catalog.title')}</h1>
            </div>

            <StatsBar 
              stats={[
                { 
                  label: t('dashboard.today_sales'), 
                  value: formatPrice(statsData?.todayRevenue || 0), 
                  icon: <DollarSign size={18} />,
                  color: 'success'
                },
                { 
                  label: t('sales.checkout.summary.bcv_rate'), 
                  value: `Bs. ${bcvRate.toFixed(2)}`, 
                  icon: <Activity size={18} />,
                  color: 'info'
                },
                { 
                  label: t('sales.checkout.products_in_cart'), 
                  value: cart.length, 
                  icon: <ShoppingCart size={18} />,
                  color: cart.length > 0 ? 'warning' : 'info'
                },
                { 
                  label: t('common.labels.avg_ticket'), 
                  value: formatPrice(statsData?.avgTicket || 0), 
                  icon: <FileText size={18} />,
                  color: 'info'
                }
              ]}
            />

            <div className={styles.headerActions}>
              <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
                <Search className={styles.searchIcon} size={18} />
                <input
                  type="text"
                  placeholder={t('sales.catalog.search_placeholder') || "Buscar productos..."}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                />
                {(isSearchFocused || search) && (
                  <button 
                    className={styles.clearSearchBtn} 
                    onClick={() => { setSearch(''); setIsSearchFocused(false); }}
                  >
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
                  {isMobile && (
                    <button
                      className={clsx(styles.iconActionBtn, isMobileCartOpen && styles.activeAction)}
                      onClick={() => setMobileCartOpen(true)}
                      title={t('sales.checkout.title')}
                    >
                      <div className={styles.cartIconWrapper}>
                        <ShoppingCart size={20} />
                        {cart.length > 0 && <span className={styles.cartBadge}>{cart.length}</span>}
                      </div>
                    </button>
                  )}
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

            <div className={styles.gridWrapper}>
              <div className={styles.gridContainer}>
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
                  hasNextPage={hasNextPage}
                  fetchNextPage={fetchNextPage}
                  isFetchingNextPage={isFetchingNextPage}
                  mobileTwoColumns={true}
                  viewportRef={viewportRef}
                />
              </div>
            </div>
          </main>

          {!isMobile && (
            <aside className={styles.billingCol}>
              <CartContent />
            </aside>
          )}
        </div>
      </div>

      {isMobile && isMobileCartOpen && createPortal(
        <div className={styles.mobileCartOverlay} onClick={() => setMobileCartOpen(false)}>
          <div className={styles.mobileCartContent} onClick={e => e.stopPropagation()}>
            <div className={styles.mobileGrabHandle} />
            <CartContent isMobileView={true} />
          </div>
        </div>,
        document.body
      )}

      {/* Floating Cart FAB for Mobile - Only visible when scrolling to avoid redundancy */}
      {isMobile && cart.length > 0 && isScrolled && createPortal(
        <button
          className={styles.floatingCartFab}
          onClick={() => setMobileCartOpen(true)}
          aria-label="Abrir Carrito"
        >
          <div className={styles.fabIconWrapper}>
            <ShoppingBag size={24} />
            <span className={styles.fabBadge}>{cart.length}</span>
          </div>
          <span className={styles.fabText}>Ver Carrito</span>
        </button>,
        document.body
      )}

      <SaleTicketModal
        isOpen={isTicketOpen}
        onClose={() => setIsTicketOpen(false)}
        sale={lastSale}
      />

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleScan}
      />

      {/* === STATUS MODAL OVERLAY === */}
      {saleStatus !== 'idle' && createPortal(
        <div className={clsx(styles.statusModalOverlay, styles.statusModalOverlayVisible)}>
          <div className={clsx(styles.statusModalContent, saleStatus === 'success' && styles.animateSuccessPop)}>

            {/* Processing State */}
            {saleStatus === 'processing' && (
              <>
                <div className={styles.loadingSpinner} />
                <h3 className={styles.statusTitle}>{t('sales.checkout.status.processing')}</h3>
                <p className={styles.statusDescription}>{t('sales.checkout.status.processing_subtitle')}</p>
              </>
            )}

            {/* Success State */}
            {saleStatus === 'success' && (
              <>
                <div className={styles.checkmarkWrapper}>
                  <CheckCircle2 className={styles.checkmark} />
                </div>
                <h2 className={styles.statusTitle}>¡Venta Exitosa!</h2>
                <p className={styles.statusDescription}>
                  La operación se ha completado correctamente.
                  <span className={styles.ticketId}>Ticket #{lastSale?.id}</span>
                </p>

                <div className={styles.successActions}>
                  <button
                    className={clsx(styles.actionButton, styles.primaryAction)}
                    onClick={() => setIsTicketOpen(true)}
                  >
                    <Printer size={18} style={{ marginRight: '8px' }} />
                    {t('sales.view_ticket', 'Ver Ticket')}
                  </button>
                  <button
                    className={clsx(styles.actionButton, styles.secondaryAction)}
                    onClick={() => {
                      setSaleStatus('idle');
                      setLastSale(null);
                    }}
                  >
                    {t('sales.new_sale', 'Nueva Venta')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
