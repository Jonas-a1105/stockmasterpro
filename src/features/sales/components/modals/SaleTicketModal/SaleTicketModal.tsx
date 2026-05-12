import React, { useRef } from 'react';
import styles from './SaleTicketModal.module.css';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Portal } from '@/components/shared/Portal/Portal';
import { Printer, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPriceVES } from '@/utils/formatters';

interface SaleItem {
  product?: {
    nombre?: string;
    name?: string;
    costo?: number;
  };
  cantidad?: number;
  quantity?: number;
  precioUnitario?: number;
  precio?: number;
  subtotal?: number;
  nombre?: string;
}

interface Sale {
  id: string | number;
  createdAt?: string | Date;
  fecha?: string | Date;
  total?: number;
  client?: {
    nombre: string;
    rif?: string;
    telefono?: string;
  };
  sale_items?: SaleItem[];
  items?: SaleItem[];
  metodoPago?: string;
}

interface SaleTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
}

export const SaleTicketModal = ({ isOpen, onClose, sale }: SaleTicketModalProps) => {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);
  const systemSettings = useStore(state => state.systemSettings);

  if (!isOpen || !sale) return null;

  const bcvRate = systemSettings?.exchangeRateMode === 'automatic'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate || 1;

  const handlePrint = () => {
    window.print();
  };

  const saleDate = sale.createdAt || sale.fecha || new Date();
  const formattedDate = format(new Date(saleDate), "dd 'de' MMMM, yyyy HH:mm", { locale: es });

  const saleItems: SaleItem[] = sale.sale_items || sale.items || [];
  
  const taxRate = systemSettings?.taxRate || 16;
  const taxFactor = 1 + (taxRate / 100);
  const totalVES = (sale.total || 0) * bcvRate;
  const subtotalVES = totalVES / taxFactor;
  const taxVES = totalVES - subtotalVES;

  return (
    <Portal>
      <div className={styles.overlay}>
        <div className={styles.modal}>
          <div className={styles.header}>
            <div className={styles.titleGroup}>
              <Printer className={styles.icon} />
              <h3>{t('sales.ticket.title', 'Comprobante de Venta')}</h3>
            </div>
            <button onClick={onClose} className={styles.closeBtn}>
              <X size={20} />
            </button>
          </div>

          <div className={styles.scrollArea}>
            <div className={styles.ticket} ref={printRef} id="printable-ticket">
              <div className={styles.ticketHeader}>
                {systemSettings?.showLogoOnTicket && systemSettings?.businessLogo && (
                  <div className={styles.logoContainer}>
                    <img src={systemSettings.businessLogo} alt="Logo" className={styles.ticketLogo} />
                  </div>
                )}
                <div className={styles.companyInfo}>
                  <p className={styles.companyName}>{systemSettings?.businessName || 'StockMaster Pro'}</p>
                  <p>RIF: {systemSettings?.businessId || 'N/A'}</p>
                  <p>{systemSettings?.businessAddress || ''}</p>
                  <p>Telf: {systemSettings?.businessPhone || ''}</p>
                </div>
                <div className={styles.ticketMeta}>
                  <p className={styles.ticketId}>Ticket #{sale.id}</p>
                  <p className={styles.date}>{formattedDate}</p>
                </div>
              </div>

              <div className={styles.divider} />

              {sale.client && (
                <div className={styles.section}>
                  <p className={styles.sectionTitle}>{t('sales.ticket.client', 'Cliente')}</p>
                  <p className={styles.clientName}>{sale.client.nombre}</p>
                  <p className={styles.clientInfo}>RIF/CI: {sale.client.rif || 'V-00000000-0'}</p>
                  {sale.client.telefono && <p className={styles.clientInfo}>Telf: {sale.client.telefono}</p>}
                </div>
              )}

              <div className={styles.divider} />

              <div className={styles.itemsList}>
                <div className={styles.itemHeader}>
                  <span>{t('sales.ticket.desc', 'Descripción')}</span>
                  <span className={styles.qty}>{t('sales.ticket.qty', 'Cant.')}</span>
                  <span className={styles.price}>{t('sales.ticket.total', 'Total')}</span>
                </div>
                {saleItems.map((item, idx) => {
                  const name = item.product?.nombre || item.product?.name || item.nombre || t('sales.ticket.product', 'Producto');
                  const qty = item.cantidad || item.quantity || 0;
                  const price = item.precioUnitario || item.precio || 0;
                  const subtotal = item.subtotal || (qty * price);

                  return (
                    <div key={idx} className={styles.itemRow}>
                      <div className={styles.itemInfo}>
                        <p className={styles.itemName}>{name}</p>
                        <p className={styles.itemUnitPrice}>
                          {formatPriceVES(price * bcvRate)} c/u
                        </p>
                      </div>
                      <span className={styles.qty}>x{qty}</span>
                      <span className={styles.price}>
                        {formatPriceVES(subtotal * bcvRate)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className={styles.divider} />

              <div className={styles.totalsSection}>
                <div className={styles.totalRow}>
                  <span>{t('sales.ticket.subtotal', 'Subtotal')}</span>
                  <span>{formatPriceVES(subtotalVES)}</span>
                </div>
                <div className={styles.totalRow}>
                  <span>{t('sales.ticket.tax', 'IVA')} ({taxRate}%)</span>
                  <span>{formatPriceVES(taxVES)}</span>
                </div>
                <div className={styles.totalRow}>
                  <span style={{ fontStyle: 'italic', fontSize: '0.7rem' }}>Tasa BCV</span>
                  <span style={{ fontStyle: 'italic', fontSize: '0.7rem' }}>{bcvRate.toFixed(2)} Bs/$</span>
                </div>
                <div className={styles.grandTotal}>
                  <span>{t('sales.ticket.grand_total', 'TOTAL')}</span>
                  <span>{formatPriceVES(totalVES)}</span>
                </div>
                {systemSettings?.showUSDOnTicket && (
                  <div className={styles.usdTotal}>
                    <span>Equivalente en USD:</span>
                    <span>${(sale.total || 0).toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className={styles.divider} />

              <div className={styles.ticketFooter}>
                <p className={styles.paymentMethod}>
                  {t('sales.ticket.payment', 'Método de Pago')}: {sale.metodoPago}
                </p>
                <p className={styles.thanks}>{systemSettings?.ticketMessage || '¡Gracias por su compra!'}</p>
                <p className={styles.website}>{systemSettings?.ticketFooter || ''}</p>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button onClick={handlePrint} className={styles.printBtn}>
              <Printer size={18} />
              {t('common.print', 'Imprimir')}
            </button>
            <button onClick={onClose} className={styles.doneBtn}>
              {t('common.close', 'Cerrar')}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};

export default SaleTicketModal;