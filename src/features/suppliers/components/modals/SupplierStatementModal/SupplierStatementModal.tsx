import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Download, Printer, ArrowUpRight, ArrowDownRight, History, Loader2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatPrice } from '@/utils/formatters';
import { Modal } from '@/components/shared';
import { useSupplierStatement } from '@/features/debts/services/useDebts';
import styles from './SupplierStatementModal.module.css';

export const SupplierStatementModal = () => {
  const modals = useStore(state => state.modals);
  const closeModal = useStore(state => state.closeModal);
  const selectedSupplier = useStore(state => state.selectedSupplier);
  const { t } = useTranslation('common');
  
  const isOpen = modals.supplierStatement?.isOpen;
  const supplierData = modals.supplierStatement?.supplier || selectedSupplier;
  
  const { data: statement, isLoading } = useSupplierStatement(supplierData?.id);

  if (!isOpen || !supplierData) return null;

  const supplier = statement?.supplier || supplierData;
  const transactions = statement?.transactions || [];
  const stats = statement?.stats || { totalBilled: 0, totalPaid: 0, finalBalance: supplier.saldo };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => closeModal('supplierStatement')}
      className={styles.modalContainer}
    >
      <Modal.Header 
        title={t('modals.supplier_statement.title')}
        subtitle={supplier.nombre}
        icon={History}
        onClose={() => closeModal('supplierStatement')}
      >
        <button className={styles.headerBtnPrint} onClick={handlePrint}>
          <Printer size={18} /> <span className={styles.headerBtnText}>{t('modals.supplier_statement.btn_print')}</span>
        </button>
        <button className={styles.headerBtnPdf}>
          <Download size={18} /> <span className={styles.headerBtnText}>{t('modals.supplier_statement.btn_pdf')}</span>
        </button>
      </Modal.Header>

      <Modal.Body className={styles.body}>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="animate-spin text-brand" size={40} />
            <p className="matte-label text-slate-400">{t('common.loading')}</p>
          </div>
        ) : (
          <>
            <div className={styles.summaryGrid}>
              <div className={`${styles.summaryCard} ${styles.summaryCardBilled}`}>
                <span className="matte-label text-slate-400 block mb-1">{t('modals.supplier_statement.summary.total_billed')}</span>
                <div className={styles.summaryValue}>{formatPrice(stats.totalBilled)}</div>
              </div>
              <div className={`${styles.summaryCard} ${styles.summaryCardPayments}`}>
                <span className="matte-label text-emerald-600 block mb-1">{t('modals.supplier_statement.summary.payments_sent')}</span>
                <div className={`${styles.summaryValue} ${styles.summaryValueEmerald}`}>{formatPrice(stats.totalPaid)}</div>
              </div>
              <div className={`${styles.summaryCard} ${styles.summaryCardBalance}`}>
                <span className="matte-label text-brand block mb-1">{t('modals.supplier_statement.summary.final_balance')}</span>
                <div className={`${styles.summaryValue} ${styles.summaryValueBrand}`}>{formatPrice(stats.finalBalance)}</div>
              </div>
            </div>

            <div className={styles.tableContainer}>
              <h3 className={styles.tableTitle}>{t('modals.supplier_statement.transactions.title')}</h3>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr className={styles.tableHeader}>
                      <th className={styles.tableHeaderCell}>{t('modals.supplier_statement.transactions.col_date')}</th>
                      <th className={styles.tableHeaderCell}>{t('modals.supplier_statement.transactions.col_desc')}</th>
                      <th className={styles.tableHeaderCell}>{t('modals.supplier_statement.transactions.col_type')}</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('modals.supplier_statement.transactions.col_amount')}</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>{t('modals.supplier_statement.transactions.col_partial_balance')}</th>
                    </tr>
                  </thead>
                  <tbody className={styles.tableBody}>
                    {transactions.map((trans: any) => (
                      <tr key={trans.id} className={styles.tableRow}>
                        <td className={styles.tableCell}>
                          <div className={styles.tableCellDate}>
                            <div className={`${styles.tableDot} ${trans.tipo === 'PAGO' ? styles.tableDotPayment : styles.tableDotInvoice}`}></div>
                            <span className={styles.tableDateText}>
                              {new Date(trans.fecha).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                          </div>
                        </td>
                        <td className={styles.tableCell}>
                          <span className={styles.tableDesc}>{trans.desc}</span>
                        </td>
                        <td className={styles.tableCell}>
                          <span className={`${styles.tableBadge} ${trans.tipo === 'PAGO' ? styles.tableBadgePayment : styles.tableBadgeInvoice}`}>
                            {trans.tipo === 'PAGO' ? t('modals.supplier_statement.transactions.type_payment') : t('modals.supplier_statement.transactions.type_invoice')}
                          </span>
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableAmount} ${trans.tipo === 'PAGO' ? styles.tableAmountPositive : styles.tableAmountNegative}`}>
                          {trans.tipo === 'PAGO' ? '+' : '-'}{formatPrice(trans.monto)}
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableBalance}`}>
                          {formatPrice(trans.saldo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {transactions.length === 0 && (
                <div className={styles.tableEmpty}>
                  <FileText size={48} className={styles.tableEmptyIcon} />
                  <p className="matte-label text-slate-400">{t('modals.supplier_statement.transactions.empty')}</p>
                </div>
              )}
            </div>
          </>
        )}
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <p className={styles.footerText}>
          {t('modals.supplier_statement.footer.generated_by')} <span className={styles.footerBrand}>StockMaster Pro v2026</span>
        </p>
        <div className="flex items-center gap-4">
          <div className={styles.legend}>
            <ArrowUpRight size={14} className={styles.legendIconInvoice} />
            <span className="matte-label text-slate-600">{t('modals.supplier_statement.footer.legend_invoices')}</span>
          </div>
          <div className={styles.legend}>
            <ArrowDownRight size={14} className={styles.legendIconPayment} />
            <span className="matte-label text-slate-600">{t('modals.supplier_statement.footer.legend_payments')}</span>
          </div>
        </div>
      </Modal.Footer>
    </Modal>
  );
};

export default SupplierStatementModal;
