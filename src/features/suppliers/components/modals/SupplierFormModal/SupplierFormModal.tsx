import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Truck, MapPin, Briefcase,
  Phone, Mail,
  ShieldCheck, Hash, Info, Edit3, Loader2
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useSupplierForm } from '@/features/suppliers/hooks/useSupplierForm';
import { useCreateSupplierMutation, useUpdateSupplierMutation } from '@/features/clients/services/useContacts';
import { Button } from '@/components/shared/Button/Button';
import { Input } from '@/components/shared/Input/Input';
import { Select } from '@/components/shared/Select/Select';
import { Modal } from '@/components/shared/Modal/Modal';
import { Accordion } from '@/components/shared/Accordion/Accordion';
import { useTranslation } from 'react-i18next';
import { supplierSchema } from '@/utils/validators';
import styles from './SupplierFormModal.module.css';

interface SupplierFormData {
  nombre: string;
  rif: string;
  tipoIdentificacion: string;
  email: string;
  telefono: string;
  direccion: string;
  categoria: string;
  estado: string;
  notas: string;
}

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
  } = useForm<SupplierFormData>({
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

  const onSubmit = async (data: SupplierFormData) => {
    try {
      if (mode === 'create') {
        await createSupplierMutation.mutateAsync(data);
      } else if (supplier) {
        await updateSupplierMutation.mutateAsync({ id: supplier.id as number, data });
      }
      closeModal('supplierForm');
      addNotification(t('modals.generic.success'), t(`modals.supplier_form.notif_${mode}_success`), 'success');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '';
      addNotification(t('modals.generic.error'), errorMessage || t('modals.supplier_form.notif_error'), 'alert');
    }
  };

  const handleValidationErrors = (validationErrors: Record<string, unknown>) => {
    if (Object.keys(validationErrors).length > 0) {
      addNotification(t('modals.generic.invalid_data'), t('modals.generic.check_fields'), 'alert');
      const firstErrorField = Object.keys(validationErrors)[0];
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

        <Modal.Body className={styles.body}>
          <Accordion
            id="datos"
            label={t('modals.supplier_form.accordion_info')}
            icon={Briefcase}
            isExpanded={expandedSection === 'datos'}
            onToggle={toggleSection}
            hasError={!!(errors.nombre || errors.rif || errors.email)}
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
          >
            <textarea
              {...register('notas')}
              placeholder={t('modals.supplier_form.placeholder_notes')}
              className={styles.notes}
            />
          </Accordion>
        </Modal.Body>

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

export default SupplierFormModal;