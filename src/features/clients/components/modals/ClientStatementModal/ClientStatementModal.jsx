import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Download, Printer, ArrowUpRight, ArrowDownRight, History } from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { formatPrice } from '@/utils/formatters.js';
import { Modal } from '@/components/shared';
import styles from './ClientStatementModal.module.css';

export const ClientStatementModal = () => {
  const { modals, closeModal, selectedClient, transactions } = useStore();
  const { t } = useTranslation('common');
  const isOpen = modals.clientStatement?.isOpen;
  const client = modals.clientStatement?.client || selectedClient;

  if (!isOpen || !client) return null;

  const clientTransactions = transactions.filter(t => t.clientId === client.id);

  const totals = clientTransactions.reduce((acc, trans) => {
    const isPayment = trans.tipo === 'Pago';
    // Clean string for numeric calculation if necessary
    const amount = parseFloat(String(trans.monto).replace(/[^0-9.-]+/g, '')) || 0;
    
    if (isPayment) {
      acc.payments += Math.abs(amount);
    } else {
      acc.billed += Math.abs(amount);
    }
    return acc;
  }, { billed: 0, payments: 0 });

  return (
    <Modal
      isOpen={true}
      onClose={() => closeModal('clientStatement')}
      className={styles.modalContainer}
    >
      <Modal.Header 
        title={t('modals.client_statement.title')}
        subtitle={client.nombre}
        icon={History}
        iconStyle="bg-brand text-white shadow-brand/20"
        onClose={() => closeModal('clientStatement')}
      >
        <button className={styles.headerBtnPrint}>
          <Printer size={18} /> <span className={styles.headerBtnText}>{t('modals.client_statement.btn_print')}</span>
        </button>
        <button className={styles.headerBtnPdf}>
          <Download size={18} /> <span className={styles.headerBtnText}>{t('modals.client_statement.btn_pdf')}</span>
        </button>
      </Modal.Header>

      <Modal.Body className={styles.body}>
        {/* Summary Cards */}
        <div className={styles.summaryGrid}>
          <div className={`${styles.summaryCard} ${styles.summaryCardBilled}`}>
            <span className={`matte-label text-slate-400 block mb-1`}>{t('modals.client_statement.summary.total_billed')}</span>
            <div className={styles.summaryValue}>{formatPrice(totals.billed)}</div>
          </div>
          <div className={`${styles.summaryCard} ${styles.summaryCardPayments}`}>
            <span className={`matte-label text-emerald-600 block mb-1`}>{t('modals.client_statement.summary.payments_received')}</span>
            <div className={`${styles.summaryValue} ${styles.summaryValueEmerald}`}>{formatPrice(totals.payments)}</div>
          </div>
          <div className={`${styles.summaryCard} ${styles.summaryCardBalance}`}>
            <span className={`matte-label text-brand block mb-1`}>{t('modals.client_statement.summary.final_balance')}</span>
            <div className={`${styles.summaryValue} ${styles.summaryValueBrand}`}>{formatPrice(client.saldo)}</div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className={styles.tableContainer}>
          <h3 className={styles.tableTitle}>{t('modals.client_statement.transactions.title')}</h3>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr className={styles.tableHeader}>
                  <th className={styles.tableHeaderCell}>{t('modals.client_statement.transactions.col_date')}</th>
                  <th className={styles.tableHeaderCell}>{t('modals.client_statement.transactions.col_desc')}</th>
                  <th className={styles.tableHeaderCell}>{t('modals.client_statement.transactions.col_type')}</th>
                  <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('modals.client_statement.transactions.col_amount')}</th>
                  <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('modals.client_statement.transactions.col_partial_balance')}</th>
                </tr>
              </thead>
              <tbody className={styles.tableBody}>
                {clientTransactions.map((t) => (
                  <tr key={t.id} className={styles.tableRow}>
                    <td className={styles.tableCell}>
                      <div className={styles.tableCellDate}>
                        <div className={`${styles.tableDot} ${t.tipo === 'Pago' ? styles.tableDotPayment : styles.tableDotInvoice}`}></div>
                        <span className={styles.tableDateText}>
                          {t.fecha ? new Date(t.fecha).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                        </span>
                      </div>
                    </td>
                    <td className={styles.tableCell}>
                      <span className={styles.tableDesc}>{t.desc}</span>
                    </td>
                    <td className={styles.tableCell}>
                      <span className={`${styles.tableBadge} ${t.tipo === 'Pago' ? styles.tableBadgePayment : styles.tableBadgeInvoice}`}>
                        {t.tipo === 'Pago' ? t('modals.client_statement.transactions.type_payment') : t('modals.client_statement.transactions.type_invoice')}
                      </span>
                    </td>
                    <td className={`${styles.tableCell} ${styles.tableAmount} ${String(t.monto).includes('-') ? styles.tableAmountNegative : styles.tableAmountPositive}`}>
                      {formatPrice(t.monto)}
                    </td>
                    <td className={`${styles.tableCell} ${styles.tableBalance}`}>
                      {formatPrice(t.saldo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {clientTransactions.length === 0 && (
            <div className={styles.tableEmpty}>
              <FileText size={48} className={styles.tableEmptyIcon} />
              <p className={`matte-label text-slate-400`}>{t('modals.client_statement.transactions.empty')}</p>
            </div>
          )}
        </div>
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <p className={styles.footerText}>
          {t('modals.client_statement.footer.generated_by')} <span className={styles.footerBrand}>StockMaster Pro v2026</span>
        </p>
        <div className="flex items-center gap-4">
          <div className={styles.legend}>
            <ArrowUpRight size={14} className={styles.legendIconInvoice} />
            <span className={`matte-label text-slate-600`}>{t('modals.client_statement.footer.legend_invoices')}</span>
          </div>
          <div className={styles.legend}>
            <ArrowDownRight size={14} className={styles.legendIconPayment} />
            <span className={`matte-label text-slate-600`}>{t('modals.client_statement.footer.legend_payments')}</span>
          </div>
        </div>
      </Modal.Footer>
    </Modal>
  );
};
