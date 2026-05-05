import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Truck, MapPin, Briefcase,
  ChevronDown, Phone, Mail,
  ShieldCheck, Hash, Info, Edit3, Loader2
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { useSupplierForm } from '@/features/suppliers/hooks/useSupplierForm.js';
import { useCreateSupplierMutation, useUpdateSupplierMutation } from '@/features/clients/services/useContacts.js';
import { Button } from '@/components/shared/Button/Button.jsx';
import { Input } from '@/components/shared/Input/Input.jsx';
import { Select } from '@/components/shared/Select/Select.jsx';
import { Modal } from '@/components/shared/Modal/Modal.jsx';
import { useTranslation } from 'react-i18next';
import { supplierSchema } from '@/utils/validators.js';
import styles from './SupplierFormModal.module.css';

/**
 * Top-level Accordion component for the Supplier Form.
 */
const Accordion = React.memo(({ id, label, icon: Icon, children, isExpanded, onToggle, hasError }) => {
  const { t } = useTranslation('common');
  return (
    <div className={`${styles.accordionContainer} ${hasError ? styles.hasError : ''} ${isExpanded ? styles.isExpanded : styles.isCollapsed}`}>
      <button
        type="button"
        onClick={() => onToggle(id)}
        className={`${styles.accordionButton} ${isExpanded ? styles.isExpanded : ''}`}
      >
        <div className={styles.accordionHeaderLeft}>
          <div className={`${styles.accordionIconWrapper} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default}`}>
            <Icon size={18} />
          </div>
          <span className={`${styles.accordionLabel} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default}`}>
            {label}
            {hasError && <span className={styles.errorBadge}>{t('modals.generic.error')}</span>}
          </span>
        </div>
        <ChevronDown size={18} className={`${styles.accordionChevron} ${isExpanded ? styles.accordionChevronExpanded : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.1, ease: "ease" }}
          >
            <div className={styles.accordionContent}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export const SupplierFormModal = () => {
  const supplierModalState = useStore(state => state.modals.supplierForm);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);
  const createSupplierMutation = useCreateSupplierMutation();
  const updateSupplierMutation = useUpdateSupplierMutation();
  
  const { isOpen, mode, supplier } = supplierModalState;
  const { expandedSection, toggleSection, setExpandedSection } = useSupplierForm();
  const { t } = useTranslation('common');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      nombre: '',
      rif: '',
      tipoIdentificacion: 'RIF',
      email: '',
      telefono: '',
      direccion: '',
      categoria: 'GENERAL',
      estado: 'ACTIVO',
      notas: ''
    }
  });

  // Sync with store data when modal opens
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && supplier) {
        reset({
          nombre: supplier.nombre || '',
          rif: supplier.rif || '',
          tipoIdentificacion: supplier.tipoIdentificacion || 'RIF',
          email: supplier.email || '',
          telefono: supplier.telefono || '',
          direccion: supplier.direccion || '',
          categoria: supplier.categoria || 'GENERAL',
          estado: supplier.estado || 'ACTIVO',
          notas: supplier.notas || ''
        });
      } else {
        reset({
          nombre: '',
          rif: '',
          tipoIdentificacion: 'RIF',
          email: '',
          telefono: '',
          direccion: '',
          categoria: 'GENERAL',
          estado: 'ACTIVO',
          notas: ''
        });
      }
      setExpandedSection('datos');
    }
  }, [isOpen, mode, supplier, reset, setExpandedSection]);

  if (!isOpen) return null;

  const onSubmit = async (data) => {
    try {
      if (mode === 'create') {
        await createSupplierMutation.mutateAsync(data);
      } else {
        await updateSupplierMutation.mutateAsync({ id: supplier.id, data });
      }
      closeModal('supplierForm');
      addNotification(t('modals.generic.success'), t(`modals.supplier_form.notif_${mode}_success`), 'success');
    } catch (error) {
      addNotification(t('modals.generic.error'), error.message || t('modals.supplier_form.notif_error'), 'alert');
    }
  };

  const handleValidationErrors = (errors) => {
    if (Object.keys(errors).length > 0) {
      addNotification(t('modals.generic.invalid_data'), t('modals.generic.check_fields'), 'alert');
      // Auto-expand section with first error
      const firstErrorField = Object.keys(errors)[0];
      if (['nombre', 'rif', 'email', 'telefono'].includes(firstErrorField)) {
        setExpandedSection('datos');
      } else if (['direccion', 'categoria', 'estado'].includes(firstErrorField)) {
        setExpandedSection('ubicacion');
      } else {
        setExpandedSection('notas');
      }
    }
  };

  const hasExpanded = !!expandedSection;

  return (
    <Modal isOpen={isOpen} onClose={() => closeModal('supplierForm')} maxWidth={hasExpanded ? "maxW600" : "maxW350"}>
      <form
        onSubmit={handleSubmit(onSubmit, handleValidationErrors)}
        className={styles.form}
        onClick={e => e.stopPropagation()}
      >
        <Modal.Header
          title={mode === 'create' ? t('modals.supplier_form.title_new') : t('modals.supplier_form.title_edit')}
          subtitle={t('modals.supplier_form.subtitle')}
          icon={Truck}
          isSubmitting={isSubmitting}
          onClose={() => closeModal('supplierForm')}
        />

        {/* Content */}
        <Modal.Body className={styles.body}>
          <Accordion
            id="datos"
            label={t('modals.supplier_form.accordion_info')}
            icon={Briefcase}
            isExpanded={expandedSection === 'datos'}
            onToggle={toggleSection}
            hasError={!!(errors.nombre || errors.rif || errors.email)}
            t={t}
          >
            <div className={styles.grid}>
              <Input
                className={styles.colSpan2}
                label={t('modals.supplier_form.label_name')}
                placeholder={t('modals.supplier_form.placeholder_name')}
                {...register('nombre')}
                error={errors.nombre?.message}
                icon={Briefcase}
              />
              <div className={styles.idTypeContainer}>
                <div className={styles.idTypeSelectWrapper}>
                  <Select
                    label={t('common.labels.identification_types.label')}
                    {...register('tipoIdentificacion')}
                    options={[
                      { label: t('common.labels.identification_types.RIF'), value: 'RIF' },
                      { label: t('common.labels.identification_types.CI'), value: 'CI' },
                      { label: t('common.labels.identification_types.PAS'), value: 'PAS' },
                      { label: t('common.labels.identification_types.OTR'), value: 'OTR' },
                    ]}
                  />
                </div>
                <Input
                  className={styles.idTypeInput}
                  label={t(`common.labels.identification_types.${watch('tipoIdentificacion') || 'RIF'}`)}
                  placeholder={
                    watch('tipoIdentificacion') === 'RIF' ? 'J-12345678-9' :
                    watch('tipoIdentificacion') === 'CI' ? '12.345.678' :
                    t('modals.supplier_form.placeholder_rif')
                  }
                  {...register('rif')}
                  error={errors.rif?.message}
                  icon={Hash}
                />
              </div>
              <Input
                label={t('modals.supplier_form.label_phone')}
                placeholder={t('modals.supplier_form.placeholder_phone')}
                {...register('telefono')}
                error={errors.telefono?.message}
                icon={Phone}
              />
              <Input
                className={styles.colSpan2}
                label={t('modals.supplier_form.label_email')}
                type="email"
                placeholder={t('modals.supplier_form.placeholder_email')}
                {...register('email')}
                error={errors.email?.message}
                icon={Mail}
              />
            </div>
          </Accordion>

          <Accordion
            id="ubicacion"
            label={t('modals.supplier_form.accordion_location')}
            icon={MapPin}
            isExpanded={expandedSection === 'ubicacion'}
            onToggle={toggleSection}
            hasError={!!(errors.direccion || errors.categoria || errors.estado)}
            t={t}
          >
            <div className={styles.grid}>
              <Input
                className={styles.colSpan2}
                label={t('modals.supplier_form.label_address')}
                placeholder={t('modals.supplier_form.placeholder_address')}
                {...register('direccion')}
                error={errors.direccion?.message}
                icon={MapPin}
              />
              <Select
                label={t('modals.supplier_form.label_category')}
                {...register('categoria')}
                icon={Briefcase}
                options={[
                  { label: t('modals.supplier_form.category_general'), value: 'GENERAL' },
                  { label: t('modals.supplier_form.category_foods'), value: 'ALIMENTOS' },
                  { label: t('modals.supplier_form.category_drinks'), value: 'BEBIDAS' },
                  { label: t('modals.supplier_form.category_cleaning'), value: 'LIMPIEZA' },
                  { label: t('modals.supplier_form.category_electronics'), value: 'ELECTRONICA' },
                ]}
              />
              <Select
                label={t('modals.supplier_form.label_status')}
                {...register('estado')}
                icon={ShieldCheck}
                options={[
                  { label: t('modals.supplier_form.status_active'), value: 'ACTIVO' },
                  { label: t('modals.supplier_form.status_inactive'), value: 'INACTIVO' },
                ]}
              />
            </div>
          </Accordion>

          <Accordion
            id="notas"
            label={t('modals.supplier_form.accordion_notes')}
            icon={Info}
            isExpanded={expandedSection === 'notas'}
            onToggle={toggleSection}
            t={t}
          >
            <textarea
              {...register('notas')}
              placeholder={t('modals.supplier_form.placeholder_notes')}
              className={styles.notes}
            />
          </Accordion>
        </Modal.Body>

        {/* Footer */}
        <Modal.Footer className={styles.footer}>
          <Button 
            type="button"
            variant="secondary" 
            onClick={() => closeModal('supplierForm')} 
            disabled={isSubmitting} 
            className={styles.cancelBtn}
          >
            {t('modals.generic.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className={styles.submitBtn}
            icon={isSubmitting ? Loader2 : (mode === 'create' ? Truck : Edit3)}
          >
            {isSubmitting ? t('modals.supplier_form.submit_saving') : (mode === 'create' ? t('modals.supplier_form.submit_new') : t('modals.supplier_form.submit_edit'))}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};
