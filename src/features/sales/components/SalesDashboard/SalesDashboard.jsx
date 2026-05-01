import React, { useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ShoppingCart, Filter, Camera, X, DollarSign,
  Package, Info, Loader2, ArrowRight, Minus, Plus,
  FileText, ChevronRight, ShoppingBag, Trash2, User,
  CreditCard, Search, CheckCircle2, Printer, Clock, Wallet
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
  const [saleStatus, setSaleStatus] = useState('idle'); // 'idle' | 'processing' | 'success'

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

  const handleConfirmSale = async () => {
    if (cart.length === 0 || !selectedClientId) return;

    setSaleStatus('processing');

    try {
      await processSaleMutation.mutateAsync({
        cliente_id: parseInt(selectedClientId),
        metodo_pago: metodoPago,
        items: cart.map(item => ({ producto_id: item.id, cantidad: item.quantity, precio_unitario: item.precio })),
        subtotal, iva: tax, total
      });

      setSaleStatus('success');

      // Clear cart and reset status after a delay
      setTimeout(() => {
        clearCart();
        setSaleStatus('idle');
        setMobileCartOpen(false);
      }, 2500);

    } catch (error) {
      setSaleStatus('idle');
      notify.error(t('common.errors.unexpected'));
    }
  };

  const CartContent = ({ isMobileView = false }) => (
    <div className={clsx(styles.newCartContainer, isMobileView && styles.mobileCartInner)}>
      {/* === HEADER === */}
      <div className={styles.newHeader}>
        <div className={styles.newHeaderTitle}>
          <FileText size={22} strokeWidth={2} />
          <span>{t('sales.checkout.title')}</span>
        </div>
        <div className="flex gap-2">
          {isMobileView && (
            <button className={styles.mobileCloseBtn} onClick={() => setMobileCartOpen(false)}>
              <X size={24} />
            </button>
          )}
          <button
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all active:scale-90 group"
            onClick={clearCart}
          >
            <Trash2 size={20} className="group-hover:rotate-12 transition-transform" />
          </button>
        </div>
      </div>

      {/* CLIENT & PAYMENT - Fixed, no scroll */}
      <div className={styles.clientPaymentSection}>
        <div className={styles.dataCard}>
          {/* Client Selection */}
          <div
            className={styles.dataItem}
            onClick={() => {/* Trigger client selection logic if needed */ }}
          >
            <div className={styles.iconBox}>
              <User size={22} strokeWidth={2.5} />
            </div>
            <div className="ml-4 flex-1">
              <span className="block text-xs font-medium text-gray-500 mb-0.5">{t('sales.checkout.label_client')}</span>
              <span className="block font-medium text-gray-900 text-sm">
                {selectedClientId ? clients.find(c => c.id == selectedClientId)?.nombre : t('common.actions.select')}
              </span>
            </div>
            <div className="relative">
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full"
              >
                <option value="">{t('sales.checkout.customer_guest')}</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
              <ChevronRight size={20} className="text-gray-300" />
            </div>
          </div>

          <div className="mx-4 my-1 border-t border-gray-50"></div>

          {/* Payment Method */}
          <div className={styles.dataItem}>
            <div className={styles.iconBox}>
              <CreditCard size={22} strokeWidth={2.5} />
            </div>
            <div className="ml-4 flex-1">
              <span className="block text-xs font-medium text-gray-500 mb-0.5">{t('sales.checkout.label_method')}</span>
              <span className="block font-medium text-gray-900 text-sm">
                {metodoPago === 'EFECTIVO' ? t('sales.checkout.payment_methods.cash') :
                  metodoPago === 'TRANSFERENCIA' ? t('sales.checkout.payment_methods.transfer') :
                    t('sales.checkout.payment_methods.credit')}
              </span>
            </div>
            <div className="relative">
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full"
              >
                <option value="EFECTIVO">{t('sales.checkout.payment_methods.cash')}</option>
                <option value="TRANSFERENCIA">{t('sales.checkout.payment_methods.transfer')}</option>
                <option value="CRÉDITO">{t('sales.checkout.payment_methods.credit')}</option>
              </select>
              <ChevronRight size={20} className="text-gray-300" />
            </div>
          </div>
        </div>
      </div>

      {/* CART PRODUCTS - Scrollable */}
      <div className={styles.cartProductsSection}>
        <div className={styles.productCardNew}>
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-gray-100">
            <ShoppingBag size={18} className="text-gray-800" strokeWidth={2.5} />
            <span className="font-medium text-sm text-gray-800">{t('sales.checkout.products_in_cart')}</span>
          </div>

          <div className="space-y-4">
            {cart.length === 0 ? (
              <div className={styles.emptyCartWrapper}>
                <ShoppingCart size={40} className="mb-2" />
                <p className="text-sm">{t('sales.checkout.empty_cart')}</p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="flex gap-4">
                  <div className={styles.productIconBox}>
                    <span>{item.categoria === 'Alimentos' ? '🌽' : item.categoria === 'Limpieza' ? '🧹' : '✨'}</span>
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900 text-[15px]">{item.nombre}</h3>
                      <span className="text-xs text-gray-500 mt-1 inline-block">{item.sku || item.codigo}</span>
                    </div>

                    <div className="flex justify-between items-end mt-2">
                      <span className="font-bold text-lg text-gray-900">{formatPrice(item.precio)}</span>

                      <div className={styles.qtyControlsNew}>
                        <button
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className={styles.qtyBtnNew}
                        >
                          <Minus size={16} strokeWidth={3} />
                        </button>
                        <span className="w-8 text-center font-medium text-gray-900 text-sm">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          className={styles.qtyBtnNew}
                        >
                          <Plus size={16} strokeWidth={3} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* === BOTTOM ACTION BAR === */}
      <div className={styles.bottomBarNew}>
        <div className="space-y-2 mb-4">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 font-medium">{t('sales.checkout.summary.subtotal')}</span>
            <span className="text-gray-900 font-bold">{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 font-medium">{t('sales.checkout.summary.bcv_rate')}</span>
            <span className="text-gray-900 font-bold">Bs. {bcvRate.toFixed(2)}</span>
          </div>
        </div>

        <div className="h-px w-full bg-gray-100 mb-4"></div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="block text-xs font-medium text-gray-500 mb-0.5">{t('sales.checkout.summary.total')}</span>
            <div className="flex items-baseline gap-1">
              <span className={clsx("text-xl font-bold", styles.textGradient)}>$</span>
              <span className={clsx("text-3xl font-bold", styles.textGradient)}>
                {total.toFixed(2)}
              </span>
            </div>
            <span className="block text-xs font-medium text-gray-500 mt-1">Bs. {(total * bcvRate).toFixed(2)}</span>
          </div>

          <button
            onClick={handleConfirmSale}
            disabled={cart.length === 0 || !selectedClientId || saleStatus !== 'idle'}
            className={styles.btnFinalizar}
          >
            {t('sales.checkout.finish_sale')}
            <ArrowRight size={18} strokeWidth={2.5} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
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

      {/* === STATUS MODAL OVERLAY === */}
      {saleStatus !== 'idle' && (
        <div className={clsx(styles.statusModalOverlay, saleStatus !== 'idle' ? 'opacity-100' : 'opacity-0')}>
          <div className={clsx(styles.statusModalContent, saleStatus !== 'idle' ? 'scale-100' : 'scale-95')}>

            {/* Processing State */}
            {saleStatus === 'processing' && (
              <div className="flex flex-col items-center">
                <div className="relative w-24 h-24 mb-4 flex items-center justify-center">
                  {/* Animated POS Machine simulation */}
                  <div className="absolute bottom-[30px] w-12 h-14 overflow-hidden flex items-end justify-center z-0">
                    <div className={clsx(styles.animatePrint, "bg-white border-x-2 border-t-2 border-gray-200 rounded-t-lg p-1.5 w-10 flex justify-center shadow-sm")}>
                      <FileText size={20} className="text-[#FF5722]" strokeWidth={2.5} />
                    </div>
                  </div>
                  <div className="absolute bottom-0 w-16 h-10 bg-gray-800 rounded-xl flex flex-col items-center pt-1.5 z-10 shadow-lg border-b-4 border-gray-900">
                    <div className="w-10 h-1.5 bg-black rounded-full mb-2 shadow-inner"></div>
                    <div className="flex gap-1.5">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '200ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '400ms' }}></div>
                    </div>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('sales.checkout.status.processing')}</h3>
                <p className="text-sm font-medium text-gray-500 text-center">{t('sales.checkout.status.processing_subtitle')}</p>
              </div>
            )}

            {/* Success State */}
            {saleStatus === 'success' && (
              <div className="flex flex-col items-center animate-success-pop">
                <div className={clsx(styles.animateSuccessPop, "flex items-center justify-center w-24 h-24 mb-6 bg-green-100 rounded-full")}>
                  <svg className="w-14 h-14 text-green-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                    <circle className={styles.checkmarkCircle} cx="26" cy="26" r="24" fill="none" stroke="currentColor" strokeWidth="3" />
                    <path className={styles.checkmarkCheck} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" d="M15 27l7 7 15-15" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('sales.checkout.status.success')}</h3>
                <p className="text-sm font-medium text-gray-500 text-center">{t('sales.checkout.status.success_subtitle')}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
