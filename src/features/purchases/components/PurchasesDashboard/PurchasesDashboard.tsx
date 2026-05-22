import React, { useState, useMemo } from 'react';
import {
  Search, Briefcase, Filter,
  TrendingUp, DollarSign, ShoppingBag,
  ChevronRight, Package,
  CreditCard, Clock,
  FileText, Download, Plus, Truck, Camera
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { SyncIndicator } from '@/components/shared/SyncIndicator/SyncIndicator';
import { LoadingOverlay } from '@/components/shared/LoadingOverlay/LoadingOverlay';
import { useStore } from '@/store/useStore';
import { usePurchasesQuery } from '@/features/purchases/services/usePurchases';
import { formatPrice } from '@/utils/formatters';
import { OCRInvoiceModal } from '../modals/OCRInvoiceModal/OCRInvoiceModal';
import styles from './PurchasesDashboard.module.css';

interface PurchaseItem {
  productNombre: string;
  sku: string;
  cantidad: number;
  costo_unitario: number;
  subtotal: number;
}

interface Purchase {
  id: number;
  supplierNombre: string;
  fecha: string;
  metodoPago: string;
  total: number;
  items?: PurchaseItem[];
  notas?: string;
}

export const PurchasesDashboard = () => {
  const navigate = useNavigate();
  const purchasesTab = useStore(state => state.purchasesTab);
  const setPurchasesTab = useStore(state => state.setPurchasesTab);
  const openModal = useStore(state => state.openModal);
  const suppliers = useStore(state => state.suppliers);

  const { t } = useTranslation();

  const { data: purchasesData, isLoading: purchasesLoading, isFetching: purchasesFetching } = usePurchasesQuery();
  const purchases = (Array.isArray(purchasesData) ? purchasesData : []) as Purchase[];

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showOCR, setShowOCR] = useState(false);

  const handleExport = () => {
    const headers = [
      t('exports.columns.id'),
      t('exports.columns.supplier'),
      t('exports.columns.date'),
      t('exports.columns.method'),
      t('exports.columns.total'),
      t('exports.labels.detail')
    ];
    const rows = filteredPurchases.map(p => [
      `ORD-${String(p.id).padStart(4, '0')}`,
      p.supplierNombre,
      p.fecha,
      p.metodoPago,
      String(p.total),
      p.notas || ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${t('exports.filenames.purchases')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = useMemo(() => {
    const total = purchases.reduce((acc, p) => acc + (p.total || 0), 0);
    const count = purchases.length;
    return { total, count };
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    let filtered = [...purchases];

    if (purchasesTab === 'transferencia') filtered = filtered.filter(p => p.metodoPago === 'TRANSFERENCIA');
    if (purchasesTab === 'efectivo') filtered = filtered.filter(p => p.metodoPago === 'EFECTIVO');
    if (purchasesTab === 'credito') filtered = filtered.filter(p => p.metodoPago === 'CRÉDITO');

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        (p.supplierNombre && p.supplierNombre.toLowerCase().includes(q)) ||
        (p.referencia && p.referencia.toLowerCase().includes(q)) ||
        String(p.id).includes(q) ||
        (p.items && p.items.some(i => i.productNombre && i.productNombre.toLowerCase().includes(q)))
      );
    }

    return filtered;
  }, [purchases, purchasesTab, searchQuery]);

  const getPaymentKey = (m: string) => {
    const method = (m || '').toUpperCase();
    if (method.includes('EFECTIVO')) return 'cash';
    if (method.includes('TRANSFERENCIA')) return 'transfer';
    if (method.includes('CREDITO') || method.includes('CRÉDITO')) return 'credit';
    return 'cash';
  };

  const getPaymentIcon = (m: string) => {
    const key = getPaymentKey(m);
    switch (key) {
      case 'cash': return <DollarSign size={14} />;
      case 'transfer': return <CreditCard size={14} />;
      case 'credit': return <Clock size={14} />;
      default: return <Briefcase size={14} />;
    }
  };

  const getPaymentStyle = (m: string) => {
    const key = getPaymentKey(m);
    switch (key) {
      case 'cash': return styles.paymentCash;
      case 'transfer': return styles.paymentTransfer;
      case 'credit': return styles.paymentCredit;
      default: return styles.paymentCash;
    }
  };

  return (
    <div className={`${styles.container} ${styles.animateIn}`}>
      <div className={styles.header}>
        <div className={styles.headerInner}>
          <h1 className={styles.title}>
            <ShoppingBag size={18} />
            {t('purchases.title')}
          </h1>
          <p className={styles.subtitle}>
            {t('purchases.subtitle')}
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            onClick={() => setShowOCR(true)}
            className={`${styles.headerBtn} ${styles.headerBtnPrimary}`}
          >
            <Camera size={14} />
            Escanear Factura
          </button>
          <button
            onClick={() => openModal('orderForm')}
            className={`${styles.headerBtn} ${styles.headerBtnDark}`}
          >
            <Plus size={14} />
            {t('purchases.actions.new_order')}
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIconWrap}>
            <TrendingUp size={20} />
          </div>
          <div>
            <span className={styles.statLabel}>{t('purchases.stats.total_investment')}</span>
            <div className={styles.statValue}>
              {formatPrice(stats.total)}
            </div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrap}>
            <ShoppingBag size={20} />
          </div>
          <div>
            <span className={styles.statLabel}>{t('purchases.stats.orders_generated')}</span>
            <div className={styles.statValue}>{stats.count}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIconWrap}>
            <Truck size={20} />
          </div>
          <div>
            <span className={styles.statLabel}>{t('purchases.stats.active_suppliers')}</span>
            <div className={styles.statValue}>{suppliers?.length || 0}</div>
          </div>
        </div>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <input
            type="text"
            placeholder={t('purchases.search_placeholder')}
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className={styles.tabsGroup}>
          {['todos', 'efectivo', 'transferencia', 'credito'].map(tab => (
            <button
              key={tab}
              onClick={() => setPurchasesTab(tab)}
              className={`${styles.tabItem} ${purchasesTab === tab ? styles.tabItemActive : ''}`}
            >
              {tab === 'todos' ? t('purchases.tabs.all') :
                tab === 'credito' ? t('purchases.tabs.credit') :
                  tab === 'efectivo' ? t('purchases.tabs.cash') :
                    t('purchases.tabs.transfer')}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.mainCard}>
        <SyncIndicator isFetching={purchasesFetching} hasData={purchases.length > 0} />
        <LoadingOverlay isLoading={purchasesLoading} hasData={purchases.length > 0} />

        {filteredPurchases.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Briefcase size={32} />
            </div>
            <p className={styles.emptyTitle}>{t('purchases.empty.title')}</p>
            <p className={styles.emptySubtitle}>{t('purchases.empty.subtitle')}</p>
          </div>
        ) : (
          <div className={styles.listContainer}>
            {filteredPurchases.map(order => {
              const isExpanded = expandedId === order.id;
              return (
                <div key={order.id} className={`${styles.orderCard} ${isExpanded ? styles.orderCardExpanded : ''}`}>
                  <div
                    className={styles.orderHeader}
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  >
                    <div className={`${styles.orderIcon} ${isExpanded ? styles.orderIconExpanded : styles.orderIconCollapsed}`}>
                      #
                    </div>
                    <div className={styles.orderDetails}>
                      <div className={styles.orderTitleRow}>
                        <span className={styles.orderId}>ORD-{String(order.id).padStart(4, '0')}</span>
                        <span className={styles.orderDate}>• {order.fecha}</span>
                      </div>
                      <h3 className={styles.orderSupplier}>{order.supplierNombre}</h3>
                      <div className={styles.orderMeta}>
                        <span className={`${styles.paymentBadge} ${getPaymentStyle(order.metodoPago)}`}>
                          {getPaymentIcon(order.metodoPago)}
                          <span className="capitalize">{t(`common.payment_methods.${getPaymentKey(order.metodoPago)}`)}</span>
                        </span>
                        <span className={styles.statusBadge}>{t('purchases.list.status_completed')}</span>
                      </div>
                    </div>
                    <div className={styles.orderAmount}>
                      <p className={styles.orderAmountLabel}>{t('purchases.list.amount')}</p>
                      <p className={styles.orderAmountValue}>{formatPrice(order.total)}</p>
                    </div>
                    <div className={`${styles.chevron} ${isExpanded ? styles.chevronExpanded : ''}`}>
                      <ChevronRight size={20} />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className={styles.expandedContent}>
                      <div className={styles.itemsTable}>
                        <table className={styles.table}>
                          <thead className={styles.tableHeader}>
                            <tr>
                              <th className={styles.tableHeaderCell}>{t('purchases.table.product')}</th>
                              <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellCenter}`}>{t('purchases.table.qty')}</th>
                              <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('purchases.table.cost')}</th>
                              <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('purchases.table.subtotal')}</th>
                            </tr>
                          </thead>
                          <tbody className={styles.tableBody}>
                            {order.items?.map((item, idx) => (
                              <tr key={idx} className={styles.tableRow}>
                                <td className={styles.tableCell}>
                                  <span className={styles.tableCellBold}>{item.productNombre}</span>
                                  <span className={styles.itemSku}>{item.sku}</span>
                                </td>
                                <td className={`${styles.tableCell} ${styles.tableHeaderCellCenter}`}>{item.cantidad}</td>
                                <td className={`${styles.tableCell} ${styles.tableCellRight} ${styles.tableCellMuted}`}>{formatPrice(item.costo_unitario)}</td>
                                <td className={`${styles.tableCell} ${styles.tableCellRight} ${styles.tableCellBold}`}>{formatPrice(item.subtotal)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {order.notas && (
                          <div className={styles.notesRow}>
                            " {order.notas} "
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={styles.sideActions}>
        <button
          onClick={() => navigate('/reports')}
          className={styles.sideBtn}
        >
          <FileText size={14} />
          {t('purchases.side.investment_report')}
          <ChevronRight size={14} className={styles.sideBtnArrow} />
        </button>
        <button
          onClick={handleExport}
          className={`${styles.sideBtn} ${styles.sideBtnDark}`}
        >
          <Download size={14} />
          {t('purchases.side.export_xlsx')}
          <ChevronRight size={14} className={styles.sideBtnArrow} />
        </button>
      </div>

      {showOCR && (
        <OCRInvoiceModal
          onClose={() => setShowOCR(false)}
          onConfirm={(data) => {
            console.log('Factura procesada:', data);
          }}
        />
      )}
    </div>
  );
};

export default PurchasesDashboard;
