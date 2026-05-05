import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DollarSign, Calendar, Landmark, FileText, CheckCircle2, Wallet } from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { useCreateSupplierPaymentMutation } from '@/features/clients/services/useContacts.js';
import { formatPrice } from '@/utils/formatters.js';
import { Modal, Button, Input, Select } from '@/components/shared';
import styles from './SupplierPaymentModal.module.css';

export const SupplierPaymentModal = () => {
  const { modals, closeModal, selectedSupplier } = useStore();
  const createSupplierPayment = useCreateSupplierPaymentMutation();
  const { t } = useTranslation('common');
  const isOpen = modals.supplierPayment?.isOpen;
  const supplier = modals.supplierPayment?.supplier || selectedSupplier;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await createSupplierPayment.mutateAsync({
        supplierId: supplier.id,
        paymentData: {
          monto: parseFloat(formData.monto),
          metodoPago: formData.metodo,
          referencia: formData.referencia,
          notas: formData.notas,
          fecha: formData.fecha
        }
      });
      closeModal('supplierPayment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <Modal
      isOpen={true}
      onClose={() => closeModal('supplierPayment')}
      className="max-w-lg"
    >
      <Modal.Header 
        title={t('modals.payment_modal.supplier_title')}
        subtitle={supplier.nombre}
        icon={Wallet}
        iconStyle="bg-emerald-500 text-white shadow-emerald-500/20"
        onClose={() => closeModal('supplierPayment')}
      />

      <Modal.Body>
        <form id="paymentForm" onSubmit={handleSubmit} className={styles.form}>
          {/* Amount Field */}
          <div className={styles.amountSection}>
            <label className={styles.label}>{t('modals.payment_modal.monto_supplier_label')}</label>
            <div className={styles.amountWrapper}>
              <div className={styles.currencyIcon}>
                <DollarSign size={32} />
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
            <div className={styles.balanceInfo}>
              <div className={styles.balanceItem}>
                <span className={styles.balanceLabel}>{t('modals.payment_modal.saldo_supplier')}</span>
                <span className={styles.balanceValue}>{formatPrice(supplier.saldo)}</span>
              </div>
              {formData.monto && (
                <div className={`${styles.balanceItem} items-end animate-in fade-in slide-in-from-right-2`}>
                  <span className={`${styles.balanceLabel} ${styles.newBalanceLabel}`}>{t('modals.payment_modal.nuevo_saldo')}</span>
                  <span className={`${styles.balanceValue} ${styles.newBalanceValue}`}>
                    {formatPrice((typeof supplier.saldo === 'number' ? supplier.saldo : parseFloat(String(supplier.saldo).replace('$', '').replace(',', '') || 0)) - parseFloat(formData.monto || 0))}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Grid for Method and Date */}
          <div className={styles.grid}>
            <Select
              label={t('modals.payment_modal.metodo_label')}
              name="metodo"
              value={formData.metodo}
              onChange={handleChange}
              icon={Landmark}
              options={paymentMethods}
            />
            <Input
              label={t('modals.payment_modal.fecha_label')}
              type="date"
              name="fecha"
              value={formData.fecha}
              onChange={handleChange}
              icon={Calendar}
            />
            <Input
              className={styles.colSpan2}
              label={t('modals.payment_modal.ref_label')}
              placeholder={t('modals.payment_modal.ref_placeholder')}
              name="referencia"
              value={formData.referencia}
              onChange={handleChange}
              icon={FileText}
            />
          </div>

          {/* Observations */}
          <div className={styles.observationsSection}>
            <label className={styles.observationsLabel}>{t('modals.payment_modal.obs_supplier_label')}</label>
            <textarea
              name="notas"
              rows="2"
              placeholder={t('modals.payment_modal.obs_supplier_placeholder')}
              className={styles.textarea}
              value={formData.notas}
              onChange={handleChange}
            />
          </div>
        </form>
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <Button
          variant="secondary"
          onClick={() => closeModal('supplierPayment')}
          className={styles.cancelBtn}
        >
          {t('modals.payment_modal.btn_cancel')}
        </Button>
        <Button
          form="paymentForm"
          type="submit"
          className={styles.submitBtn}
          icon={isSubmitting ? null : CheckCircle2}
          disabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {isSubmitting ? t('modals.payment_modal.btn_processing') : t('modals.payment_modal.btn_confirm')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
