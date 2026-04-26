import React from 'react';
import { AlertTriangle, Trash2, Info, X } from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { Button } from '@/components/shared/Button/Button.jsx';
import { Modal } from '@/components/shared/Modal/Modal.jsx';
import { useTranslation } from 'react-i18next';
import styles from './ConfirmModal.module.css';

export const ConfirmModal = () => {
  const { t } = useTranslation();
  const { confirmModal, closeConfirmModal } = useStore();
  const { isOpen, title, message, onConfirm, type = 'danger' } = confirmModal;

  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <Trash2 className="text-red-600" size={28} />;
      case 'warning':
        return <AlertTriangle className="text-amber-600" size={28} />;
      case 'info':
        return <Info className="text-blue-600" size={28} />;
      default:
        return <AlertTriangle className="text-slate-600" size={28} />;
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
    <Modal isOpen={isOpen} onClose={closeConfirmModal} zIndex="z-[100]" maxWidth="max-w-md">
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
            variant={getConfirmButtonVariant()}
            onClick={handleConfirm}
            className={styles.buttonConfirm}
          >
            {t('modals.confirm.confirm_btn')}
          </Button>
        </div>
      </div>

      {/* Subtle bottom indicator for danger type */}
      {type === 'danger' && (
        <div className={styles.dangerIndicator} />
      )}
    </Modal>
  );
};
