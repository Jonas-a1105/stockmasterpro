import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MinusCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useAdjustStockMutation } from '@/features/inventory/services/useProducts';
import { Modal, Button, Input, Select } from '@/components/shared';
import styles from './AjusteModal.module.css';

export const AjusteModal = () => {
  const adjustmentModalState = useStore(state => state.modals.ajuste);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);
  const adjustStock = useAdjustStockMutation();
  const { t } = useTranslation('common');
  const { isOpen, product } = adjustmentModalState;

  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tipo, setTipo] = useState('merma');

  if (!isOpen || !product) return null;

  return (
    <Modal isOpen={true} onClose={() => closeModal('ajuste')} className="max-w-md">
      <Modal.Header 
        title={t('modals.adjustment_modal.title')}
        icon={MinusCircle}
        iconStyle="bg-amber-500 text-white shadow-amber-500/20"
        onClose={() => closeModal('ajuste')}
      />
      
      <Modal.Body className={styles.modalBody}>
        <div className={styles.productInfo}>
          <img src={product.img} className={styles.productImage} alt="" />
          <div>
            <p className={styles.productName}>{product.nombre}</p>
            <p className={`${styles.label} ${styles.labelMuted}`}>{t('modals.adjustment_modal.current_stock')}: {product.stock} {t(`inventory.units.${product.unidad || product.unit || 'und'}`)}</p>
          </div>
        </div>

        <form className={styles.form}>
          <Select
            label={t('modals.adjustment_modal.type_label')}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            options={[
              { label: t('modals.adjustment_modal.types.merma'), value: 'merma' },
              { label: t('modals.adjustment_modal.types.consumo'), value: 'consumo' },
              { label: t('modals.adjustment_modal.types.correccion_resta'), value: 'correccion_resta' },
              { label: t('modals.adjustment_modal.types.correccion_suma'), value: 'correccion_suma' },
            ]}
            name="tipo"
          />

          <Input
            label={t('modals.adjustment_modal.cantidad_label', { unit: t(`inventory.units.${product.unidad || product.unit || 'und'}`) })}
            type="number"
            placeholder={t('modals.adjustment_modal.cantidad_placeholder')}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
          />

          <div>
            <label className={`${styles.label} ${styles.labelMuted} ml-1 mb-1.5 block`}>{t('modals.adjustment_modal.motivo_label')}</label>
            <textarea
              rows={2}
              placeholder={t('modals.adjustment_modal.motivo_placeholder')}
              className={styles.textarea}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
        </form>
      </Modal.Body>

      <Modal.Footer className={styles.footer}>
        <Button variant="secondary" onClick={() => closeModal('ajuste')}>
          {t('modals.adjustment_modal.btn_cancel')}
        </Button>
        <Button
          onClick={async () => {
            if (!cantidad || isNaN(Number(cantidad))) {
              addNotification(t('modals.adjustment_modal.notif_valid_title'), t('modals.adjustment_modal.notif_valid_desc'), 'error');
              return;
            }
            try {
              await adjustStock.mutateAsync({
                id: product.id,
                cantidad: parseFloat(cantidad),
                motivo: motivo || t('modals.adjustment_modal.default_motivo'),
                tipo: tipo.toUpperCase()
              });
              addNotification(t('inventory.adjust.success'), t('inventory.adjust.success_desc'), 'success');
              closeModal('ajuste');
            } catch (err: unknown) {
              addNotification(t('modals.adjustment_modal.notif_error_title'), err instanceof Error ? err.message : 'Error', 'error');
            }
          }}
          className="px-6"
        >
          {t('modals.adjustment_modal.btn_save')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default AjusteModal;