import React from 'react';
import { AlertTriangle, Trash2, Info, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/shared/Button/Button';
import { Modal } from '@/components/shared/Modal/Modal';
import { useTranslation } from 'react-i18next';
import styles from './ConfirmModal.module.css';

export const ConfirmModal = () => {
  const { t } = useTranslation();
  const confirmModal = useStore(state => state.confirmModal);
  const closeConfirmModal = useStore(state => state.closeConfirmModal);
  const { isOpen, title, message, onConfirm, type = 'danger' } = confirmModal;

  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <Trash2 className={styles.iconDanger} size={28} />;
      case 'warning':
        return <AlertTriangle className={styles.iconWarning} size={28} />;
      case 'info':
        return <Info className={styles.iconInfo} size={28} />;
      default:
        return <AlertTriangle className={styles.iconDefault} size={28} />;
    }
  };

  const getIconBg = () => {
    switch (type) {
      case 'danger': return styles.iconBgDanger;
      case 'warning': return styles.iconBgWarning;
      case 'info': return styles.iconBgInfo;
      default: return styles.iconBgDefault;
    }
  };

  const getConfirmButtonVariant = () => {
    switch (type) {
      case 'danger': return 'danger';
      case 'warning': return 'warning';
      case 'info': return 'primary';
      default: return 'primary';
    }
  };

  const handleConfirm = async () => {
    if (onConfirm) {
      await onConfirm();
    }
    closeConfirmModal();
  };

  return (
    <Modal isOpen={isOpen} onClose={closeConfirmModal} zIndex={30000} maxWidth="max-w-md">
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={`${styles.iconWrapper} ${getIconBg()}`}>
            {getIcon()}
          </div>

          <div className={styles.content}>
            <h3 className={styles.title}>{title || t('modals.confirm.title_default')}</h3>
            <p className={styles.message}>
              {message || t('modals.confirm.message_default')}
            </p>
          </div>

          <button
            onClick={closeConfirmModal}
            className={styles.closeButton}
          >
            <X size={20} />
          </button>
        </div>

        <div className={styles.actions}>
          <Button
            variant="secondary"
            onClick={closeConfirmModal}
            className={styles.buttonCancel}
          >
            {t('modals.confirm.cancel_btn')}
          </Button>
          <Button
            variant={getConfirmButtonVariant() as 'primary' | 'secondary' | 'danger' | 'ghost'}
            onClick={handleConfirm}
            className={styles.buttonConfirm}
          >
            {t('modals.confirm.confirm_btn')}
          </Button>
        </div>
      </div>

      {type === 'danger' && (
        <div className={styles.dangerIndicator} />
      )}
    </Modal>
  );
};

export default ConfirmModal;