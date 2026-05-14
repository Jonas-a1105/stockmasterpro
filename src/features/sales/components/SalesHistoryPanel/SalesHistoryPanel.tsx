import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  X, Search, FileText, Receipt, Clock, Printer,
  Loader2, ShoppingBag, Wallet, Eye, CheckCircle2
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice } from '@/utils/formatters';
import { useSalesQuery, useCashHistoryQuery, useCashSessionQuery, useValidateShadowSaleMutation } from '../../services/useSales';
import { SaleTicketModal } from '../modals/SaleTicketModal/SaleTicketModal';
import { ZReportModal } from '../modals/ZReportModal/ZReportModal';
import { Modal } from '@/components/shared/Modal/Modal';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './SalesHistoryPanel.module.css';
import clsx from 'clsx';

interface Sale {
  id: number;
  client?: {
    nombre: string;
  };
  fecha: string;
  createdAt?: string;
  metodoPago?: string;
  total: number;
}

interface CashSession {
  id: number;
  openingTime: string;
  closingTime?: string;
  expectedAmount?: number;
  difference?: number;
  _count?: {
    sales?: number;
  };
}

interface SalesHistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SalesHistoryPanel = ({ isOpen, onClose }: SalesHistoryPanelProps) => {
  const { openModal, isShadowMode } = useStore();
  const [activeTab, setActiveTab] = useState<'sales' | 'cash' | 'shadow'>('sales');
  const [search, setSearch] = useState('');
  const [ticketSale, setTicketSale] = useState<Sale | null>(null);

  const { data: salesData, isLoading: salesLoading } = useSalesQuery(
    activeTab === 'sales' ? { limit: 100, search: search || undefined, isShadow: false } : 
    activeTab === 'shadow' ? { limit: 100, search: search || undefined, isShadow: true } : {}
  );
  const { data: cashHistory = [], isLoading: cashLoading } = useCashHistoryQuery();
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const { data: sessionDetail } = useCashSessionQuery(selectedSessionId);

  const sales = useMemo(() => (salesData as { data: Sale[] })?.data || [], [salesData]);

  useEffect(() => {
    if (sessionDetail && selectedSessionId) {
      openModal('zReport', { session: sessionDetail });
      setSelectedSessionId(null);
    }
  }, [sessionDetail, selectedSessionId, openModal]);

  const getMethodClass = (method?: string) => {
    const m = (method || '').toUpperCase();
    if (m.includes('EFECT')) return styles.methodCash;
    if (m.includes('TARJE')) return styles.methodCard;
    if (m.includes('TRANS')) return styles.methodTransfer;
    if (m.includes('CRÉD') || m.includes('CRED')) return styles.methodCredit;
    return styles.methodDefault;
  };

  const formatDateShort = (dateStr?: string) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: '2-digit' });
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  };

  const handleSetTicketSale = useCallback((sale: Sale) => {
    setTicketSale(sale);
  }, []);

  const handleCloseTicket = useCallback(() => {
    setTicketSale(null);
  }, []);

  const handleSessionClick = useCallback((sessionId: number) => {
    setSelectedSessionId(sessionId);
  }, []);

  const validateShadowSaleMutation = useValidateShadowSaleMutation();

  const handleValidateShadow = async (saleId: number) => {
    try {
      await validateShadowSaleMutation.mutateAsync(saleId);
      // Optional notification could go here, but it's handled by mutation if set up.
    } catch (error) {
      console.error('Error validating shadow sale:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <Portal>
        <Modal 
          isOpen={isOpen} 
          onClose={onClose}
          maxWidth="max-w-2xl"
        >
          <Modal.Header 
            title="Historial de Transacciones"
            icon={Clock}
            onClose={onClose}
          />

          <div className={styles.tabs}>
            <button
              className={clsx(styles.tab, activeTab === 'sales' && styles.tabActive)}
              onClick={() => setActiveTab('sales')}
            >
              <Receipt size={14} />
              Ventas
            </button>
            <button
              className={clsx(styles.tab, activeTab === 'cash' && styles.tabActive)}
              onClick={() => setActiveTab('cash')}
            >
              <Wallet size={14} />
              Cierres de Caja
            </button>
            <button
              className={clsx(styles.tab, activeTab === 'shadow' && styles.tabActive)}
              onClick={() => setActiveTab('shadow')}
            >
              <Eye size={14} />
              Entrenamiento (Shadow)
            </button>
          </div>

          <Modal.Body className={styles.content}>
            {(activeTab === 'sales' || activeTab === 'shadow') && (
              <div className={styles.searchBar}>
                <div className={styles.searchWrapper}>
                  <Search size={14} className={styles.searchIcon} />
                  <input
                    className={styles.searchInput}
                    placeholder="Buscar por # de ticket o nombre de cliente..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className={styles.listArea}>
              {(activeTab === 'sales' || activeTab === 'shadow') && (
                <>
                  {salesLoading ? (
                    <div className={styles.loadingState}>
                      <Loader2 size={20} className={styles.spinner} />
                      Cargando ventas...
                    </div>
                  ) : sales.length === 0 ? (
                    <div className={styles.emptyState}>
                      <ShoppingBag size={40} className={styles.emptyIcon} />
                      <span>No hay ventas registradas</span>
                    </div>
                  ) : (
                    sales.map((sale) => (
                      <div key={sale.id} className={styles.saleRow}>
                        <span className={styles.saleId}>#{sale.id}</span>
                        <div>
                          <div className={styles.saleClient}>
                            {sale.client?.nombre || 'Cliente General'}
                          </div>
                          <div className={styles.saleDate}>
                            {formatDateShort(sale.fecha)} {formatTime(sale.createdAt || sale.fecha)}
                          </div>
                        </div>
                        <span className={clsx(styles.saleMethod, getMethodClass(sale.metodoPago))}>
                          {sale.metodoPago || '—'}
                        </span>
                        <span className={styles.saleTotal}>{formatPrice(sale.total)}</span>
                        {activeTab === 'shadow' && (
                           <button
                             className={clsx(styles.actionBtn, styles.textGreen600)}
                             title="Validar Venta Shadow"
                             onClick={() => handleValidateShadow(sale.id)}
                             disabled={validateShadowSaleMutation.isPending}
                           >
                             <CheckCircle2 size={15} />
                           </button>
                        )}
                        <button
                          className={styles.actionBtn}
                          title="Ver Ticket"
                          onClick={() => handleSetTicketSale(sale)}
                        >
                          <Printer size={15} />
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === 'cash' && (
                <>
                  {cashLoading ? (
                    <div className={styles.loadingState}>
                      <Loader2 size={20} className={styles.spinner} />
                      Cargando historial de caja...
                    </div>
                  ) : cashHistory.length === 0 ? (
                    <div className={styles.emptyState}>
                      <Wallet size={40} className={styles.emptyIcon} />
                      <span>No hay sesiones de caja registradas</span>
                    </div>
                  ) : (
                    (cashHistory as CashSession[]).map((session) => {
                      const diff = session.difference || 0;
                      const diffClass = diff > 0 ? styles.diffPositive : diff < 0 ? styles.diffNegative : styles.diffZero;
                      return (
                        <div key={session.id} className={styles.sessionRow}>
                          <span className={styles.sessionId}>#{session.id}</span>
                          <div className={styles.sessionInfo}>
                            <span className={styles.sessionDate}>
                              {formatDateShort(session.openingTime)}
                            </span>
                            <span className={styles.sessionTime}>
                              {formatTime(session.openingTime)} → {session.closingTime ? formatTime(session.closingTime) : 'Abierta'}
                            </span>
                          </div>
                          <span className={styles.sessionTotal}>
                            {formatPrice(session.expectedAmount || 0)}
                          </span>
                          <span className={styles.sessionSales}>
                            {session._count?.sales || 0} ventas
                          </span>
                          <button
                            className={styles.actionBtn}
                            title="Ver Reporte Z"
                            onClick={() => handleSessionClick(session.id)}
                          >
                            <FileText size={15} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </>
              )}
            </div>
          </Modal.Body>
        </Modal>
      </Portal>

      <SaleTicketModal
        isOpen={!!ticketSale}
        onClose={handleCloseTicket}
        sale={ticketSale}
      />
    </>
  );
};

export default SalesHistoryPanel;
