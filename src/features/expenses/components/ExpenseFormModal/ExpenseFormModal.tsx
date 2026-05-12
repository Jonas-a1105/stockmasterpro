import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Save, 
  DollarSign, 
  Tag, 
  Info, 
  Wallet, 
  CreditCard, 
  Loader2,
  FileText
} from 'lucide-react';
import { Modal, Input, Select } from '@/components/shared';
import { useCreateExpenseMutation } from '../../services/useExpenses';
import { useStore } from '@/store/useStore';
import styles from './ExpenseFormModal.module.css';
import clsx from 'clsx';

interface FormData {
  description: string;
  amount: string;
  category: string;
  paymentMethod: string;
}

const CATEGORIES = [
  { id: 'rent', label: 'Alquiler' },
  { id: 'electricity', label: 'Luz' },
  { id: 'internet', label: 'Internet' },
  { id: 'salaries', label: 'Sueldos' },
  { id: 'cleaning', label: 'Limpieza' },
  { id: 'maintenance', label: 'Mantenimiento' },
  { id: 'packaging', label: 'Bolsas/Empaque' },
  { id: 'transport', label: 'Transporte' },
  { id: 'others', label: 'Otros' }
];

const METHODS = ['EFECTIVO', 'TRANSFERENCIA', 'PAGO_MOVIL', 'OTRO'];

export const ExpenseFormModal = () => {
  const { t } = useTranslation();
  const user = useStore(state => state.user);
  const modalState = useStore(state => state.modals.expenseForm);
  const { isOpen, mode } = modalState as { isOpen: boolean; mode?: string };
  const closeModal = useStore(state => state.closeModal);
  const createMutation = useCreateExpenseMutation();
  
  const [formData, setFormData] = useState<FormData>({
    description: '',
    amount: '',
    category: 'others',
    paymentMethod: 'EFECTIVO'
  });

  const handleClose = useCallback(() => {
    setFormData({ description: '', amount: '', category: 'others', paymentMethod: 'EFECTIVO' });
    closeModal('expenseForm');
  }, [closeModal]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      descripcion: formData.description,
      monto: parseFloat(formData.amount),
      categoria: formData.category,
      metodo_pago: formData.paymentMethod,
      userId: user?.id
    }, {
      onSuccess: () => {
        handleClose();
      }
    });
  }, [formData, user, createMutation, handleClose]);

  const updateFormData = useCallback((updates: Partial<FormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  }, []);

  const isSubmitting = createMutation.isPending;

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose}
      maxWidth="maxW600"
    >
      <Modal.Header 
        title={t('expenses.modal.new_title')}
        subtitle={t('expenses.modal.new_subtitle')}
        icon={DollarSign}
        onClose={handleClose}
        isSubmitting={isSubmitting}
      />

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <Modal.Body className={styles.body}>
          <div className={styles.formGrid}>
            <Input
              label={t('expenses.table.description')}
              placeholder="Ej. Pago de Alquiler Mayo"
              icon={FileText}
              value={formData.description}
              onChange={e => updateFormData({ description: e.target.value })}
              required
              disabled={isSubmitting}
            />

            <div className={styles.row}>
              <Input
                label={t('expenses.table.amount')}
                type="number"
                step="0.01"
                placeholder="0.00"
                icon={DollarSign}
                value={formData.amount}
                onChange={e => updateFormData({ amount: e.target.value })}
                required
                disabled={isSubmitting}
              />

              <Select
                label={t('expenses.table.category')}
                icon={Tag}
                value={formData.category}
                onChange={e => updateFormData({ category: e.target.value })}
                disabled={isSubmitting}
                options={CATEGORIES.map(cat => ({
                  value: cat.id,
                  label: t(`expenses.categories.${cat.id}`)
                }))}
              />
            </div>

            <div className={styles.methodsSection}>
              <label className={styles.methodsLabel}>
                {t('expenses.method')}
              </label>
              <div className={styles.methodGrid}>
                {METHODS.map(method => (
                  <button
                    key={method}
                    type="button"
                    className={clsx(
                      styles.methodBtn, 
                      formData.paymentMethod === method && styles.activeMethod
                    )}
                    onClick={() => updateFormData({ paymentMethod: method })}
                    disabled={isSubmitting}
                  >
                    {method === 'EFECTIVO' ? <Wallet size={16} /> : <CreditCard size={16} />}
                    <span>{t(`common.payment_methods.${method.toLowerCase()}`)}</span>
                  </button>
                ))}
              </div>
            </div>

            {formData.paymentMethod === 'EFECTIVO' && (
              <div className={styles.alert}>
                <Info size={16} />
                <p>{t('expenses.cash_warning')}</p>
              </div>
            )}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <button 
            type="button" 
            className="ftui-button-secondary" 
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </button>
          <button 
            type="submit" 
            className="ftui-button-primary" 
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Save size={18} />
            )}
            {t('common.save')}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default ExpenseFormModal;
