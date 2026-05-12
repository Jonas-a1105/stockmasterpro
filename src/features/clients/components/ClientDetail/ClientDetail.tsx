import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit3, User, MapPin, Phone,
  Mail, Calendar, Wallet, History, CreditCard,
  Printer, TrendingUp, Download, ArrowRight
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { StatusBadge } from '@/components/shared/StatusBadge/StatusBadge';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { useMemo } from 'react';
import { LoadingOverlay } from '@/components/shared';
import { useClientDetailQuery, useClientTransactionsQuery } from '@/features/clients/services/useContacts';
import styles from './ClientDetail.module.css';

interface Client {
  id: number | string;
  nombre: string;
  rif: string;
  tipoIdentificacion?: string;
  estado: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  saldo: number;
  tasa?: number;
  totalCompras: number;
  limiteCredito?: number;
  eficiencia?: number;
  promedioPago?: number;
  ultimaCompra?: string;
}

interface Transaction {
  clientId: number | string;
  fecha: string;
  descripcion: string;
  tipo: string;
  monto: number;
}

export const ClientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const openModal = useStore(state => state.openModal);

  const clientId = parseInt(id as string);
  const { data: client, isLoading: clientLoading, isError: clientError } = useClientDetailQuery(clientId);
  const { data: transactionsData, isLoading: transactionsLoading } = useClientTransactionsQuery(clientId);

  if (clientLoading) return <LoadingOverlay isLoading={true} />;

  if (clientError || !client) return (
    <div className={styles.loadingContainer}>
      <div className={styles.loadingContent}>
        <User className="mx-auto h-12 w-12 text-slate-300 mb-4" />
        <p className="matte-label text-slate-500">{t('clients.detail.not_found')}</p>
        <button onClick={() => navigate('/clients')} className="mt-4 text-brand">
          {t('common.actions.back')}
        </button>
      </div>
    </div>
  );

  const transactions = (transactionsData || []) as Transaction[];
  const clientTransactions = transactions;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            onClick={() => navigate('/clients')}
            className={styles.backButton}
          >
            <ArrowLeft size={22} className="matte-btn-back-icon" />
          </button>
          <div>
            <div className={styles.headerMeta}>
              <span className={`${styles.headerLabelBrand} text-brand`}>{t('clients.detail.title_label')}</span>
              <span className={styles.headerSeparator}>|</span>
              <span className={`${styles.headerLabelMuted} text-slate-400`}>{t(`common.labels.identification_types.${client.tipoIdentificacion || 'RIF'}`)}: {client.rif}</span>
            </div>
            <h1 className={`${styles.headerTitle} ${styles.headerTitleSize}`}>
              {client.nombre}
              <StatusBadge estado={client.estado} />
            </h1>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            onClick={() => openModal('clientStatement', client)}
            className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
          >
            <Download size={18} className={styles.actionIcon} />
            <span className="text-sm">{t('clients.detail.btn_export')}</span>
          </button>

          <button
            className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
          >
            <Printer size={18} className={styles.actionIcon} />
            <span className="text-sm">{t('clients.detail.btn_print')}</span>
          </button>

          <div className={styles.actionDivider}></div>

          <button
            onClick={() => openModal('clientForm', client, 'edit')}
            className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
          >
            <Edit3 size={18} className={styles.actionIcon} />
            <span className="text-sm">{t('clients.detail.btn_edit')}</span>
          </button>

          <button
            onClick={() => openModal('clientPayment', client)}
            className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
          >
            <CreditCard size={18} />
            <span className="text-sm">{t('clients.detail.btn_payment')}</span>
          </button>
        </div>
      </header>

      <div className={styles.mainLayout}>
        <div className={styles.leftColumn}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleRow}>
                <div className={styles.cardIconBox}>
                  <History size={20} />
                </div>
                <h2 className={`${styles.cardTitleSize}`}>{t('clients.detail.movements_title')}</h2>
              </div>
              <button
                onClick={() => openModal('clientStatement', client)}
                className={styles.cardActionBtn}
              >
                {t('clients.detail.btn_statement')} <ArrowRight size={14} />
              </button>
            </div>

            <div className={`${styles.tableContainer} custom-scrollbar`}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeader}>
                    <th className={styles.tableHeaderCell}>{t('clients.detail.th_date')}</th>
                    <th className={styles.tableHeaderCell}>{t('clients.detail.th_doc')}</th>
                    <th className={styles.tableHeaderCell}>{t('clients.detail.th_amount')}</th>
                    <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellLast}`}>{t('clients.detail.th_balance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionsLoading ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        {t('clients.detail.loading_movements', { defaultValue: 'Cargando movimientos...' })}
                      </td>
                    </tr>
                  ) : useMemo(() => {
                    const safeTransactions = Array.isArray(transactions) ? transactions : [];
                    return [...safeTransactions]
                      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                      .slice(0, 5);
                  }, [transactions]).map((t_item, i) => (
                    <tr key={i} className={styles.tableBodyRow}>
                      <td className={styles.tableCell}>
                        {new Date(t_item.fecha).toLocaleDateString(i18n.language === 'es' ? 'es-ES' : 'en-US', { day: '2-digit', month: 'short' })}
                      </td>
                      <td className={styles.tableCell}>
                        <span className={styles.tableCellName}>{t_item.descripcion}</span>
                      </td>
                      <td className={styles.tableCell}>
                        <span className={`${styles.tableCellBadge} ${
                          t_item.tipo === 'VENTA' ? styles.badgeVenta :
                          t_item.tipo === 'PAGO' ? styles.badgePago :
                          styles.badgeDefault
                        }`}>
                          {t(`common.transaction_types.${t_item.tipo.toLowerCase()}`)}
                        </span>
                      </td>
                      <td className={`${styles.tableCell} ${styles.tableCellAmount} ${
                        t_item.tipo === 'VENTA' ? styles.amountVenta : styles.amountPago
                      }`}>
                        {t_item.tipo === 'PAGO' ? '-' : ''}{formatPrice(Math.abs(t_item.monto))}
                      </td>
                    </tr>
                  ))}
                  {!transactionsLoading && transactions.length === 0 && (
                    <tr>
                      <td colSpan={4} className={styles.tableEmpty}>
                        <div className={styles.tableEmptyContent}>
                          <History size={48} className="text-slate-400 mb-4" />
                          <p className="matte-label text-slate-500">{t('clients.detail.empty_movements')}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricHeader}>
                <div className={`${styles.metricIcon} ${styles.metricIconBlue}`}><TrendingUp size={20} /></div>
                <h3 className="matte-card-title">{t('clients.detail.behavior_title')}</h3>
              </div>
              <div className={styles.metricContent}>
                <div className={styles.metricRow}>
                  <span className={`${styles.metricLabel} text-slate-400`}>{t('clients.detail.payment_freq')}</span>
                  <span className={styles.metricValue}>{client.eficiencia || 100}% {t('clients.detail.efficiency')}</span>
                </div>
                <div className={styles.progressBar}>
                  <div className={styles.progressBarFill} style={{ '--progress': `${client.eficiencia || 100}%` } as React.CSSProperties}></div>
                </div>
              </div>
              <div className={styles.metricFooter}>
                <span className={styles.metricFooterLabel}>{t('clients.detail.avg_days')}</span>
                <span className={styles.metricFooterValue}>{client.promedioPago || 0} {t('clients.detail.days_unit')}</span>
              </div>
            </div>

            <div className={`${styles.metricCard} ${styles.metricCardFlex}`}>
              <div>
                <div className={styles.metricHeader}>
                   <div className={`${styles.metricIcon} ${styles.metricIconAmber}`}><Calendar size={20} /></div>
                   <h3 className="matte-card-title">{t('clients.detail.last_op_title')}</h3>
                </div>
                <div className="flex items-center gap-4 py-2">
                  <div className={styles.lastPurchaseValue}>{(client.ultimaCompra || '---').split(' ')[1] || '---'}</div>
                  <div className={styles.lastPurchaseMeta}>
                    <span className={`matte-label text-slate-400 block`}>{(client.ultimaCompra || '').split(' ')[0] || ''}</span>
                    <span className="matte-label text-slate-600 block">{t('clients.detail.days_passed')}</span>
                  </div>
                </div>
              </div>
              <button className={styles.lastPurchaseBtn}>
                {t('clients.detail.btn_print_history')}
              </button>
            </div>
          </div>
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.financeCard}>
            <div className={styles.financeGlowTop}></div>
            <div className={styles.financeGlowBottom}></div>

            <div className={styles.financeContent}>
              <div className={styles.financeHeader}>
                <div className={styles.financeIconBox}><Wallet size={24} /></div>
                <span className={`${styles.financeLabel} underline decoration-brand underline-offset-4`}>{t('clients.detail.finance_title')}</span>
              </div>

              <div className={styles.financeMain}>
                <span className={styles.financeMainLabel}>{t('clients.detail.receivable_label')}</span>
                <div className={styles.financeMainValue}>
                  <div className={styles.financeAmount}>{formatPrice(client.saldo)}</div>
                  <div className={styles.financeAmountVes}>{formatPriceVES(client.saldo * (client.tasa || 60))}</div>
                </div>
              </div>

              <div className={styles.financeDetails}>
                <div className={styles.financeRow}>
                  <span className={styles.financeRowLabel}>{t('clients.detail.billed_label')}</span>
                  <div className={styles.financeRowValue}>
                    <span className={styles.financeRowAmount}>{formatPrice(client.totalCompras)}</span>
                    <span className={styles.financeRowAmountVes}>{formatPriceVES(client.totalCompras * (client.tasa || 60))}</span>
                  </div>
                </div>
                <div className={styles.financeRow}>
                  <span className={styles.financeRowLabel}>{t('clients.detail.credit_limit')}</span>
                  <span className={styles.financeCredit}>{formatPrice(client.limiteCredito || 0)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.contactCard}>
            <h3 className={`matte-card-title ${styles.contactTitle} !text-sm`}>
              <div className={styles.contactDot}></div>
              {t('clients.detail.contact_title')}
            </h3>

            <div className={styles.contactList}>
              <div className={styles.contactItem}>
                <div className={styles.contactItemIcon}><Mail size={18} /></div>
                <div className={styles.contactItemContent}>
                  <span className={styles.contactItemLabel}>{t('clients.detail.email_label')}</span>
                  <span className={styles.contactItemValue}>{client.email}</span>
                </div>
              </div>

              <div className={styles.contactItem}>
                <div className={styles.contactItemIcon}><Phone size={18} /></div>
                <div className={styles.contactItemContent}>
                  <span className={styles.contactItemLabel}>{t('clients.detail.phone_label')}</span>
                  <span className={styles.contactItemValue}>{client.telefono}</span>
                </div>
              </div>

              <div className={styles.contactItem}>
                <div className={styles.contactItemIcon}><MapPin size={18} /></div>
                <div className={styles.contactItemContent}>
                  <span className={styles.contactItemLabel}>{t('clients.detail.address_label')}</span>
                  <span className={`${styles.contactItemValue} ${styles.contactItemAddress}`}>{client.direccion}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDetail;