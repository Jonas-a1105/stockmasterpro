import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowUpRight, ArrowDownRight, DollarSign, FileText } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button, Input } from '@/components/shared';
import clsx from 'clsx';
import styles from './CashMovementModal.module.css';

export const CashMovementModal = () => {
  const { modals, closeModal, addCashMovement, activeSession } = useStore();
  const isOpen = modals.cashMovementForm?.isOpen;

  const [type, setType] = useState('OUT'); // 'IN' or 'OUT'
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !activeSession) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !description) return;

    setIsSubmitting(true);
    const success = await addCashMovement(type, parseFloat(amount), description);
    setIsSubmitting(false);

    if (success) {
      setAmount('');
      setDescription('');
      closeModal('cashMovementForm');
    }
  };

  const handleClose = () => {
    setAmount('');
    setDescription('');
    closeModal('cashMovementForm');
  };

  return createPortal(
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3>Registrar Movimiento</h3>
            <p>Ingreso o retiro de caja chica</p>
          </div>
          <button className={styles.closeBtn} onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <div className={styles.typeSelector}>
            <button
              type="button"
              className={clsx(styles.typeBtn, type === 'OUT' && styles.typeBtnActiveOut)}
              onClick={() => setType('OUT')}
            >
              <ArrowDownRight size={18} />
              Egreso / Gasto
            </button>
            <button
              type="button"
              className={clsx(styles.typeBtn, type === 'IN' && styles.typeBtnActiveIn)}
              onClick={() => setType('IN')}
            >
              <ArrowUpRight size={18} />
              Ingreso Extra
            </button>
          </div>

          <Input
            label="Monto (USD)"
            placeholder="0.00"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            icon={DollarSign}
            required
            autoFocus
          />

          <Input
            label="Descripción o Motivo"
            placeholder="Ej. Pago de agua potable"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            icon={FileText}
            required
          />

          <div className={styles.modalFooter}>
            <Button type="button" variant="ghost" onClick={handleClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              variant="primary" 
              disabled={isSubmitting || !amount || !description}
            >
              Registrar {type === 'OUT' ? 'Gasto' : 'Ingreso'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
