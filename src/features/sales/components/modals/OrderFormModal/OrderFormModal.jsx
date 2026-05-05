import React from 'react';
import {
  Briefcase, Search, Plus, Trash2,
  Package, Calculator,
  AlertCircle, ArrowRight, Loader2
} from 'lucide-react';
import { useTranslation, Trans } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { useSuppliersQuery } from '@/features/clients/services/useContacts.js';
import { Button } from '@/components/shared/Button/Button.jsx';
import { Input } from '@/components/shared/Input/Input.jsx';
import { Modal } from '@/components/shared/Modal/Modal.jsx';
import { useOrderForm } from '@/features/sales/hooks/useOrderForm.js';
import styles from './OrderFormModal.module.css';

export const OrderFormModal = () => {
  const orderModal = useStore(state => state.modals.orderForm);
  const { data: suppliers = [] } = useSuppliersQuery();
  const { closeModal } = useStore();
  const { isOpen, supplier } = orderModal;

  const {
    register,
    errors,
    isSubmitting,
    fields,
    remove,
    searchTerm,
    setSearchTerm,
    filteredProducts,
    addItem,
    totals,
    handleSubmit
  } = useOrderForm(supplier);
  const { t } = useTranslation('common');

  const onHandleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await handleSubmit();
      if (res.success) {
        const { addNotification } = useStore.getState();
        addNotification(t('modals.generic.success'), t('modals.order_form.notif_success'), 'success');
        closeModal('orderForm');
      } else if (res.message) {
        const { addNotification } = useStore.getState();
        addNotification(t('modals.generic.error'), res.message, 'alert');
      }
    } catch (err) {
      const { addNotification } = useStore.getState();
      addNotification(t('modals.generic.error'), t('modals.generic.server_error'), 'alert');
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={() => closeModal('orderForm')} maxWidth="max-w-6xl">
      <form onSubmit={onHandleSubmit} className={styles.formContainer}>
        {/* HEADER */}
        <Modal.Header
          title={t('modals.order_form.title')}
          icon={Briefcase}
          onClose={() => closeModal('orderForm')}
          subtitle={
            <div className={styles.headerRow}>
              <span className={`${styles.label} ${styles.labelMuted}`}>{t('modals.order_form.label_supplier')}:</span>
              {supplier ? (
                <span className={`${styles.label} ${styles.labelMuted}`}>{supplier.nombre}</span>
              ) : (
                <div className={styles.flexCol}>
                  <select
                    {...register('supplierId')}
                    className={`${styles.label} ${styles.labelMuted} ${styles.selectSupplier} ${errors.supplierId ? styles.errorText : ''}`}
                  >
                    <option value="">{t('modals.order_form.placeholder_supplier')}</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.nombre}</option>
                    ))}
                  </select>
                  {errors.supplierId && <p className={styles.errorText}>{errors.supplierId.message}</p>}
                </div>
              )}
            </div>
          }
        />

        {/* CONTENT */}
        <Modal.Body className={styles.bodyContent}>
          {/* LEFT: Product Selection and List */}
          <div className={styles.leftPanel}>
            {/* Search Section */}
            <div className={styles.searchWrapper}>
              <label className={`${styles.label} ${styles.labelMuted} ${styles.sectionLabel}`}>{t('modals.order_form.label_search')}</label>
              <div className={styles.searchWrapperInner}>
                <div className={styles.searchIconWrap}>
                  <Search size={20} className={styles.searchIcon} />
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('modals.order_form.placeholder_search')}
                  className={styles.inputBase}
                />
              </div>

              {/* Search Results Dropdown */}
              {filteredProducts.length > 0 && (
                <div className={styles.searchResults}>
                  <div className={styles.searchResultsInner}>
                    {filteredProducts.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addItem(p)}
                        className={styles.searchResultItem}
                      >
                        <div className={styles.flexCenter}>
                          {p.img ? (
                            <img src={p.img} alt="" className={styles.productImage} />
                          ) : (
                            <div className={styles.productImagePlaceholder}><Package size={18} /></div>
                          )}
                          <div>
                            <p className={styles.productName}>{p.nombre}</p>
                            <p className={`${styles.label} ${styles.labelMuted}`}>{p.sku} • Stock: {p.stock}</p>
                          </div>
                        </div>
                        <div className={styles.addIcon}><Plus size={16} /></div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Items List */}
            <div className={styles.spaceY3}>
              <label className={`${styles.label} ${styles.labelMuted} ${styles.sectionLabel}`}>{t('modals.order_form.label_items')}</label>
              {errors.items && <p className={styles.errorTextSmall}>{errors.items.message}</p>}

              {fields.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>
                    <Package size={32} />
                  </div>
                  <p className={styles.emptyStateText}>{t('modals.order_form.empty_items_title')}<br />{t('modals.order_form.empty_items_desc')}</p>
                </div>
              ) : (
                <div className={styles.orderItemsList}>
                  {fields.map((field, index) => (
                    <div key={field.id} className={styles.orderItem}>
                      <div className={styles.itemLeft}>
                        <div className={styles.itemIcon}>
                          <Package size={22} />
                        </div>
                        <div className={styles.itemDetails}>
                          <p className={styles.productName}>{field.nombre}</p>
                          <p className={`${styles.label} ${styles.labelMuted}`}>{field.sku}</p>
                        </div>
                      </div>

                      <div className={styles.itemControls}>
                        <div className={styles.inputGroup}>
                          <span className={`${styles.label} ${styles.labelMuted}`}>{t('modals.order_form.col_quantity')}</span>
                          <input
                            type="number"
                            {...register(`items.${index}.cantidad`)}
                            className={styles.inputSmall}
                          />
                        </div>
                        <div className={styles.inputGroup}>
                          <span className={`${styles.label} ${styles.labelMuted}`}>{t('modals.order_form.col_cost')}</span>
                          <input
                            type="number"
                            step="0.01"
                            {...register(`items.${index}.costo`)}
                            className={styles.inputSmall}
                          />
                        </div>
                        <div className={styles.inputGroup}>
                          <span className={`${styles.label} ${styles.labelMuted}`}>{t('modals.order_form.col_subtotal')}</span>
                          <div className={styles.subtotalDisplay}>
                            ${((field.cantidad || 0) * (field.costo || 0)).toFixed(2)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className={styles.removeBtn}
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Summary and Payment */}
          <div className={styles.rightPanel}>
            <div className={styles.summaryCard}>
              <h4 className={`${styles.label} ${styles.labelMuted} ${styles.flexCenter}`}>
                <Calculator size={14} className={styles.summaryTitleIcon} /> {t('modals.order_form.payment_details')}
              </h4>

              <div className={styles.spaceY4}>
                <div className={styles.spaceY1}>
                  <span className={`${styles.label} ${styles.labelMuted} ${styles.sectionLabel}`}>{t('modals.order_form.label_method')}</span>
                  <select
                    {...register('metodoPago')}
                    className={styles.inputSelect}
                  >
                    <option value="TRANSFERENCIA">{t('modals.order_form.method_transfer')}</option>
                    <option value="EFECTIVO">{t('modals.order_form.method_cash')}</option>
                    <option value="PAGO MOVIL">{t('modals.order_form.method_pm')}</option>
                    <option value="CRÉDITO">{t('modals.order_form.method_credit')}</option>
                  </select>
                  {errors.metodoPago && <p className={styles.errorText}>{errors.metodoPago.message}</p>}
                </div>

                <div className={styles.spaceY1}>
                  <span className={`${styles.label} ${styles.labelMuted} ${styles.sectionLabel}`}>{t('modals.order_form.label_ref')}</span>
                  <Input
                    type="text"
                    {...register('referencia')}
                    placeholder={t('modals.order_form.placeholder_ref')}
                    className="!bg-slate-50 py-3 font-bold"
                  />
                </div>

                <div className={styles.dividerTop}>
                  <div className={styles.summaryRow}>
                    <span>{t('modals.order_form.summary_subtotal')}</span>
                    <span>${totals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>{t('modals.order_form.summary_iva')}</span>
                    <span>${totals.iva.toFixed(2)}</span>
                  </div>
                  <div className={styles.summaryTotal}>
                    <span className={styles.summaryTotalLabel}>{t('modals.order_form.summary_total')}</span>
                    <span className={styles.summaryTotalValue}>${totals.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.notesCard}>
              <div>
                <span className={`${styles.label} ${styles.labelWhite} ${styles.sectionLabel}`}>{t('modals.order_form.label_notes')}</span>
                <textarea
                  {...register('notas')}
                  placeholder={t('modals.order_form.placeholder_notes')}
                  className={styles.inputTextarea}
                />
              </div>
              <div className={styles.warningBox}>
                <AlertCircle size={14} className={styles.warningIcon} />
                <p>
                  <Trans i18nKey="modals.order_form.footer_warning">
                    La orden se registrará como <b>COMPLETADA</b> y actualizará el stock disponible.
                  </Trans>
                </p>
              </div>
            </div>

            {/* HIDDEN INPUT FOR TOTAL VALIDATION */}
            <input type="hidden" {...register('total')} />
          </div>
        </Modal.Body>
          
        {/* FLOATING ACTION FOOTER */}
        <Modal.Footer className={styles.footer}>
          <Button variant="secondary" type="button" onClick={() => closeModal('orderForm')} className="flex-1 py-4">
            {t('modals.generic.cancel')}
          </Button>
          <Button
            disabled={isSubmitting}
            type="submit"
            className={`flex-[2] py-4 shadow-xl ${fields.length > 0 ? 'shadow-emerald-500/20' : ''}`}
            icon={isSubmitting ? undefined : ArrowRight}
          >
            {isSubmitting ? (
              <div className={styles.flexCenter}>
                <Loader2 size={18} className={styles.spin} />
                {t('modals.generic.loading')}
              </div>
            ) : t('modals.order_form.submit_btn')}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};