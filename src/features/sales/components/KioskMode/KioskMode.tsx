import React, { useState } from 'react';
import { useProductsQuery } from '../../../inventory/services/useProducts';
import { QRCodeSVG } from 'qrcode.react';
import styles from './KioskMode.module.css';

export const KioskMode: React.FC = () => {
  const { data, isLoading } = useProductsQuery({ limit: 1000 });
  const products = data?.data || [];
  const [cart, setCart] = useState<{ product: any; qty: number }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [step, setStep] = useState<'SHOPPING' | 'CHECKOUT'>('SHOPPING');

  const filteredProducts = products.filter(
    p => p.estado === 'ACTIVO' && p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (product: any) => {
    setCart(prev => {
      const exists = prev.find(item => item.product.id === product.id);
      if (exists) {
        return prev.map(item =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const total = cart.reduce((acc, item) => acc + item.product.precio * item.qty, 0);

  const generatePaymentURI = () => {
    // Generate a URI for a mobile payment app (e.g. Pago Movil or generic)
    return `pay://0102/04141234567/12345678/${total.toFixed(2)}`;
  };

  return (
    <div className={styles.kioskContainer}>
      <header className={styles.header}>
        <h1>Auto-Servicio StockMaster</h1>
        <p>Escanee o busque sus productos</p>
      </header>

      {step === 'SHOPPING' && (
        <div className={styles.shoppingLayout}>
          <div className={styles.mainArea}>
            <div className={styles.searchBar}>
              <input
                type="text"
                placeholder="🔍 Buscar producto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
            </div>

            <div className={styles.productGrid}>
              {isLoading ? (
                <p>Cargando productos...</p>
              ) : (
                filteredProducts.map(p => (
                  <div key={p.id} className={styles.productCard} onClick={() => addToCart(p)}>
                    <h3>{p.nombre}</h3>
                    <p className={styles.price}>${p.precio.toFixed(2)}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <aside className={styles.cartSidebar}>
            <h2>Mi Carrito</h2>
            <div className={styles.cartItems}>
              {cart.map(item => (
                <div key={item.product.id} className={styles.cartItem}>
                  <span>{item.qty}x {item.product.nombre}</span>
                  <span>${(item.product.precio * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className={styles.cartFooter}>
              <div className={styles.totalRow}>
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <button
                className={styles.checkoutBtn}
                disabled={cart.length === 0}
                onClick={() => setStep('CHECKOUT')}
              >
                Pagar Ahora
              </button>
            </div>
          </aside>
        </div>
      )}

      {step === 'CHECKOUT' && (
        <div className={styles.checkoutArea}>
          <h2>Escanee para Pagar</h2>
          <div className={styles.qrWrapper}>
            <QRCodeSVG value={generatePaymentURI()} size={250} />
          </div>
          <p className={styles.amountToPay}>Total a pagar: ${total.toFixed(2)}</p>
          <div className={styles.actions}>
            <button className={styles.secondaryBtn} onClick={() => setStep('SHOPPING')}>
              Volver
            </button>
            <button className={styles.primaryBtn} onClick={() => {
              alert('Pago confirmado por el sistema. Recoja su ticket.');
              setCart([]);
              setStep('SHOPPING');
            }}>
              Simular Pago Completado
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
