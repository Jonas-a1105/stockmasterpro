import React from 'react';
import { Printer, X, Barcode } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { formatPrice, formatPriceVES } from '@/utils/formatters';
import { Modal, Button } from '@/components/shared';
import styles from './EtiquetaModal.module.css';

export const EtiquetaModal = () => {
  const modals = useStore(state => state.modals);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);
  const { t } = useTranslation('common');
  const { isOpen, product: prod } = modals.etiqueta;

  if (!isOpen || !prod) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => closeModal('etiqueta')}
      maxWidth="max-w-sm"
    >
      <Modal.Header
        icon={Printer}
        title={t('modals.label_modal.title')}
        onClose={() => closeModal('etiqueta')}
      />

      <Modal.Body className={styles.body}>
        <div className={styles.labelCard}>
          <span className={styles.labelCategory}>{prod.categoria}</span>
          <h4 className={styles.labelTitle}>{prod.nombre}</h4>
          
          <div className={styles.barcodeWrapper}>
            <Barcode size={64} strokeWidth={1} />
          </div>
          
          <span className={styles.labelSku}>{prod.sku}</span>
          
          <div className={styles.labelFooter}>
            <div className={styles.priceMain}>{formatPrice(prod.precio)}</div>
            <div className={styles.priceSecondary}>{formatPriceVES(prod.precioVES)}</div>
          </div>
        </div>
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <Button 
          variant="secondary" 
          onClick={() => closeModal('etiqueta')} 
          className={styles.actionBtn}
        >
          {t('modals.label_modal.btn_close')}
        </Button>
        <Button 
          variant="primary" 
          icon={Printer}
          onClick={() => {
            addNotification(t('modals.label_modal.notif_print_title'), t('modals.label_modal.notif_print_desc'), 'success');
            closeModal('etiqueta');
          }} 
          className={styles.actionBtn}
        >
          {t('modals.label_modal.btn_print')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default EtiquetaModal;