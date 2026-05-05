import React, { useState } from 'react';
import { X, ShoppingCart, Minus, Plus, User, CreditCard, Loader2 } from 'lucide-react';
import { useStore } from '../../../store/useStore.js';
import { useTranslation } from 'react-i18next';
import { Select } from '../Select/index.js';
import { Button } from '../Button/index.js';
import { useClientsQuery } from '../../../features/clients/services/useContacts.js';
import { useProcessSaleMutation } from '../../../features/sales/services/useSales.js';
import { formatPrice, formatPriceVES } from '../../../utils/formatters.js';
import styles from '../../../features/sales/components/SalesDashboard/SalesDashboard.module.css';

export const MobileCartOverlay = () => {
  const { t } = useTranslation();
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart: clearCartFn,
    isMobileCartOpen,
    setMobileCartOpen,
    systemSettings
  } = useStore();

  const bcvRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const [selectedClientId, setSelectedClientId] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');

  const { data: clientsData } = useClientsQuery();
  const processSaleMutation = useProcessSaleMutation();
  const clients = Array.isArray(clientsData) ? clientsData : [];

  const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  const handleConfirmSale = async () => {
    if (!selectedClientId || cart.length === 0) return;

    try {
      await processSaleMutation.mutateAsync({
        clientId: parseInt(selectedClientId),
        metodoPago,
        cart: cart.map(item => ({
          id: item.id,
          quantity: item.cantidad,
          precio: item.precio
        })),
        total
      });

      clearCartFn();
      setMobileCartOpen(false);
      setSelectedClientId('');
      setMetodoPago('EFECTIVO');
    } catch (error) {
      console.error('Sale processing failed:', error);
    }
  };

  if (!isMobileCartOpen) return null;

  return (
    <div className={styles.mobileModalOverlay}>
      <div className={styles.mobileGrabHandle} onClick={() => setMobileCartOpen(false)} />
      <div className={styles.mobileModalContent}>
        <div className={styles.cartContainer}>
          <div className={styles.sidebarHeader}>
            <h2 className={styles.sidebarTitle}>{t('sales.checkout.title')}</h2>
            <button className={styles.moreButton} onClick={() => setMobileCartOpen(false)}>
              <X size={20} />
            </button>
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
                        <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.cantidad - 1)}><Minus size={12} /></button>
                        <span className={styles.qtyVal}>{item.cantidad}</span>
                        <button className={styles.qtyBtn} onClick={() => updateCartQuantity(item.id, item.cantidad + 1)}><Plus size={12} /></button>
                      </div>
                      <button className={styles.removeBtn} onClick={() => removeFromCart(item.id)}>{t('common.remove')}</button>
                    </div>
                  </div>
                  <span className={styles.itemPrice}>{formatPrice(item.precio * item.cantidad)}</span>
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
                <span className={styles.vesTotal}>{formatPriceVES(total * bcvRate)}</span>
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
      </div>
    </div>
  );
};