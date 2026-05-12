import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Users, MapPin, CreditCard,
  Phone, Mail,
  ShieldCheck, Globe, Hash, Info, Calendar as CalendarIcon, Edit3,
  Loader2
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useClientForm, getInitialData } from '@/features/clients/hooks/useClientForm';
import { useCreateClientMutation, useUpdateClientMutation } from '@/features/clients/services/useContacts';
import { Button } from '@/components/shared/Button/Button';
import { Input } from '@/components/shared/Input/Input';
import { Select } from '@/components/shared/Select/Select';
import { Modal } from '@/components/shared/Modal/Modal';
import { Accordion } from '@/components/shared/Accordion/Accordion';
import { useTranslation } from 'react-i18next';
import { clientSchema } from '@/utils/validators';
import styles from './ClientFormModal.module.css';

interface ClientFormData {
  nombre: string;
  tipoIdentificacion: string;
  rif: string;
  telefono: string;
  email: string;
  direccion: string;
  ciudad: string;
  codigoPostal: string;
  limiteCredito: number;
  diasCredito: string;
  exentoIva: boolean;
  notas: string;
}

export const ClientFormModal = () => {
  const clientModalState = useStore(state => state.modals.clientForm);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);
  const createClientMutation = useCreateClientMutation();
  const updateClientMutation = useUpdateClientMutation();
  const { isOpen, mode, client } = clientModalState;

  const {
    expandedSection,
    toggleSection,
    setExpandedSection
  } = useClientForm();
  const { t } = useTranslation('common');

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: getInitialData(client)
  });

  useEffect(() => {
    if (isOpen) {
      reset(getInitialData(client));
      setExpandedSection('datos');
    }
  }, [isOpen, client, reset, setExpandedSection]);

  if (!isOpen) return null;

  const onSubmit = async (data: ClientFormData) => {
    try {
      if (mode === 'create') {
        await createClientMutation.mutateAsync(data);
      } else if (client) {
        await updateClientMutation.mutateAsync({ id: client.id as number, data });
      }
      closeModal('clientForm');
      addNotification(t('modals.generic.success'), t(`modals.client_form.notif_${mode}_success`), 'success');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '';
      addNotification(t('modals.generic.error'), errorMessage || t('modals.client_form.notif_error'), 'alert');
    }
  };

  const onError = () => {
    const firstError = Object.keys(errors)[0];
    if (['nombre', 'rif', 'email', 'telefono'].includes(firstError)) setExpandedSection('datos');
    else if (['direccion', 'ciudad', 'codigoPostal'].includes(firstError)) setExpandedSection('ubicacion');
    else if (['limiteCredito', 'diasCredito', 'exentoIva'].includes(firstError)) setExpandedSection('credito');

    addNotification(t('modals.generic.invalid_data'), t('modals.generic.check_fields'), 'alert');
  };

  const hasExpanded = !!expandedSection;

  return (
    <Modal isOpen={isOpen} onClose={() => closeModal('clientForm')} maxWidth={hasExpanded ? "maxW600" : "maxW350"}>
      <form
        onSubmit={handleSubmit(onSubmit, onError)}
        className={styles.form}
      >
        <Modal.Header
          title={mode === 'create' ? t('modals.client_form.title_new') : t('modals.client_form.title_edit')}
          subtitle={t('modals.client_form.subtitle')}
          icon={Users}
          onClose={() => closeModal('clientForm')}
          isSubmitting={isSubmitting}
        />

        <Modal.Body>
          <Accordion
            id="datos"
            label={t('modals.client_form.accordion_info')}
            icon={Users}
            isExpanded={expandedSection === 'datos'}
            onToggle={toggleSection}
            hasError={!!(errors.nombre || errors.rif || errors.email)}
          >
            <div className={styles.formGrid}>
              <Input
                className={styles.formGridFull}
                label={t('modals.client_form.label_name')}
                placeholder={t('modals.client_form.placeholder_name')}
                {...register('nombre')}
                error={errors.nombre?.message}
                icon={Users}
              />
              <div className={`${styles.formRow} ${styles.formRowStart}`}>
                <div className={styles.formFieldSmall}>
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
                  className={styles.formFieldLarge}
                  label={t(`common.labels.identification_types.${watch('tipoIdentificacion') || 'RIF'}`)}
                  placeholder={
                    watch('tipoIdentificacion') === 'RIF' ? 'J-12345678-9' :
                    watch('tipoIdentificacion') === 'CI' ? '12.345.678' :
                    t('modals.client_form.placeholder_rif')
                  }
                  {...register('rif')}
                  error={errors.rif?.message}
                  icon={Hash}
                />
              </div>
              <Input
                label={t('modals.client_form.label_phone')}
                placeholder={t('modals.client_form.placeholder_phone')}
                {...register('telefono')}
                error={errors.telefono?.message}
                icon={Phone}
              />
              <Input
                className={styles.formGridFull}
                label={t('modals.client_form.label_email')}
                type="email"
                placeholder={t('modals.client_form.placeholder_email')}
                {...register('email')}
                error={errors.email?.message}
                icon={Mail}
              />
            </div>
          </Accordion>

          <Accordion
            id="ubicacion"
            label={t('modals.client_form.accordion_location')}
            icon={MapPin}
            isExpanded={expandedSection === 'ubicacion'}
            onToggle={toggleSection}
            hasError={!!(errors.direccion || errors.ciudad)}
          >
            <div className={styles.formGrid}>
              <Input
                className={styles.formGridFull}
                label={t('modals.client_form.label_address')}
                placeholder={t('modals.client_form.placeholder_address')}
                {...register('direccion')}
                error={errors.direccion?.message}
                icon={MapPin}
              />
              <Input
                label={t('modals.client_form.label_city')}
                placeholder={t('modals.client_form.placeholder_city')}
                {...register('ciudad')}
                icon={Globe}
              />
              <Input
                label={t('modals.client_form.label_zip')}
                placeholder={t('modals.client_form.placeholder_zip')}
                {...register('codigoPostal')}
                icon={Hash}
              />
            </div>
          </Accordion>

          <Accordion
            id="credito"
            label={t('modals.client_form.accordion_credit')}
            icon={CreditCard}
            isExpanded={expandedSection === 'credito'}
            onToggle={toggleSection}
          >
            <div className={styles.formGrid}>
              <Input
                label={t('modals.client_form.label_credit_limit')}
                type="number"
                placeholder="0.00"
                {...register('limiteCredito')}
                icon={CreditCard}
              />
              <Controller
                name="diasCredito"
                control={control}
                render={({ field }) => (
                  <Select
                    label={t('modals.client_form.label_credit_days')}
                    icon={CalendarIcon}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    options={[
                      { label: t('modals.client_form.credit_cash'), value: '0' },
                      { label: t('modals.client_form.credit_7'), value: '7' },
                      { label: t('modals.client_form.credit_15'), value: '15' },
                      { label: t('modals.client_form.credit_30'), value: '30' },
                      { label: t('modals.client_form.credit_45'), value: '45' },
                    ]}
                  />
                )}
              />
              <div className={styles.creditToggleCard}>
                <div className={styles.creditToggleContent}>
                  <div className={styles.creditToggleIcon}>
                    <ShieldCheck size={18} />
                  </div>
                  <div className={styles.creditToggleText}>
                    <p className={styles.creditToggleTitle}>{t('modals.client_form.label_tax_exempt_title')}</p>
                    <p className={`matte-label text-slate-500`}>{t('modals.client_form.label_tax_exempt_desc')}</p>
                  </div>
                </div>
                <label className={styles.toggleSwitch}>
                  <input
                    type="checkbox"
                    {...register('exentoIva')}
                    className={styles.toggleInput}
                  />
                  <div className={styles.toggleTrack}>
                    <div className={styles.toggleThumb}></div>
                  </div>
                </label>
              </div>
            </div>
          </Accordion>

          <Accordion
            id="notas"
            label={t('modals.client_form.accordion_notes')}
            icon={Info}
            isExpanded={expandedSection === 'notas'}
            onToggle={toggleSection}
          >
            <div className={styles.notesContainer}>
              <textarea
                {...register('notas')}
                placeholder={t('modals.client_form.placeholder_notes')}
                className={styles.notesTextarea}
              />
            </div>
          </Accordion>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => closeModal('clientForm')} disabled={isSubmitting} className="flex-1">
            {t('modals.generic.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex-[2] py-4"
            icon={isSubmitting ? Loader2 : (mode === 'create' ? Users : Edit3)}
          >
            {isSubmitting ? t('modals.generic.loading') : (mode === 'create' ? t('modals.client_form.submit_new') : t('modals.client_form.submit_edit'))}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default ClientFormModal;