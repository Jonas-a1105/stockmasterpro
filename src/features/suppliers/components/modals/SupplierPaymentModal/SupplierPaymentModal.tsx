import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DollarSign, Calendar, Landmark, FileText, CheckCircle2, Wallet } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useAddPayment } from '@/features/debts/services/useDebts';
import { formatPrice } from '@/utils/formatters';
import { Modal, Button, Input, Select } from '@/components/shared';
import styles from './SupplierPaymentModal.module.css';

interface FormData {
  monto: string;
  metodo: string;
  referencia: string;
  fecha: string;
  notas: string;
}

export const SupplierPaymentModal = () => {
  const { modals, closeModal, selectedSupplier } = useStore();
  const addPayment = useAddPayment();
  const { t } = useTranslation('common');
  const isOpen = (modals as any).supplierPayment?.isOpen;
  const supplier = (modals as any).supplierPayment?.supplier || selectedSupplier;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    monto: '',
    metodo: 'TRANSFERENCIA',
    referencia: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: ''
  });

  if (!isOpen || !supplier) return null;

  const paymentMethods = [
    { label: t('modals.payment_modal.methods.transfer'), value: 'TRANSFERENCIA' },
    { label: t('modals.payment_modal.methods.pago_movil'), value: 'PAGO_MOVIL' },
    { label: t('modals.payment_modal.methods.cash_usd'), value: 'EFECTIVO' },
    { label: t('modals.payment_modal.methods.zelle'), value: 'ZELLE' },
    { label: t('modals.payment_modal.methods.pos'), value: 'POS' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addPayment.mutateAsync({
        type: 'supplier',
        id: supplier.id,
        amount: parseFloat(formData.monto),
        method: formData.metodo,
        reference: formData.referencia,
        date: formData.fecha,
        note: formData.notas
      });
      closeModal('supplierPayment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleClose = () => {
    closeModal('supplierPayment');
  };

  const supplierSaldo = typeof supplier.saldo === 'number' ? supplier.saldo : parseFloat(String(supplier.saldo).replace('$', '').replace(',', '') || 0);
  const newBalance = supplierSaldo - parseFloat(formData.monto || 0);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-lg">
      <Modal.Header 
        title={t('modals.payment_modal.supplier_title')}
        subtitle={supplier.nombre}
        icon={Wallet}
        onClose={handleClose}
        isSubmitting={isSubmitting}
      />
      
      <Modal.Body className={styles.body}>
        <form id="paymentForm" onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.amountCard}>
            <label className={styles.amountLabel}>{t('modals.payment_modal.monto_supplier_label')}</label>
            <div className={styles.amountInputWrapper}>
              <div className={styles.amountIconWrapper}>
                <DollarSign size={28} strokeWidth={3} />
              </div>
              <input
                type="number"
                step="0.01"
                required
                name="monto"
                placeholder="0.00"
                className={styles.amountInput}
                value={formData.monto}
                onChange={handleChange}
                autoFocus
              />
            </div>
            <div className={styles.amountSummary}>
              <div className={styles.amountSummaryLeft}>
                 <span className="matte-label text-slate-400">{t('modals.payment_modal.saldo_supplier')}</span>
                 <span className={styles.summaryValue}>{formatPrice(supplierSaldo)}</span>
              </div>
              {formData.monto && (
                <div className={styles.amountSummaryRight}>
                  <span className={`matte-label ${styles.summaryLabelNew}`}>{t('modals.payment_modal.nuevo_saldo')}</span>
                  <span className={`${styles.summaryValue} ${styles.summaryValueNew}`}>
                    {formatPrice(newBalance)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className={styles.gridCard}>
            <div className={styles.gridSelectWrapper}>
              <Select
                label={t('modals.payment_modal.metodo_label')}
                name="metodo"
                value={formData.metodo}
                onChange={handleChange}
                icon={Landmark}
                options={paymentMethods}
              />
            </div>
            <Input
              label={t('modals.payment_modal.fecha_label')}
              type="date"
              name="fecha"
              value={formData.fecha}
              onChange={handleChange}
              icon={Calendar}
            />
            <Input
              className={styles.gridInputFull}
              label={t('modals.payment_modal.ref_label')}
              placeholder={t('modals.payment_modal.ref_placeholder')}
              name="referencia"
              value={formData.referencia}
              onChange={handleChange}
              icon={FileText}
            />
          </div>

          <div className={styles.obsCard}>
            <label className={styles.amountLabel}>{t('modals.payment_modal.obs_supplier_label')}</label>
            <textarea
              name="notas"
              rows={2}
              placeholder={t('modals.payment_modal.obs_supplier_placeholder')}
              className={styles.obsTextarea}
              value={formData.notas}
              onChange={handleChange}
            />
          </div>
        </form>
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <Button
          variant="secondary"
          onClick={handleClose}
          className={styles.footerCancel}
        >
          {t('modals.payment_modal.btn_cancel')}
        </Button>
        <Button
          form="paymentForm"
          type="submit"
          className={styles.footerSubmit}
          icon={isSubmitting ? undefined : CheckCircle2}
          disabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {isSubmitting ? t('modals.payment_modal.btn_processing') : t('modals.payment_modal.btn_confirm')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default SupplierPaymentModal;