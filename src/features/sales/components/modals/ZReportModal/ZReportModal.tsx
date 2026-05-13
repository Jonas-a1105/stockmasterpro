import React, { useMemo, useCallback } from 'react';
import { FileText, X, Printer, Check, History } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { Modal } from '@/components/shared/Modal/Modal';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './ZReportModal.module.css';

interface SaleData {
  id: number;
  total: number;
  metodoPago?: string;
  fecha?: string;
}

interface Movement {
  id: number;
  type: 'IN' | 'OUT';
  amount: number;
  description: string;
}

interface SessionUser {
  nombre?: string;
}

interface SessionSummaries {
  totalSalesCash?: number;
  totalExpensesCash?: number;
  totalCreditSales?: number;
  totalAbonosClients?: number;
  totalCreditPurchases?: number;
  totalPagosSuppliers?: number;
  methodBreakdown?: Array<{
    method: string;
    total: number;
    count: number;
    counted?: number;
    difference?: number;
  }>;
}

interface SessionData {
  id: number;
  sales?: SaleData[];
  movements?: Movement[];
  summaries?: SessionSummaries;
  openingTime?: string;
  closingTime?: string;
  user?: SessionUser;
  initialAmount?: number;
  expectedAmount?: number;
  actualAmount?: number;
  difference?: number;
}

interface ZReportModalProps {
  // This component gets data from store
}

export const ZReportModal: React.FC = () => {
  const { modals, closeModal, systemSettings } = useStore();
  const { isOpen, session } = (modals as { zReport?: { isOpen: boolean; session?: SessionData } })?.zReport || {};

  if (!isOpen || !session) return null;

  const bcvRate = useMemo(() =>
    systemSettings?.exchangeRateMode === 'auto'
      ? systemSettings?.automaticExchangeRate
      : systemSettings?.manualExchangeRate || 1,
  [systemSettings]);

  const business = useMemo(() => ({
    name: systemSettings?.businessName || 'Mi Negocio',
    id: systemSettings?.businessId || '',
    address: systemSettings?.businessAddress || '',
    phone: systemSettings?.businessPhone || '',
  }), [systemSettings]);

  const salesList = useMemo(() => session.sales || [], [session.sales]);
  const movements = useMemo(() => session.movements || [], [session.movements]);

  const totalSalesAmount = useMemo(() => 
    salesList.reduce((s, sale) => s + (sale.total || 0), 0),
  [salesList]);

  const totalSalesCash = session.summaries?.totalSalesCash || 0;
  const totalExpensesCash = session.summaries?.totalExpensesCash || 0;

  // Use breakdown from session if available, otherwise calculate from sales
  const paymentBreakdown = useMemo(() => {
    if (session.summaries?.methodBreakdown && session.summaries.methodBreakdown.length > 0) {
      return session.summaries.methodBreakdown;
    }
    
    // Fallback to manual calculation
    const methods: Record<string, { count: number; total: number }> = {};
    salesList.forEach((sale) => {
      const method = sale.metodoPago || 'Efectivo';
      if (!methods[method]) methods[method] = { count: 0, total: 0 };
      methods[method].count += 1;
      methods[method].total += sale.total || 0;
    });
    
    return Object.entries(methods).map(([method, info]) => ({
      method,
      total: info.total,
      count: info.count
    }));
  }, [session.summaries, salesList]);

  const totalIn = useMemo(() => 
    movements.filter((m) => m.type === 'IN').reduce((s, m) => s + m.amount, 0),
  [movements]);

  const totalOut = useMemo(() => 
    movements.filter((m) => m.type === 'OUT').reduce((s, m) => s + m.amount, 0),
  [movements]);

  const openTime = session.openingTime ? new Date(session.openingTime) : null;
  const closeTime = session.closingTime ? new Date(session.closingTime) : null;
  const cashier = session.user?.nombre || 'N/A';
  const diff = session.difference || 0;

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleClose = useCallback(() => {
    closeModal('zReport');
  }, [closeModal]);

  const formatDateTime = (d: Date | null) => {
    if (!d) return '—';
    return d.toLocaleString('es-VE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Portal>
      <Modal 
        isOpen={isOpen} 
        onClose={handleClose}
        maxWidth="max-w-md"
      >
        <Modal.Header 
          title="Reporte Z — Cierre de Caja"
          icon={FileText}
          onClose={handleClose}
        />

        <Modal.Body className={styles.scrollArea}>
          <div className={styles.ticket} id="z-report-ticket">
            <div className={styles.ticketHeader}>
              <span className={styles.companyName}>{business.name}</span>
              <span className={styles.reportTitle}>Reporte Z</span>
              <div className={styles.companyInfo}>
                {business.id && <div>{business.id}</div>}
                {business.address && <div>{business.address}</div>}
                {business.phone && <div>Tel: {business.phone}</div>}
              </div>
            </div>

            <div className={styles.dividerDouble} />

            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Cajero:</span>
                <span className={styles.metaValue}>{cashier}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Sesión #:</span>
                <span className={styles.metaValue}>{session.id}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Apertura:</span>
                <span className={styles.metaValue}>{formatDateTime(openTime)}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Cierre:</span>
                <span className={styles.metaValue}>{formatDateTime(closeTime)}</span>
              </div>
            </div>

            <div className={styles.divider} />

            <div className={styles.summarySection}>
              <div className={styles.sectionTitle}>Resumen de Caja (EFECTIVO)</div>
              <div className={styles.summaryRow}>
                <span>Fondo Inicial:</span>
                <span>{formatPrice(session.initialAmount || 0)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Ventas en Efectivo:</span>
                <span className={styles.positive}>+{formatPrice(totalSalesCash)}</span>
              </div>
              {totalIn > 0 && (
                <div className={styles.summaryRow}>
                  <span>Ingresos (Abonos/Otros):</span>
                  <span className={styles.positive}>+{formatPrice(totalIn)}</span>
                </div>
              )}
              {(totalOut > 0 || totalExpensesCash > 0) && (
                <div className={styles.summaryRow}>
                  <span>Egresos / Gastos:</span>
                  <span className={styles.negative}>-{formatPrice(totalOut + totalExpensesCash)}</span>
                </div>
              )}

              <div className={styles.divider} />

              <div className={`${styles.summaryRow} ${styles.highlight}`}>
                <span>Esperado:</span>
                <span>{formatPrice(session.expectedAmount || 0)}</span>
              </div>
              <div className={`${styles.summaryRow} ${styles.highlight}`}>
                <span>Contado:</span>
                <span>{formatPrice(session.actualAmount || 0)}</span>
              </div>

              <div className={`${styles.diffBox} ${diff >= 0 ? styles.diffOk : styles.diffWarn}`}>
                Diferencia: {formatPrice(diff)}
                {diff === 0 && ' ✓ CUADRE PERFECTO'}
              </div>
            </div>

            <div className={styles.divider} />

            <div className={styles.summarySection}>
              <div className={styles.sectionTitle}>Resumen de Créditos y Pagos</div>
              <div className={styles.summaryRow}>
                <span>Ventas a Crédito:</span>
                <span className={styles.negative}>-{formatPrice(session.summaries?.totalCreditSales || 0)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Abonos Recibidos:</span>
                <span className={styles.positive}>+{formatPrice(session.summaries?.totalAbonosClients || 0)}</span>
              </div>
              <div className={styles.divider} style={{ margin: '4px 0', borderStyle: 'dotted' }} />
              <div className={styles.summaryRow}>
                <span>Compras a Crédito:</span>
                <span className={styles.negative}>-{formatPrice(session.summaries?.totalCreditPurchases || 0)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Pagos Realizados:</span>
                <span className={styles.positive}>+{formatPrice(session.summaries?.totalPagosSuppliers || 0)}</span>
              </div>
            </div>

            <div className={styles.divider} />

            <div className={styles.summarySection}>
              <div className={styles.sectionTitle}>Equivalente Bs (Tasa: {bcvRate})</div>
              <div className={styles.summaryRow}>
                <span>Total Ventas:</span>
                <span>{formatPriceVES(totalSalesAmount * bcvRate)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Esperado:</span>
                <span>{formatPriceVES((session.expectedAmount || 0) * bcvRate)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Contado:</span>
                <span>{formatPriceVES((session.actualAmount || 0) * bcvRate)}</span>
              </div>
            </div>

            <div className={styles.divider} />

            <div className={styles.summarySection}>
              <div className={styles.sectionTitle}>Desglose por Método de Pago</div>
              {paymentBreakdown.map((info) => (
                <div key={info.method} className={styles.summaryRow}>
                  <span>{info.method} ({info.count}):</span>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span>{formatPrice(info.total)}</span>
                    {info.counted !== undefined && info.counted !== info.total && (
                      <span className={info.difference && info.difference < 0 ? styles.negative : styles.positive} style={{ fontSize: '0.65rem' }}>
                        Contado: {formatPrice(info.counted)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {movements.length > 0 && (
              <>
                <div className={styles.divider} />
                <div className={styles.sectionTitle}>Movimientos de Caja</div>
                <div className={styles.movementsList}>
                  {movements.map((mov) => (
                    <div key={mov.id} className={styles.movementRow}>
                      <span>
                        {mov.type === 'IN' ? '↑' : '↓'} {mov.description}
                      </span>
                      <span className={mov.type === 'IN' ? styles.positive : styles.negative}>
                        {mov.type === 'IN' ? '+' : '-'}{formatPrice(mov.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {salesList.length > 0 && (
              <>
                <div className={styles.divider} />
                <div className={styles.sectionTitle}>Detalle de Ventas</div>
                <table className={styles.salesTable}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Hora</th>
                      <th>Método</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesList.map((sale, idx) => (
                      <tr key={sale.id}>
                        <td>{idx + 1}</td>
                        <td>{formatTime(sale.fecha)}</td>
                        <td>{sale.metodoPago || '—'}</td>
                        <td>{formatPrice(sale.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            <div className={styles.dividerDouble} />

            <div className={styles.ticketFooter}>
              <div className={styles.thanks}>Fin del Reporte Z</div>
              <div>Generado: {new Date().toLocaleString('es-VE')}</div>
              <div>StockMaster Pro</div>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <button className={styles.doneBtn} onClick={handleClose}>
            Cerrar
          </button>
          <button className={styles.printBtn} onClick={handlePrint}>
            <Printer size={18} />
            Imprimir
          </button>
        </Modal.Footer>
      </Modal>
    </Portal>
  );
};

export default ZReportModal;
