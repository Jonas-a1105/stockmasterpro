import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingCart,
  ShoppingBag,
  DollarSign,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  Trash2
} from 'lucide-react';
import { useStore } from '../../../store/useStore.js';
import styles from './SidebarToolbar.module.css';

// ─── SVG Sparkline helpers ───
const createSmoothPath = (data) => {
  if (!data || data.length < 2) return '';
  const realMax = Math.max(...data);
  const realMin = Math.min(...data);
  
  const mid = (realMax + realMin) / 2;
  const minRange = mid * 0.02; // At least 2% range
  const range = Math.max(realMax - realMin, minRange);
  const max = mid + range / 2;
  const min = mid - range / 2;

  const points = data.map((val, i) => ({
    x: (i / (data.length - 1)) * 100,
    y: 35 - ((val - min) / range) * 30
  }));

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cp1x = p0.x + (p1.x - p0.x) / 2;
    d += ` C ${cp1x} ${p0.y}, ${cp1x} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
};

export const SidebarToolbar = () => {
  // ─── Store connections ───
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    systemSettings,
    processSale,
    fetchAutomaticRate,
    setMobileCartOpen,
  } = useStore();

  // ─── Exchange rate from store ───
  const exchangeRate = systemSettings.exchangeRateMode === 'auto'
    ? systemSettings.automaticExchangeRate
    : systemSettings.manualExchangeRate;

  // ─── Widget step states (0: closed, 1: pill, 2: full panel) ───
  const [cartStep, setCartStep] = useState(0);
  const [bcvStep, setBcvStep] = useState(0);

  // Only one widget expanded at a time
  const handleCartStep = (step) => {
    setCartStep(step);
    if (step > 0) setBcvStep(0);
  };
  const handleBcvStep = (step) => {
    setBcvStep(step);
    if (step > 0) setCartStep(0);
  };

  // ─── Cart calculations ───
  const totalQty = cart.reduce((sum, i) => sum + (i.quantity || 1), 0);
  const totalAmount = cart.reduce((sum, i) => {
    const price = typeof i.precio === 'string'
      ? parseFloat(i.precio.replace('$', '').replace(',', ''))
      : (i.precio || 0);
    return sum + price * (i.quantity || 1);
  }, 0);

  // ─── BCV Chart & Pulse Logic ───
  const bcvChartData = useMemo(() => {
    const history = systemSettings.exchangeRateHistory;
    if (Array.isArray(history) && history.length >= 2) return history;
    return Array(40).fill(exchangeRate || 45.00);
  }, [systemSettings.exchangeRateHistory, exchangeRate]);

  const [pulse, setPulse] = useState(false);
  const prevRateRef = useRef(exchangeRate);

  // Poll the automatic rate every 60 seconds if in auto mode
  useEffect(() => {
    if (systemSettings.exchangeRateMode !== 'auto') return;

    const pollInterval = setInterval(() => {
      fetchAutomaticRate();
    }, 60000); // Poll every minute

    return () => clearInterval(pollInterval);
  }, [systemSettings.exchangeRateMode, fetchAutomaticRate]);

  // React to actual exchange rate changes for the notification pulse
  useEffect(() => {
    if (exchangeRate !== prevRateRef.current) {
      setPulse(true);
      prevRateRef.current = exchangeRate;
    }
  }, [exchangeRate]);

  // Clear pulse only when user opens the full panel (state 2)
  useEffect(() => {
    if (bcvStep === 2) {
      setPulse(false);
    }
  }, [bcvStep]);

  // ─── Auto-expand cart when items are added ───
  const prevCartCount = useRef(cart.length);
  useEffect(() => {
    // Solo disparamos la expansión si el conteo aumenta
    if (cart.length > prevCartCount.current) {
      // Solo expandimos automáticamente si es el PRIMER producto (de 0 a 1)
      if (prevCartCount.current === 0 && cartStep === 0) {
        setCartStep(1);
        // Auto-contraer después de 4 segundos
        setTimeout(() => {
          setCartStep(prev => prev === 1 ? 0 : prev);
        }, 4000);
      }
      // Actualizamos el contador previo
      prevCartCount.current = cart.length;
    } else if (cart.length < prevCartCount.current) {
      // Si el carrito se vacía totalmente, reiniciamos los estados para que el próximo "primer item" funcione
      if (cart.length === 0) {
        setCartStep(0);
        setBcvStep(0);
      }
      // Actualizamos el contador previo
      prevCartCount.current = cart.length;
    }
  }, [cart.length]);

  const currentValue = exchangeRate ? exchangeRate.toFixed(2) : '0.00';
  const isUp = bcvChartData.length > 1 && bcvChartData[bcvChartData.length - 1] >= bcvChartData[bcvChartData.length - 2];
  const strokeColor = isUp ? '#10b981' : '#ef4444';
  const fillColor = isUp ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)';

  const pathString = useMemo(() => createSmoothPath(bcvChartData), [bcvChartData]);
  const fillString = pathString ? `${pathString} L 100 40 L 0 40 Z` : '';

  // ─── Cart item helpers ───
  const handleUpdateQty = (productId, delta) => {
    const item = cart.find(i => i.id === productId);
    if (item) {
      const newQty = (item.quantity || 1) + delta;
      if (newQty >= 1) {
        updateCartQuantity(productId, newQty);
      }
    }
  };

  const getItemPrice = (item) => {
    if (typeof item.precio === 'string') {
      return parseFloat(item.precio.replace('$', '').replace(',', ''));
    }
    return item.precio || 0;
  };

  // ─── Process order ───
  const handleProcessOrder = async () => {
    if (cart.length === 0) return;
    
    const isMobile = window.innerWidth < 1024;
    if (isMobile) {
      setMobileCartOpen(true);
      setCartStep(0); // Close the widget pill
    } else {
      // On desktop, we could navigate to sales if not there, 
      // but usually the sidebar is already there.
    }
  };

  // ─── State class helpers ───
  const getStateClass = (step) => {
    if (step === 0) return styles.state0;
    if (step === 1) return styles.state1;
    return styles.state2;
  };

  // ─── Render Helpers ───
  const isMobileView = window.innerWidth < 1024;
  const isInteracted = cartStep > 0 || bcvStep > 0;

  if (isMobileView && cart.length === 0) return null;

  return (
    <div className={`${styles.toolbar} ${isInteracted ? styles.interacted : ''}`}>
      {/* Dock background track */}
      <div className={styles.dockBg} />

      {/* ═══ CART WIDGET ═══ */}
      <div className={styles.widgetSlot} style={{ zIndex: 20 }}>
        <div className={`${styles.widgetContainer} ${getStateClass(cartStep)}`}>
          {/* Header */}
          <div className={styles.widgetHeader}>
            {/* Icon toggle */}
            <button
              onClick={(e) => { e.stopPropagation(); handleCartStep(cartStep === 0 ? 1 : 0); }}
              className={`${styles.iconBtn} ${cartStep === 0 ? styles.collapsed : `${styles.expanded} ${styles.cartExpanded}`}`}
            >
              <ShoppingCart size={cartStep === 0 ? 19 : 15} strokeWidth={cartStep === 0 ? 2 : 2.5} />
              {totalQty > 0 && cartStep === 0 && (
                <span className={styles.badge}>{totalQty}</span>
              )}
            </button>

            {/* Summary / expand to panel */}
            <button
              onClick={() => { if (cartStep !== 0) handleCartStep(cartStep === 1 ? 2 : 1); }}
              className={`${styles.summaryBtn} ${cartStep === 0 ? styles.hidden : styles.visible}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={styles.summaryLabel}>Carrito</span>
                {totalQty > 0 && <span className={styles.summaryBadge}>{totalQty}</span>}
              </div>
              <div className={styles.summaryRight}>
                <div className={`${styles.summaryPriceCol} ${cartStep === 1 ? styles.visible : styles.hidden}`}>
                  <span className={styles.priceUsd}>${totalAmount.toFixed(2)}</span>
                  <span className={styles.priceBs}>Bs. {(totalAmount * exchangeRate).toFixed(2)}</span>
                </div>
                <ChevronDown
                  size={16}
                  className={`${styles.chevron} ${cartStep === 2 ? styles.rotated : ''}`}
                />
              </div>
            </button>
          </div>

          {/* Panel (state 2) */}
          <div className={`${styles.panelWrapper} ${cartStep === 2 ? styles.open : styles.closed}`}>
            <div className={styles.panelOverflow}>
              <div className={styles.panelContent}>
                <div className={styles.cartItemsList}>
                  {cart.length === 0 ? (
                    <div className={styles.emptyCart}>El carrito está vacío</div>
                  ) : (
                    cart.map(item => {
                      const price = getItemPrice(item);
                      return (
                        <div key={item.id} className={styles.cartItem}>
                          <div className={styles.cartItemInfo}>
                            <span className={styles.cartItemName}>{item.nombre || item.name}</span>
                            <div className={styles.cartItemPrices}>
                              <span className={styles.cartItemPrice}>${price.toFixed(2)}</span>
                              <span className={styles.cartItemPriceDivider}>|</span>
                              <span className={styles.cartItemPriceBs}>Bs. {(price * exchangeRate).toFixed(2)}</span>
                            </div>
                          </div>
                          <div className={styles.cartItemActions}>
                            <div className={styles.qtyControls}>
                              <button onClick={() => handleUpdateQty(item.id, -1)} className={styles.qtyBtn}>
                                <Minus size={13} strokeWidth={2.5} />
                              </button>
                              <span className={styles.qtyValue}>{item.quantity || 1}</span>
                              <button onClick={() => handleUpdateQty(item.id, 1)} className={styles.qtyBtn}>
                                <Plus size={13} strokeWidth={2.5} />
                              </button>
                            </div>
                            <button onClick={() => removeFromCart(item.id)} className={styles.deleteBtn}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className={styles.cartFooter}>
                  <div className={styles.cartTotalRow}>
                    <div className={styles.cartTotalLabel}>
                      <span className={styles.cartTotalText}>Total a pagar</span>
                      <span className={styles.cartTotalBs}>Bs. {(totalAmount * exchangeRate).toFixed(2)}</span>
                    </div>
                    <span className={styles.cartTotalAmount}>${totalAmount.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={handleProcessOrder}
                    className={`${styles.processBtn} ${cart.length > 0 ? styles.active : styles.disabled}`}
                    disabled={cart.length === 0}
                  >
                    <ShoppingBag size={16} strokeWidth={2.5} />
                    Procesar Pedido
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Separator */}
      <div className={styles.separator} />

      {/* ═══ BCV RATE WIDGET ═══ */}
      <div className={styles.widgetSlot} style={{ zIndex: 10 }}>
        <div className={`${styles.widgetContainer} ${getStateClass(bcvStep)}`}>
          {/* Header */}
          <div className={styles.widgetHeader}>
            {/* Icon toggle */}
            <button
              onClick={(e) => { e.stopPropagation(); handleBcvStep(bcvStep === 0 ? 1 : 0); }}
              className={`${styles.iconBtn} ${bcvStep === 0 ? styles.collapsed : `${styles.expanded} ${styles.bcvExpanded}`}`}
            >
              <DollarSign size={bcvStep === 0 ? 19 : 15} strokeWidth={bcvStep === 0 ? 2 : 2.5} />
              <span className={styles.pulseContainer}>
                {pulse && (
                  <>
                    <span className={`${styles.pulsePing} ${isUp ? styles.up : styles.down}`} />
                    <span className={`${styles.pulseDot} ${isUp ? styles.up : styles.down}`} />
                  </>
                )}
              </span>
            </button>

            {/* Summary / expand to panel */}
            <button
              onClick={() => { if (bcvStep !== 0) handleBcvStep(bcvStep === 1 ? 2 : 1); }}
              className={`${styles.summaryBtn} ${bcvStep === 0 ? styles.hidden : styles.visible}`}
            >
              <span className={styles.summaryLabel}>Tasa BCV</span>
              <div className={styles.summaryRight}>
                <span className={`${styles.bcvRateText} ${bcvStep === 1 ? styles.visible : styles.hidden}`}>
                  {currentValue}
                </span>
                <ChevronDown
                  size={16}
                  className={`${styles.chevron} ${bcvStep === 2 ? styles.rotated : ''}`}
                />
              </div>
            </button>
          </div>

          {/* Panel (state 2) */}
          <div className={`${styles.panelWrapper} ${bcvStep === 2 ? styles.open : styles.closed}`}>
            <div className={styles.panelOverflow}>
              <div className={styles.bcvPanelContent}>
                <div className={styles.bcvHeader}>
                  <div className={styles.bcvValueBlock}>
                    <div className={styles.bcvValueRow}>
                      <span className={styles.bcvValue}>{currentValue}</span>
                      <span className={styles.bcvUnit}>Bs./USD</span>
                    </div>
                    <div className={`${styles.bcvTrend} ${isUp ? styles.up : styles.down}`}>
                      {isUp ? <TrendingUp size={13} strokeWidth={2.5} /> : <TrendingDown size={13} strokeWidth={2.5} />}
                      <span>TENDENCIA A LA {isUp ? 'ALZA' : 'BAJA'}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.sparklineWrapper}>
                  <svg className={styles.sparklineSvg} preserveAspectRatio="none" viewBox="0 0 100 40">
                    {fillString && (
                      <path
                        d={fillString}
                        fill={fillColor}
                        className={`${styles.fadeFill} ${styles.livePath}`}
                      />
                    )}
                    <path
                      d={pathString}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      className={`${styles.drawLine} ${styles.livePath}`}
                      style={{ filter: `drop-shadow(0 0 4px ${strokeColor})` }}
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
