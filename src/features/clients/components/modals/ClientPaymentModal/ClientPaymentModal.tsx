import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { DollarSign, Calendar, CreditCard, FileText, CheckCircle2, Landmark } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useCreateClientPaymentMutation } from '@/features/clients/services/useContacts';
import { formatPrice } from '@/utils/formatters';
import { Button } from '@/components/shared/Button/Button';
import { Input } from '@/components/shared/Input/Input';
import { Select } from '@/components/shared/Select/Select';
import { Modal } from '@/components/shared/Modal/Modal';
import styles from './ClientPaymentModal.module.css';

interface FormData {
  monto: string;
  metodo: string;
  referencia: string;
  fecha: string;
  notas: string;
}

interface Client {
  id: number;
  nombre: string;
  saldo: number | string;
}

export const ClientPaymentModal = () => {
  const { modals, closeModal, selectedClient } = useStore();
  const createClientPayment = useCreateClientPaymentMutation();
  const { t } = useTranslation('common');
  const isOpen = (modals as { clientPayment?: { isOpen: boolean; client?: Client } }).clientPayment?.isOpen;
  const client = (modals as { clientPayment?: { isOpen: boolean; client?: Client } }).clientPayment?.client || selectedClient;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    monto: '',
    metodo: 'TRANSFERENCIA',
    referencia: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: ''
  });

  if (!isOpen || !client) return null;

  const paymentMethods = [
    { label: t('modals.payment_modal.methods.transfer'), value: 'TRANSFERENCIA' },
    { label: t('modals.payment_modal.methods.pago_movil'), value: 'PAGO_MOVIL' },
    { label: t('modals.payment_modal.methods.cash_usd'), value: 'EFECTIVO' },
    { label: t('modals.payment_modal.methods.zelle'), value: 'ZELLE' },
    { label: t('modals.payment_modal.methods.pos'), value: 'POS' },
  ];

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await createClientPayment.mutateAsync({
        clientId: client.id,
        paymentData: {
          monto: parseFloat(formData.monto),
          metodoPago: formData.metodo,
          referencia: formData.referencia,
          notas: formData.notas,
          fecha: formData.fecha
        }
      });
      closeModal('clientPayment');
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, client, formData, createClientPayment, closeModal]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleClose = useCallback(() => {
    closeModal('clientPayment');
  }, [closeModal]);

  const saldoNum = typeof client.saldo === 'number' ? client.saldo : parseFloat(String(client.saldo).replace('$', '').replace(',', '') || 0);
  const newBalance = saldoNum - parseFloat(formData.monto || 0);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-lg">
      <Modal.Header 
        title={t('modals.payment_modal.client_title')}
        subtitle={client.nombre}
        icon={CreditCard}
        onClose={handleClose}
        isSubmitting={isSubmitting}
      />
      
      <Modal.Body className={styles.body}>
          <form id="paymentForm" onSubmit={handleSubmit} className={styles.form}>

            <div className={styles.amountCard}>
              <label className={styles.amountLabel}>{t('modals.payment_modal.monto_client_label')}</label>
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
                   <span className="matte-label text-slate-400">{t('modals.payment_modal.saldo_client')}</span>
                   <span className={styles.summaryValue}>{formatPrice(saldoNum)}</span>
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
              <label className={styles.amountLabel}>{t('modals.payment_modal.obs_client_label')}</label>
              <textarea
                name="notas"
                rows={2}
                placeholder={t('modals.payment_modal.obs_client_placeholder')}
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

export default ClientPaymentModal;