import React from 'react';
import styles from './TicketPreview.module.css';
import { useTranslation } from 'react-i18next';
import { formatPriceVES } from '@/utils/formatters';
import { Printer, Eye } from 'lucide-react';

interface TicketPreviewProps {
  settings: any;
}

const TicketPreview: React.FC<TicketPreviewProps> = ({ settings }) => {
  const { t } = useTranslation();
  
  const bcvRate = settings?.exchangeRateMode === 'automatic'
    ? settings?.automaticExchangeRate
    : settings?.manualExchangeRate || 1;

  const dummySale = {
    id: '0001',
    createdAt: new Date(),
    total: 25.50,
    metodoPago: 'Efectivo',
    client: {
      nombre: 'Cliente de Ejemplo',
      rif: 'V-12345678-9'
    },
    items: [
      { product: { nombre: 'Producto A' }, cantidad: 2, precio: 10, subtotal: 20 },
      { product: { nombre: 'Producto B' }, cantidad: 1, precio: 5.50, subtotal: 5.50 }
    ]
  };

  const taxRate = settings?.taxRate || 16;
  const subtotalValue = dummySale.total / (1 + taxRate / 100);
  const taxValue = dummySale.total - subtotalValue;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <Eye size={18} className={styles.icon} />
          <h3>Vista Previa del Ticket</h3>
        </div>
        <p className={styles.subtitle}>Así se verán tus recibos impresos (Basado en cambios actuales)</p>
      </div>

      <div className={styles.previewScroll}>
        <div className={styles.ticket}>
          <div className={styles.ticketHeader}>
            {settings?.showLogoOnTicket && settings?.businessLogo && (
              <div className={styles.logoContainer}>
                <img src={settings.businessLogo} alt="Logo" className={styles.logo} />
              </div>
            )}
            <p className={styles.companyName}>{settings?.businessName || 'StockMaster Pro'}</p>
            <div className={styles.companyInfo}>
              {settings?.businessId && <p>RIF: {settings.businessId}</p>}
              {settings?.businessAddress && <p>{settings.businessAddress}</p>}
              {settings?.businessPhone && <p>Telf: {settings.businessPhone}</p>}
            </div>
            <div className={styles.ticketMeta}>
              <p>Ticket #{dummySale.id}</p>
              <p>09 de Mayo, 2026 10:30</p>
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.section}>
            <p className={styles.sectionTitle}>Cliente</p>
            <p className={styles.clientName}>{dummySale.client.nombre}</p>
            <p className={styles.clientInfo}>RIF/CI: {dummySale.client.rif}</p>
          </div>

          <div className={styles.divider} />

          <div className={styles.itemsList}>
            {dummySale.items.map((item, idx) => (
              <div key={idx} className={styles.itemRow}>
                <div className={styles.itemInfo}>
                  <p className={styles.itemName}>{item.product.nombre}</p>
                  <p className={styles.itemUnitPrice}>{formatPriceVES(item.precio * bcvRate)} c/u</p>
                </div>
                <span className={styles.qty}>x{item.cantidad}</span>
                <span className={styles.price}>{formatPriceVES(item.subtotal * bcvRate)}</span>
              </div>
            ))}
          </div>

          <div className={styles.divider} />

          <div className={styles.totalsSection}>
            <div className={styles.totalRow}>
              <span>Subtotal</span>
              <span>{formatPriceVES(subtotalValue * bcvRate)}</span>
            </div>
            <div className={styles.totalRow}>
              <span>IVA ({taxRate}%)</span>
              <span>{formatPriceVES(taxValue * bcvRate)}</span>
            </div>
            <div className={styles.grandTotal}>
              <span>TOTAL</span>
              <span>{formatPriceVES(dummySale.total * bcvRate)}</span>
            </div>
            {settings?.showUSDOnTicket && (
              <div className={styles.usdTotal}>
                <span>Equivalente en USD:</span>
                <span>${dummySale.total.toFixed(2)}</span>
              </div>
            )}
          </div>

          <div className={styles.footer}>
            <p className={styles.thanks}>{settings?.ticketMessage || '¡Gracias por su compra!'}</p>
            <p className={styles.website}>{settings?.ticketFooter || ''}</p>
          </div>
        </div>
      </div>
      
      <div className={styles.infoBox}>
        <Printer size={16} />
        <p>Optimizado para papel de 80mm</p>
      </div>
    </div>
  );
};

export default TicketPreview;
