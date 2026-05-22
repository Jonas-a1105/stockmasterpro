import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Camera, X, FileText, ArrowRight, Minus, Plus,
  ShoppingBag, Trash2, User, CreditCard, Search, CheckCircle2, Printer, Eye, Clock, Wallet, Filter,
  Pause, Play, Maximize, Minimize, MessageCircle, Wifi
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPriceVES } from '@/utils/formatters';
import { useTranslation } from 'react-i18next';
import { useInfiniteProductsQuery, fetchProductBySku } from '@/features/inventory/services/useProducts';
import {
  Button,
  Select,
  LoadingOverlay,
  SimpleGrid
} from '@/components/shared';
import { useNotify } from '@/hooks/useNotify';
import { useClientsQuery } from '@/features/clients/services/useContacts';
import { useProcessSaleMutation, usePendingSalesQuery, useDeleteSaleMutation } from '../../services/useSales';
import { useMobile } from '@/hooks/useMobile';
import { useScrollThreshold } from '@/hooks/useScrollThreshold';
import { ProductImage } from '@/features/inventory/components/ProductImage/ProductImage';
import { BarcodeScannerModal } from '@/features/inventory/components/modals/BarcodeScannerModal/BarcodeScannerModal';
import { SaleTicketModal } from '../modals/SaleTicketModal/SaleTicketModal';
import { MixedPaymentModal } from '../modals/MixedPaymentModal/MixedPaymentModal';
import { AirDropModal } from '../modals/AirDropModal/AirDropModal';
import { ProductRecommendations } from '../ProductRecommendations/ProductRecommendations';
import styles from './SalesDashboard.module.css';
import clsx from 'clsx';

interface CartItem {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

interface Product {
  id: number;
  nombre: string;
  sku?: string;
  codigo?: string;
  categoria: string;
  img?: string;
  precio: number;
  stock: number;
  stockMin?: number;
  unidad?: string;
  hasExpiringBatch?: boolean;
}

interface CartContentProps {
  isMobileView?: boolean;
  t: (key: string) => string;
  cart: CartItem[];
  clients: Array<{ id: number; nombre: string }>;
  selectedClientId: string;
  setSelectedClientId: (id: string) => void;
  metodoPago: string;
  setMetodoPago: (method: string) => void;
  paymentMethods: Array<{ id: string; name: string }>;
  clearCart: () => void;
  removeFromCart: (id: number) => void;
  updateCartQuantity: (id: number, quantity: number) => void;
  handleConfirmSale: () => void;
  subtotal: number;
  total: number;
  taxRate: number;
  bcvRate: number;
  saleStatus: string;
  setMobileCartOpen: (open: boolean) => void;
  onHoldSale: () => void;
  onAirDrop: () => void;
  allProducts: Product[];
  onAdd: (product: Product) => void;
}

const ProductCard = React.memo(({ product, cartItem, onAdd, onView, t, bcvRate }: {
  product: Product;
  cartItem?: CartItem;
  onAdd: (product: Product) => void;
  onView: (product: Product) => void;
  t: (key: string) => string;
  bcvRate: number;
}) => {
  const isLowStock = product.stock > 0 && product.stock <= (product.stockMin || 5);
  const isOutStock = product.stock <= 0;
  const isExpiring = product.hasExpiringBatch;

  return (
    <div className={clsx(styles.productCard, isOutStock && styles.outOfStock)}>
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
        {isExpiring && (
          <div className={styles.expiringBadge}>
            <Clock size={12} />
            <span>Vence Pronto</span>
          </div>
        )}
        {isOutStock && (
          <div className={styles.outOfStockOverlay}>
            <span className={styles.outOfStockBadge}>{t('inventory.status.out_of_stock')}</span>
          </div>
        )}
        <button 
          className={styles.viewBtn} 
          onClick={(e) => { e.stopPropagation(); onView(product); }}
          title={t('common.actions.view')}
        >
          <Eye size={18} />
        </button>
      </div>

      <div className={styles.cardContent}>
        <div className={styles.cardInfoRow}>
          <span className={styles.cardSku}>{product.sku || product.codigo}</span>
          <span className={styles.cardCategory}>{product.categoria}</span>
        </div>

        <h3 className={styles.cardTitle}>{product.nombre}</h3>

        <div className={styles.priceContainer}>
          <span className={styles.cardPriceUSD}>{formatPriceVES(product.precio / bcvRate)}</span>
          <span className={styles.cardPriceVES}>{formatPriceVES(product.precio)}</span>
        </div>

        <div className={styles.stockRow}>
          <span className={styles.stockLabel}>{t('sales.list.stock', 'Stock')}:</span>
          <span className={clsx(styles.stockValue, isLowStock && styles.textAmber600)}>
            {product.stock} {product.unidad || 'und'}
          </span>
        </div>

        <button
          className={clsx(styles.btnAddCart, cartItem && styles.activeAddCart)}
          onClick={() => !isOutStock && onAdd(product)}
          disabled={isOutStock}
        >
          {cartItem ? (
            <>
              <CheckCircle2 size={16} strokeWidth={3} />
              <span>{cartItem.cantidad} {t('sales.actions.add', 'Agregar')}</span>
            </>
          ) : (
            <>
              <Plus size={16} />
              <span>{t('sales.actions.add_to_cart', 'Al Carrito')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
});

const CartContent = ({
  isMobileView = false,
  t,
  cart,
  clients = [],
  selectedClientId,
  setSelectedClientId,
  metodoPago,
  setMetodoPago,
  paymentMethods,
  clearCart,
  removeFromCart,
  updateCartQuantity,
  handleConfirmSale,
  subtotal,
  total,
  taxRate,
  bcvRate,
  saleStatus,
  setMobileCartOpen,
  onHoldSale,
  onAirDrop,
  allProducts,
  onAdd
}: CartContentProps) => (
  <div className={clsx(styles.newCartContainer, isMobileView && styles.mobileCartInner)}>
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
          className={clsx(styles.p2, styles.textGray400, styles.hoverTextAmber500, styles.roundedFull, styles.transitionAll)}
          onClick={onHoldSale}
          disabled={cart.length === 0}
          title="Pausar Venta"
        >
          <Pause size={20} />
        </button>
        <button
          className={clsx(styles.p2, styles.textGray400, styles.hoverTextRed500, styles.roundedFull, styles.transitionAll)}
          onClick={clearCart}
          title={t('sales.confirm.empty_cart_title')}
        >
          <Trash2 size={20} />
        </button>
      </div>
    </div>

    <div className={styles.clientPaymentSection}>
      <div className={styles.spaceY2}>
        <Select
          label={t('sales.checkout.client')}
          icon={User}
          options={clients.map(c => ({ value: String(c.id), label: c.nombre }))}
          value={selectedClientId || ''}
          onChange={(e) => setSelectedClientId(e.target.value)}
          placeholder={t('sales.checkout.select_client')}
          className={styles.fullWidthSelect}
        />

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

    <div className={styles.cartScrollArea}>
      {cart.length === 0 ? (
        <div className={styles.emptyCartWrapper}>
          <ShoppingBag size={48} strokeWidth={1} />
          <p className={styles.textGray500}>{t('sales.checkout.empty_cart')}</p>
        </div>
      ) : (
        <div className={styles.cartProductsSection}>
          <div className={clsx(styles.itemsCenter, styles.gap2, styles.mb4)}>
            <ShoppingBag size={16} className={styles.textGray400} />
            <span className={clsx(styles.textXs, styles.fontBold, styles.textGray500, styles.uppercase, styles.trackingWider)}>
              {t('sales.checkout.products_in_cart')}
            </span>
          </div>

          <div className={styles.spaceY4}>
            {cart.map((item) => (
              <div key={item.id} className={clsx(styles.itemsCenter, styles.gap3)}>
                <div className={styles.productIconBox}>✨</div>
                <div className={styles.flex1}>
                  <div className={styles.justifyBetween}>
                    <span className={clsx(styles.textSm, styles.fontMedium, styles.textGray900)}>
                      {item.nombre}
                    </span>
                    <button onClick={() => removeFromCart(item.id)} className={styles.textGray400}>
                      <X size={14} />
                    </button>
                  </div>
                  <div className={clsx(styles.justifyBetween, styles.mt1)}>
                    <span className={clsx(styles.textSm, styles.fontBold, styles.textGray900)}>
                      {formatPriceVES(item.precio * item.cantidad)}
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
      <ProductRecommendations 
        cart={cart}
        allProducts={allProducts}
        onAdd={onAdd}
        bcvRate={bcvRate}
      />
    </div>

    <div className={styles.bottomBarNew}>
      <div className={clsx(styles.spaceY2, styles.mb4)}>
        <div className={styles.justifyBetween}>
          <span className={styles.textGray500}>{t('sales.checkout.summary.subtotal')}</span>
          <span className={clsx(styles.textGray900, styles.fontBold)}>{formatPriceVES(subtotal)}</span>
        </div>
        <div className={styles.justifyBetween}>
          <span className={styles.textGray500}>{t('sales.checkout.summary.tax')} ({taxRate}%)</span>
          <span className={clsx(styles.textGray900, styles.fontBold)}>{formatPriceVES(subtotal * (taxRate / 100))}</span>
        </div>
        <div className={styles.justifyBetween}>
          <span className={styles.textGray500}>{t('sales.checkout.summary.bcv_rate')}</span>
          <span className={clsx(styles.textGray900, styles.fontBold)}>Bs. {bcvRate.toFixed(2)}</span>
        </div>
      </div>

      <div className={clsx(styles.hPx, styles.wFull, styles.bgGray100, styles.mb4)}></div>

      <div className={clsx(styles.itemsCenter, styles.justifyBetween, styles.gap4)}>
        <div>
          <span className={clsx(styles.block, styles.textXs, styles.fontMedium, styles.textGray500, styles.mb05)}>
            {t('sales.checkout.summary.total')}
          </span>
          <div className={clsx(styles.itemsBaseline, styles.gap1)}>
            <span className={clsx("text-2xl font-bold", styles.textGradient)}>
              {formatPriceVES(total)}
            </span>
          </div>
        </div>

        <div className={clsx(styles.itemsCenter, styles.gap2)}>
          <button
            onClick={onAirDrop}
            disabled={cart.length === 0}
            className={clsx(styles.btnFinalizar, styles.btnAirDrop)}
            style={{ background: 'var(--accent-secondary, #8B5CF6)' }}
            title="Transferir Vía Aire (P2P)"
          >
            <Wifi size={18} strokeWidth={2.5} />
          </button>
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
  </div>
);

export const SalesDashboard = () => {
  const { t } = useTranslation();
  const notify = useNotify();
  const isMobile = useMobile();
  const navigate = useNavigate();
  const [isScrolled, viewportRef] = useScrollThreshold(10);

  const {
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    systemSettings,
    taxRate: storeTaxRate,
    isMobileCartOpen,
    setMobileCartOpen,
    activePendingSaleId,
    setCartFromPending,
    setCartClient,
    setActivePendingSaleId,
    isShadowMode,
    selectedBranchId
  } = useStore();

  const bcvRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const taxRate = storeTaxRate || systemSettings?.taxRate || 16;

  useEffect(() => {
    if (!isMobile && isMobileCartOpen) {
      setMobileCartOpen(false);
    }
  }, [isMobile, isMobileCartOpen, setMobileCartOpen]);

  const isFocusMode = useStore(state => state.isFocusMode);
  const setFocusMode = useStore(state => state.setFocusMode);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('cash');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isFilterBarVisible, setIsFilterBarVisible] = useState(!isMobile);
  const [isTicketOpen, setIsTicketOpen] = useState(false);
  const [isMixedPaymentOpen, setIsMixedPaymentOpen] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [saleStatus, setSaleStatus] = useState('idle');
  const [isHeldSalesOpen, setIsHeldSalesOpen] = useState(false);
  const [isWhatsappOrdersOpen, setIsWhatsappOrdersOpen] = useState(false);
  const [isAirDropOpen, setIsAirDropOpen] = useState(false);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: productsLoading
  } = useInfiniteProductsQuery({
    search: searchTerm,
    category: activeCategory !== 'all' ? activeCategory : undefined,
    branchId: selectedBranchId || undefined,
    limit: 12
  });

  const { data: clientsData = [] } = useClientsQuery();
  const clients = Array.isArray(clientsData) ? clientsData : [];

  const processSaleMutation = useProcessSaleMutation();
  const deleteSaleMutation = useDeleteSaleMutation();

  const { data: pendingSalesData } = usePendingSalesQuery();
  const pendingSales = Array.isArray(pendingSalesData?.data) ? pendingSalesData.data : (Array.isArray(pendingSalesData) ? pendingSalesData : []);
  
  const posPendingSales = pendingSales.filter((s: any) => s.origen !== 'WHATSAPP');
  const whatsappPendingSales = pendingSales.filter((s: any) => s.origen === 'WHATSAPP');

  const products = useMemo(() => data?.pages.flatMap(page => page.items || page.data) || [], [data]);

  const subtotal = useMemo(() => cart.reduce((acc, item) => acc + (item.precio * item.cantidad), 0), [cart]);
  const total = useMemo(() => subtotal * (1 + taxRate / 100), [subtotal, taxRate]);

  const handleAddToCart = useCallback((product: Product) => {
    if (product.stock <= 0) {
      notify.error(t('inventory.status.out_of_stock'));
      return;
    }
    addToCart(product);
    notify.success(t('sales.notifications.added_to_cart', { name: product.nombre }));
  }, [addToCart, notify, t]);

  const handleScan = async (sku: string) => {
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

  const handleConfirmSale = async () => {
    if (cart.length === 0 || saleStatus === 'processing') return;
    if (!selectedClientId) {
      notify.warning(t('sales.notifications.client_required'));
      return;
    }

    const paymentMapping: Record<string, string> = {
      cash: 'EFECTIVO',
      card: 'TARJETA',
      transfer: 'TRANSFERENCIA',
      credit: 'CRÉDITO'
    };

    if (metodoPago === 'mixed') {
      setIsMixedPaymentOpen(true);
      return;
    }

    setSaleStatus('processing');
    const saleData = {
      clientId: parseInt(selectedClientId),
      metodoPago: paymentMapping[metodoPago] || metodoPago.toUpperCase(),
      cart: cart.map(item => ({
        id: item.id,
        quantity: item.cantidad,
        precio: item.precio
      })),
      total,
      tasaCambio: bcvRate,
      status: 'COMPLETADA',
      isShadow: isShadowMode
    };

    try {
      const result = await processSaleMutation.mutateAsync({ ...saleData, saleId: activePendingSaleId || undefined } as any);
      setLastSale(result);
      setSaleStatus('success');
      clearCart(); // Make sure to clear cart on success
    } catch (error) {
      setSaleStatus('idle');
      console.error('Sale confirmation error:', error);
      notify.error(t('common.errors.error_title'), error instanceof Error ? error.message : t('common.errors.unexpected'));
    }
  };

  const handleMixedPaymentConfirm = async (payments: any[]) => {
    setIsMixedPaymentOpen(false);
    setSaleStatus('processing');

    const saleData = {
      clientId: parseInt(selectedClientId),
      metodoPago: 'MIXTO',
      cart: cart.map(item => ({
        id: item.id,
        quantity: item.cantidad,
        precio: item.precio
      })),
      total,
      tasaCambio: bcvRate,
      status: 'COMPLETADA',
      payments: payments.map(p => ({
        metodoPago: p.metodoPago.toUpperCase(),
        monto: p.monto,
        referencia: p.referencia,
        montoVES: p.montoVES,
        tasa: p.tasa
      })),
      isShadow: isShadowMode
    };

    try {
      const result = await processSaleMutation.mutateAsync({ ...saleData, saleId: activePendingSaleId || undefined } as any);
      setLastSale(result);
      setSaleStatus('success');
      clearCart();
    } catch (error) {
      setSaleStatus('idle');
      notify.error(t('common.errors.error_title'), error instanceof Error ? error.message : t('common.errors.unexpected'));
    }
  };

  const handleHoldSale = async () => {
    if (cart.length === 0 || saleStatus === 'processing') return;
    if (!selectedClientId) {
      notify.warning(t('sales.notifications.client_required', 'Seleccione un cliente para pausar la venta.'));
      return;
    }

    setSaleStatus('processing');
    const paymentMapping: Record<string, string> = {
      cash: 'EFECTIVO',
      card: 'TARJETA',
      transfer: 'TRANSFERENCIA',
      credit: 'CRÉDITO'
    };

    const saleData = {
      clientId: parseInt(selectedClientId),
      metodoPago: paymentMapping[metodoPago] || metodoPago.toUpperCase(),
      cart: cart.map(item => ({
        id: item.id,
        quantity: item.cantidad,
        precio: item.precio
      })),
      total,
      tasaCambio: bcvRate,
      status: 'PENDIENTE',
      saleId: activePendingSaleId || undefined,
      isShadow: isShadowMode
    };

    try {
      await processSaleMutation.mutateAsync(saleData as any);
      setSaleStatus('idle');
      notify.success('Venta guardada en pausa');
      clearCart();
      setSelectedClientId('');
    } catch (error) {
      setSaleStatus('idle');
      console.error('Hold sale error:', error);
      notify.error(t('common.errors.error_title'), error instanceof Error ? error.message : t('common.errors.unexpected'));
    }
  };

  const handleResumeSale = (sale: any) => {
    if (!sale || !sale.items) return;
    const client = clients.find(c => c.id === sale.cliente_id) || null;
    if (client) {
      setSelectedClientId(String(client.id));
      setCartClient(client as any);
    }

    const mappedCart = sale.items.map((i: any) => ({
      id: i.producto_id,
      nombre: i.producto?.nombre || 'Producto',
      precio: i.precio_unitario,
      cantidad: i.cantidad,
      sku: i.producto?.sku,
      img: i.producto?.img
    }));

    setCartFromPending(mappedCart, client as any, sale.id);
    setIsHeldSalesOpen(false);
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // F2 to confirm sale in SalesDashboard
      if (e.key === 'F2') {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
        
        if (!isInput && cart.length > 0 && selectedClientId && saleStatus === 'idle') {
          e.preventDefault();
          handleConfirmSale();
        }
      }
    };
    
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [cart.length, selectedClientId, saleStatus, handleConfirmSale]);

  const paymentMethods = [
    { id: 'cash', name: t('sales.checkout.payment_methods.cash') },
    { id: 'card', name: t('sales.checkout.payment_methods.card') },
    { id: 'transfer', name: t('sales.checkout.payment_methods.transfer') },
    { id: 'credit', name: t('sales.checkout.payment_methods.credit') },
    { id: 'mixed', name: 'Mixto / Múltiple' }
  ];

  const categories = [
    { id: 'all', label: t('sales.tabs.all'), icon: '📦' },
    { id: 'Alimentos', label: t('sales.tabs.alimentos'), icon: '🍎' },
    { id: 'Limpieza', label: t('sales.tabs.limpieza'), icon: '🧽' },
    { id: 'General', label: t('sales.tabs.general'), icon: '🏷️' }
  ];

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <>
      <div className={clsx(styles.dbRoot, styles.animateIn)}>
        <LoadingOverlay isLoading={productsLoading && !products.length} />

        <div className={styles.mainLayout}>
          <main className={styles.mainContent}>
            <div className={styles.headerInfo}>
              <h1 className="ftui-heading">{t('sales.actions.title')}</h1>
            </div>

            <div className={styles.headerSection}>
              <div className={clsx(styles.searchBox, isSearchFocused && styles.searchBoxExpanded)}>
                <Search className={styles.searchIcon} size={20} />
                <input
                  type="text"
                  placeholder={t('sales.search_placeholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                />
              </div>

              <div className={styles.actionShortcuts}>
                <button
                  className={styles.iconActionBtn}
                  onClick={() => setFocusMode(!isFocusMode)}
                  title={isFocusMode ? "Salir de Modo Enfoque" : "Modo Enfoque"}
                >
                  {isFocusMode ? <Minimize size={22} /> : <Maximize size={22} />}
                </button>
                <button
                  className={styles.iconActionBtn}
                  onClick={() => setIsFilterBarVisible(!isFilterBarVisible)}
                  title="Filtros"
                >
                  <Filter size={22} />
                </button>
                <button
                  className={styles.iconActionBtn}
                  onClick={() => navigate('/cash')}
                  title="Caja / Arqueo"
                >
                  <Wallet size={22} />
                </button>
                <button
                  className={styles.iconActionBtn}
                  onClick={() => useStore.getState().setSalesActiveTab('history')}
                  title="Historial de Ventas"
                >
                  <Clock size={22} />
                </button>
                <button
                  className={clsx(styles.iconActionBtn, whatsappPendingSales.length > 0 && styles.activeHeldBtn)}
                  onClick={() => setIsWhatsappOrdersOpen(true)}
                  title={`Pedidos WhatsApp (${whatsappPendingSales.length})`}
                  style={whatsappPendingSales.length > 0 ? { backgroundColor: 'rgba(37, 211, 102, 0.1)', color: '#25D366' } : {}}
                >
                  <MessageCircle size={22} />
                  {whatsappPendingSales.length > 0 && <span className={styles.heldBadge} style={{ backgroundColor: '#25D366' }}>{whatsappPendingSales.length}</span>}
                </button>
                <button
                  className={clsx(styles.iconActionBtn, posPendingSales.length > 0 && styles.activeHeldBtn)}
                  onClick={() => setIsHeldSalesOpen(true)}
                  title={`Ventas en Pausa (${posPendingSales.length})`}
                >
                  <Pause size={22} />
                  {posPendingSales.length > 0 && <span className={styles.heldBadge}>{posPendingSales.length}</span>}
                </button>
                <button
                  className={styles.iconActionBtn}
                  onClick={() => setIsScannerOpen(true)}
                  title={t('sales.actions.scan')}
                >
                  <Camera size={22} />
                </button>
                {isMobile && (
                  <button
                    className={clsx(styles.iconActionBtn, styles.cartIconWrapper)}
                    onClick={() => setMobileCartOpen(true)}
                  >
                    <ShoppingBag size={22} />
                    {cart.length > 0 && <span className={styles.cartBadge}>{cart.length}</span>}
                  </button>
                )}
              </div>
            </div>

            {isFilterBarVisible && (
              <div className={clsx(styles.filterBar, styles.animateIn)}>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    className={clsx(styles.filterChip, activeCategory === cat.id && styles.activeChip)}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    <span className={styles.chipIcon}>{cat.icon}</span>
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            <div className={styles.gridWrapper}>
              <div className={styles.gridContainer} ref={viewportRef}>
                <SimpleGrid
                  items={products}
                  renderItem={(product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      cartItem={cart.find(i => i.id === product.id)}
                      onAdd={handleAddToCart}
                      onView={(p) => navigate(`/inventory/${p.id}`)}
                      t={t}
                      bcvRate={bcvRate}
                    />
                  )}
                  isLoading={productsLoading}
                  hasNextPage={hasNextPage}
                  fetchNextPage={fetchNextPage}
                  isFetchingNextPage={isFetchingNextPage}
                  mobileTwoColumns={true}
                />
              </div>
            </div>
          </main>

          {!isMobile && (
            <aside className={styles.billingCol}>
              <CartContent
                t={t}
                cart={cart}
                clients={clients}
                selectedClientId={selectedClientId}
                setSelectedClientId={setSelectedClientId}
                metodoPago={metodoPago}
                setMetodoPago={setMetodoPago}
                paymentMethods={paymentMethods}
                clearCart={clearCart}
                removeFromCart={removeFromCart}
                updateCartQuantity={updateCartQuantity}
                handleConfirmSale={handleConfirmSale}
                subtotal={subtotal}
                total={total}
                taxRate={taxRate}
                bcvRate={bcvRate}
                saleStatus={saleStatus}
                setMobileCartOpen={setMobileCartOpen}
                onHoldSale={handleHoldSale}
                onAirDrop={() => setIsAirDropOpen(true)}
                allProducts={products}
                onAdd={handleAddToCart}
              />
            </aside>
          )}
        </div>
      </div>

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

      {isMobile && isMobileCartOpen && createPortal(
        <div className={styles.mobileCartOverlay} onClick={() => setMobileCartOpen(false)}>
          <div className={styles.mobileCartContent} onClick={e => e.stopPropagation()}>
            <CartContent
              isMobileView={true}
              t={t}
              cart={cart}
              clients={clients}
              selectedClientId={selectedClientId}
              setSelectedClientId={setSelectedClientId}
              metodoPago={metodoPago}
              setMetodoPago={setMetodoPago}
              paymentMethods={paymentMethods}
              clearCart={clearCart}
              removeFromCart={removeFromCart}
              updateCartQuantity={updateCartQuantity}
              handleConfirmSale={handleConfirmSale}
              subtotal={subtotal}
              total={total}
              taxRate={taxRate}
              bcvRate={bcvRate}
              saleStatus={saleStatus}
              setMobileCartOpen={setMobileCartOpen}
              onHoldSale={handleHoldSale}
              onAirDrop={() => setIsAirDropOpen(true)}
              allProducts={products}
              onAdd={handleAddToCart}
            />
          </div>
        </div>,
        document.body
      )}

      <MixedPaymentModal
        isOpen={isMixedPaymentOpen}
        onClose={() => setIsMixedPaymentOpen(false)}
        total={total}
        onConfirm={handleMixedPaymentConfirm}
      />

      {isHeldSalesOpen && createPortal(
        <div className="modal-overlay" onClick={() => setIsHeldSalesOpen(false)}>
          <div className={styles.heldSalesModal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Ventas en Pausa</h3>
              <button onClick={() => setIsHeldSalesOpen(false)} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              {posPendingSales.length === 0 ? (
                <div className={styles.emptyMsg}>
                  <Clock size={40} />
                  <p>No hay ventas pausadas</p>
                </div>
              ) : (
                <div className={styles.heldList}>
                  {posPendingSales.map((sale: any) => (
                    <div key={sale.id} className={styles.heldItem}>
                      <div className={styles.heldInfo}>
                        <span className={styles.heldClient}>{sale.cliente?.nombre || 'Cliente General'}</span>
                        <div className={styles.heldMeta}>
                          <span>{sale.items?.length || 0} productos</span>
                          <span>•</span>
                          <span>{new Date(sale.fecha).toLocaleTimeString()}</span>
                        </div>
                      </div>
                      <div className={styles.heldTotal}>{formatPriceVES(sale.total)}</div>
                      <div className={styles.heldActions}>
                        <button className={styles.resumeBtn} onClick={() => handleResumeSale(sale)}>
                          <Play size={16} fill="currentColor" />
                        </button>
                        <button className={styles.deleteHeldBtn} onClick={() => deleteSaleMutation.mutate(sale.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {isWhatsappOrdersOpen && createPortal(
        <div className="modal-overlay" onClick={() => setIsWhatsappOrdersOpen(false)}>
          <div className={styles.heldSalesModal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageCircle size={22} color="#25D366" />
                Pedidos de WhatsApp
              </h3>
              <button onClick={() => setIsWhatsappOrdersOpen(false)} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              {whatsappPendingSales.length === 0 ? (
                <div className={styles.emptyMsg}>
                  <MessageCircle size={40} style={{ opacity: 0.5 }} />
                  <p>No hay pedidos pendientes por WhatsApp</p>
                </div>
              ) : (
                <div className={styles.heldList}>
                  {whatsappPendingSales.map((sale: any) => (
                    <div key={sale.id} className={styles.heldItem} style={{ borderLeft: '4px solid #25D366' }}>
                      <div className={styles.heldInfo}>
                        <span className={styles.heldClient}>{sale.nota || 'Cliente de WhatsApp'}</span>
                        <div className={styles.heldMeta}>
                          <span>{sale.items?.length || 0} productos</span>
                          <span>•</span>
                          <span>{new Date(sale.fecha).toLocaleTimeString()}</span>
                        </div>
                      </div>
                      <div className={styles.heldTotal}>{formatPriceVES(sale.total)}</div>
                      <div className={styles.heldActions}>
                        <button 
                          className={styles.resumeBtn} 
                          onClick={() => {
                            handleResumeSale(sale);
                            setIsWhatsappOrdersOpen(false);
                          }}
                          title="Preparar y Procesar Venta"
                        >
                          <ShoppingBag size={16} fill="currentColor" />
                        </button>
                        <button className={styles.deleteHeldBtn} onClick={() => deleteSaleMutation.mutate(sale.id)} title="Rechazar/Eliminar">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      <SaleTicketModal
        isOpen={isTicketOpen}
        onClose={() => setIsTicketOpen(false)}
        sale={lastSale}
      />

      <AirDropModal
        isOpen={isAirDropOpen}
        onClose={() => setIsAirDropOpen(false)}
        cart={cart}
        total={total}
      />

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleScan}
      />

      {saleStatus !== 'idle' && createPortal(
        <div className={clsx(styles.statusModalOverlay, styles.statusModalOverlayVisible)}>
          <div className={clsx(styles.statusModalContent, saleStatus === 'success' && styles.animateSuccessPop)}>
            {saleStatus === 'processing' && (
              <>
                <div className={styles.loadingSpinner} />
                <h3 className={styles.statusTitle}>{t('sales.checkout.status.processing')}</h3>
                <p className={styles.statusDescription}>{t('sales.checkout.status.processing_subtitle')}</p>
              </>
            )}

            {saleStatus === 'success' && (
              <>
                <div className={styles.checkmarkWrapper}>
                  <CheckCircle2 className={styles.checkmark} />
                </div>
                <h2 className={styles.statusTitle}>{t('sales.checkout.status.success_title', '¡Venta Exitosa!')}</h2>
                <p className={styles.statusDescription}>
                  {t('sales.checkout.status.success_msg', 'La operación se ha completado correctamente.')}
                  {lastSale && (
                    <span className={styles.ticketId}>Ticket #{lastSale.id}</span>
                  )}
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

export default SalesDashboard;