import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch, UseFormRegister, UseFormSetValue, UseFormGetValues, FieldErrors, Control, useFieldArray } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  X, Package, Tags, DollarSign, Truck,
  Barcode, Layers, MapPin,
  AlertTriangle, Calendar as CalendarIcon, ShieldCheck, Loader2,
  Camera, Upload, Image as ImageIcon, RotateCcw,
  Sparkles, Search, Info, TrendingUp, Target,
  ShoppingBag, ShieldAlert, AlertOctagon, Plus, Trash2
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useProductForm, calculatePrices } from '@/features/inventory/hooks/useProductForm';
import { Button, Input, Select, Modal, Accordion } from '@/components/shared';
import { useTranslation } from 'react-i18next';
import { useCreateProductMutation, useUpdateProductMutation } from '@/features/inventory/services/useProducts';
import { API_BASE, authFetch } from '@/store/api';
import { productSchema } from '@/utils/validators';
import { formatPrice } from '@/utils/formatters';
import { ProductImage } from '@/features/inventory/components/ProductImage/ProductImage';
import { BarcodeScannerModal } from '@/features/inventory/components/modals/BarcodeScannerModal/BarcodeScannerModal';
import styles from './ProductFormModal.module.css';

interface BatchData {
  id?: number;
  batchNumber: string;
  expirationDate?: string | null;
  stock: number;
}

interface ProductFormData {
  nombre?: string;
  sku?: string;
  categoria?: string;
  precio?: number;
  costo?: number;
  stock?: number;
  stockMin?: number;
  unidad?: string;
  img?: string;
  vencimiento?: string;
  ubicacion?: string;
  proveedor?: string;
  iva?: string;
  margen?: number;
  precioMinimo?: number;
  margenSeguridad?: number;
  margenMayoreo?: number;
  precioMayoreo?: number;
  cantidadMayoreo?: number;
  subcategoria?: string;
  marca?: string;
  descripcionLarga?: string;
  puntoReorden?: number;
  batches?: BatchData[];
}

interface ImagePreviewProps {
  src?: string;
  alt?: string;
  className?: string;
  category?: string;
}

const ImagePreview = ({ src, alt, className, category }: ImagePreviewProps) => {
  const { t } = useTranslation('common');
  const isExternal = src && src.startsWith('http');

  return (
    <div className={`${styles.imagePreviewWrapper} ${className}`}>
      <ProductImage
        src={src}
        category={category}
        alt={alt}
        className={styles.productImage}
      />
      {isExternal && (
        <div className={styles.persistenceBadge}>
          <ShieldCheck size={10} />
          <span className={styles.persistenceText}>{t('modals.product_form.security_persistence') || 'Persistencia Activada'}</span>
        </div>
      )}
    </div>
  );
};

interface SuggestedImage {
  id: string;
  url: string;
}

export const ProductFormModal = () => {
  const formModalState = useStore(state => state.modals.form);
  const closeModal = useStore(state => state.closeModal);
  const addNotification = useStore(state => state.addNotification);

  const { isOpen, mode, product } = formModalState;
  const { expandedSection, toggleSection, setExpandedSection } = useProductForm();
  const productFormDraft = useStore(state => state.productFormDraft);
  const setProductFormDraft = useStore(state => state.setProductFormDraft);
  const clearProductFormDraft = useStore(state => state.clearProductFormDraft);
  const { t } = useTranslation('common');

  const createProduct = useCreateProductMutation();
  const updateProduct = useUpdateProductMutation();

  const [previewUrl, setPreviewUrl] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestedImages, setSuggestedImages] = useState<SuggestedImage[]>([]);
  const [hasCamera, setHasCamera] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantData, setAssistantData] = useState({ factura: '', flete: '', unidades: '' });
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCustomPriceEnabled, setIsCustomPriceEnabled] = useState(false);
  const [isWholesaleCustom, setIsWholesaleCustom] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const checkCamera = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setHasCamera(devices.some(device => device.kind === 'videoinput'));
      } catch (e) {
        setHasCamera(false);
      }
    };
    checkCamera();
  }, [isOpen]);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      nombre: '',
      sku: '',
      categoria: t('modals.product_form.no_category'),
      precio: 0,
      costo: 0,
      stock: 0,
      stockMin: 0,
      unidad: 'und',
      img: '',
      vencimiento: '',
      ubicacion: '',
      proveedor: '',
      iva: '16',
      margen: 0,
      precioMinimo: 0,
      margenSeguridad: 5,
      margenMayoreo: 10,
      precioMayoreo: 0,
      cantidadMayoreo: 1,
      batches: []
    }
  });

  const {
    fields: batchFields,
    append: appendBatch,
    remove: removeBatch
  } = useFieldArray({
    control,
    name: "batches"
  });

  const watchedFields = useWatch({
    control,
    name: ['costo', 'margen', 'iva', 'margenSeguridad', 'unidad', 'precio', 'precioMayoreo', 'cantidadMayoreo', 'precioMinimo', 'margenMayoreo']
  }) as [string | number, string | number, string | number, string | number, string, string | number, string | number, string | number, string | number, string | number];

  const [costo, margen, iva, margenSeguridad, unidad, precioActual, precioMayoreo, cantidadMayoreo, precioMinimoManual, margenMayoreo] = watchedFields;

  const allValues = useWatch({ control }) as ProductFormData;

  useEffect(() => {
    if (isOpen) {
      setProductFormDraft({
        mode,
        productId: product?.id,
        values: allValues
      });
    }
  }, [allValues, isOpen, mode, product?.id, setProductFormDraft]);

  const calculations = useMemo(() => {
    return calculatePrices(
      costo as number, margen as number, iva as string,
      margenSeguridad as number, margenMayoreo as number
    );
  }, [costo, margen, iva, margenSeguridad, margenMayoreo]);

  useEffect(() => {
    if (!isCustomPriceEnabled) {
      setValue('precio', calculations.precioVenta);
    }
    if (!isWholesaleCustom) {
      setValue('precioMayoreo', calculations.precioMayoreoVenta);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calculations.precioVenta, calculations.precioMayoreoVenta, setValue, isCustomPriceEnabled, isWholesaleCustom]);

  useEffect(() => {
    if (isOpen) {
      const isSameProduct = productFormDraft?.productId === product?.id;
      const isSameMode = productFormDraft?.mode === mode;
      const shouldRestore = productFormDraft && isSameMode && (mode === 'create' || isSameProduct);

      if (shouldRestore) {
        reset(productFormDraft.values as ProductFormData);
        if ((productFormDraft.values as ProductFormData)?.img) {
          setPreviewUrl((productFormDraft.values as ProductFormData).img!);
        }
      } else if (mode === 'edit' && product) {
        reset({
          nombre: product.nombre || '',
          sku: product.sku || '',
          categoria: product.categoria || t('modals.product_form.no_category'),
          precio: product.precio || 0,
          costo: product.costo || 0,
          stock: product.stock || 0,
          stockMin: product.stockMin || 0,
          puntoReorden: (product as unknown as ProductFormData).puntoReorden || 0,
          unidad: product.unidad || 'und',
          img: product.img || '',
          vencimiento: product.vencimiento || '',
          ubicacion: product.ubicacion || '',
          proveedor: product.proveedor || '',
          iva: (product as unknown as ProductFormData).iva || '16',
          margen: product.margen || 0,
          precioMinimo: (product as unknown as ProductFormData).precioMinimo || 0,
          margenSeguridad: (product as unknown as ProductFormData).margenSeguridad || 5,
          precioMayoreo: (product as unknown as ProductFormData).precioMayoreo || 0,
          cantidadMayoreo: (product as unknown as ProductFormData).cantidadMayoreo || 1,
          margenMayoreo: (product as unknown as ProductFormData).margenMayoreo || 10,
          subcategoria: (product as unknown as ProductFormData).subcategoria || '',
          marca: (product as unknown as ProductFormData).marca || '',
          descripcionLarga: (product as unknown as ProductFormData).descripcionLarga || ''
        });
        setPreviewUrl(product.img || '');
      } else {
        reset({
          nombre: '',
          sku: '',
          categoria: t('modals.product_form.no_category'),
          precio: 0,
          costo: 0,
          stock: 0,
          stockMin: 0,
          puntoReorden: 0,
          unidad: 'und',
          img: '',
          vencimiento: '',
          ubicacion: '',
          proveedor: '',
          iva: '16',
          margen: 0,
          precioMinimo: 0,
          margenSeguridad: 5,
          precioMayoreo: 0,
          cantidadMayoreo: 1,
          margenMayoreo: 10,
          subcategoria: '',
          marca: '',
          descripcionLarga: ''
        });
        setPreviewUrl('');
      }
      setSuggestedImages([]);
      setExpandedSection('principal');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, product, reset, t, setExpandedSection]);

  useEffect(() => {
    if (!isOpen) return;

    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      const interval = now - lastKeyTime;

      if (interval > 50) {
        buffer = '';
      }

      if (e.key && e.key.length === 1) {
        buffer += e.key;
        lastKeyTime = now;
      }

      if (e.key === 'Enter' && buffer.length >= 3) {
        setValue('sku', buffer, { shouldDirty: true, shouldValidate: true });
        addNotification(t('modals.generic.success'), `${t('modals.product_form.scanner_detecting') || 'Código Identificado'}: ${buffer}`, 'success');
        buffer = '';
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, setValue, t, addNotification]);

  const handleSearchImages = async () => {
    const rawNombre = getValues('nombre');
    if (!rawNombre) {
      addNotification(t('modals.generic.info'), t('modals.product_form.no_suggestions'), 'info');
      return;
    }

    const nombre = rawNombre.replace(/[^\w\s]/gi, '').trim();
    setIsSearching(true);
    setSuggestedImages([]);

    try {
      const response = await authFetch(`${API_BASE}/api/products/search-images?q=${encodeURIComponent(nombre)}`);
      if (!response.ok) throw new Error('Search failed');

      const data = await response.json() as { images?: Array<{ id: string; srcSmall?: string; src: string }> };

      if (data.images && data.images.length > 0) {
        const results = data.images.slice(0, 8).map((img) => ({
          id: img.id,
          url: img.srcSmall || img.src
        }));
        setSuggestedImages(results);
      } else {
        const searchPrompts = [
          `${nombre} product photography studio lighting`,
          `${nombre} clean packaging design 8k`,
          `${nombre} professional commercial shot`,
          `${nombre} retail product display`
        ];
        const fallbacks = searchPrompts.map((p, i) => ({
          id: `f-${i}`,
          url: `https://image.pollinations.ai/prompt/${p}?width=512&height=512&nologo=true&seed=${Math.floor(Math.random() * 1000)}`
        }));
        setSuggestedImages(fallbacks);
      }
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.search_error') || 'Error al conectar con el asistente visual', 'alert');
    } finally {
      setIsSearching(false);
    }
  };

  const handleGenerateAI = async () => {
    const rawNombre = getValues('nombre');
    if (!rawNombre) {
      addNotification(t('modals.generic.info'), t('modals.product_form.no_suggestions'), 'info');
      return;
    }

    const nombre = rawNombre.replace(/[^\w\s]/gi, '');
    setIsGenerating(true);

    try {
      const professionalPrompt = `Professional high-end studio product photography of ${nombre}, clean minimal background, perfect lighting, 8k UHD, extremely detailed, commercial advertising style`;
      const aiResult = `https://image.pollinations.ai/prompt/${professionalPrompt}?width=1080&height=1080&nologo=true&enhance=true&t=${Date.now()}`;

      setValue('img', aiResult);
      setPreviewUrl(aiResult);
      addNotification(t('modals.generic.success'), t('modals.product_form.gen_success') || '¡Imagen generada con éxito!', 'success');
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.gen_error') || 'Error en la generación de IA', 'alert');
    } finally {
      setIsGenerating(false);
    }
  };

  const selectSuggestedImage = (url: string) => {
    setValue('img', url);
    setPreviewUrl(url);
    addNotification(t('modals.generic.success'), 'Sugerencia aplicada', 'success');
  };

  const uploadImage = async (file: File) => {
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await authFetch(`${API_BASE}/api/products/upload`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json() as { success?: boolean; url?: string };
      if (result.success) {
        setValue('img', result.url!);
        setPreviewUrl(result.url!);
        return result.url;
      }
      throw new Error('Error en la carga');
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.upload_error') || 'No se pudo subir la imagen', 'alert');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadImage(file);
    }
  };

  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        (videoRef.current as HTMLVideoElement & { srcObject: MediaStream }).srcObject = stream;
      }
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.camera_error') || 'No se pudo acceder a la cámara', 'alert');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && (videoRef.current as HTMLVideoElement & { srcObject?: MediaStream }).srcObject) {
      const tracks = (videoRef.current as HTMLVideoElement & { srcObject: MediaStream }).srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (!context) return;
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);

      canvasRef.current.toBlob((blob) => {
        if (!blob) return;
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        uploadImage(file);
        stopCamera();
      }, 'image/jpeg', 0.8);
    }
  };

  const handleBarcodeScan = (code: string) => {
    setValue('sku', code, { shouldDirty: true, shouldValidate: true });
    setIsScannerOpen(false);
    addNotification(t('modals.generic.success'), `Código detectado: ${code}`, 'success');
  };

  const handleSuggestMinPrice = () => {
    setValue('precioMinimo', calculations.precioMinimoSugerido, { shouldDirty: true });
    addNotification(t('modals.generic.success'), t('modals.product_form.suggest_success') || 'Sugerencia aplicada', 'success');
  };

  const handleAssistantCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const invoice = parseFloat(assistantData.factura) || 0;
    const shipping = parseFloat(assistantData.flete) || 0;
    const units = parseFloat(assistantData.unidades) || 1;

    if (units <= 0) return;

    const unitCost = (invoice + shipping) / units;
    setValue('costo', unitCost.toFixed(2), { shouldDirty: true, shouldValidate: true });
    setIsAssistantOpen(false);
    setAssistantData({ factura: '', flete: '', unidades: '' });
    addNotification(t('modals.generic.success'), 'Costo calculado e inyectado', 'success');
  };

  if (!isOpen) return null;

  const isSubmitting = createProduct.isLoading || updateProduct.isLoading;

  const onSubmit = async (data: ProductFormData) => {
    try {
      if (mode === 'create') {
        await createProduct.mutateAsync(data as Parameters<typeof createProduct.mutateAsync>[0]);
        addNotification(t('modals.generic.success'), t('modals.product_form.notif_create_success'), 'success');
      } else {
        await updateProduct.mutateAsync({ id: product.id, data: data as Parameters<typeof updateProduct.mutateAsync>[0]['data'] });
        addNotification(t('modals.generic.success'), t('modals.product_form.notif_update_success'), 'success');
      }
      clearProductFormDraft();
      closeModal('form');
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.notif_error'), 'alert');
    }
  };

  const handleValidationErrors = (errors: FieldErrors<ProductFormData>) => {
    if (Object.keys(errors).length > 0) {
      addNotification(t('modals.generic.invalid_data'), t('modals.generic.check_fields'), 'alert');
      const firstErrorField = Object.keys(errors)[0];
      if (['nombre', 'sku', 'categoria'].includes(firstErrorField)) {
        setExpandedSection('principal');
      } else if (['precio', 'costo', 'iva', 'margen'].includes(firstErrorField)) {
        setExpandedSection('precios');
      } else {
        setExpandedSection('inventario');
      }
    }
  };

  const hasExpanded = !!expandedSection;

  return (
    <Modal isOpen={isOpen} onClose={() => closeModal('form')} maxWidth={hasExpanded ? "maxW600" : "maxW350"}>
      <form
        onSubmit={handleSubmit(onSubmit, handleValidationErrors)}
        className={styles.form}
      >
        <Modal.Header
          title={mode === 'create' ? t('modals.product_form.title_new') : t('modals.product_form.title_edit')}
          subtitle={t('modals.product_form.subtitle')}
          icon={Package}
          onClose={() => closeModal('form')}
          isSubmitting={isSubmitting}
        />

        <Modal.Body className={styles.body}>
          <Accordion
            id="imagen"
            label={t('modals.product_form.accordion_image') || 'Imagen del Producto'}
            icon={ImageIcon}
            isExpanded={expandedSection === 'imagen'}
            onToggle={toggleSection}
            hasError={false}
          >
            <div className={styles.spaceY4}>
              <div className={styles.imagePreviewBox}>
                {isCameraActive ? (
                  <div className={styles.cameraContainer}>
                    <video ref={videoRef} autoPlay playsInline className={styles.cameraVideo} />
                    <div className={styles.cameraControls}>
                      <Button type="button" size="sm" onClick={takePhoto} icon={Camera}>
                        {t('modals.product_form.button_capture') || 'Capturar'}
                      </Button>
                      <Button type="button" variant="secondary" size="sm" onClick={stopCamera} icon={X}>
                        {t('modals.generic.cancel')}
                      </Button>
                    </div>
                  </div>
                ) : previewUrl ? (
                  <div className={`${styles.relative} ${styles.hFull} ${styles.wFull}`}>
                    <ImagePreview
                      src={previewUrl}
                      category={getValues('categoria')}
                      alt="Preview"
                      className={styles.objectContain}
                    />
                    <div className={styles.imagePreviewOverlay}>
                      <Button type="button" variant="secondary" size="icon" onClick={() => { setValue('img', ''); setPreviewUrl(''); }} className={styles.imageOverlayBtn}>
                        <X size={20} />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.noImageBox}>
                    <ImageIcon size={48} className={styles.noImageIcon} />
                    <p className={styles.noImageText}>{t('modals.product_form.no_image') || 'Sin imagen'}</p>
                  </div>
                )}

                {isUploading && (
                  <div className={styles.uploadingOverlay}>
                    <div className={styles.uploadingContent}>
                      <Loader2 size={32} className={styles.animateSpin} />
                      <span className={styles.uploadingText}>{t('modals.product_form.is_uploading') || 'Subiendo...'}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.flexColGap3}>
                <div className={styles.gridCols2}>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSearchImages}
                    disabled={isSearching || isGenerating}
                    icon={isSearching ? Loader2 : Search}
                    className={`w-full text-xs font-bold border-brand/20 text-brand hover:bg-brand/5 ${isSearching ? 'animate-pulse' : ''}`}
                  >
                    {isSearching ? t('modals.product_form.searching_msg') : t('modals.product_form.button_search_images')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGenerateAI}
                    disabled={isGenerating || isSearching}
                    icon={isGenerating ? Loader2 : Sparkles}
                    className={`w-full text-xs font-bold border-amber-200 text-amber-600 hover:bg-amber-50 ${isGenerating ? 'animate-pulse' : ''}`}
                  >
                    {isGenerating ? t('modals.product_form.generating_msg') : t('modals.product_form.button_ai_generate')}
                  </Button>
                </div>

                {suggestedImages.length > 0 && (
                  <div className={styles.suggestionsBox}>
                    <div className={styles.suggestionsHeader}>
                      <span className={styles.suggestionsTitle}>
                        <ImageIcon size={12} /> {t('modals.product_form.label_suggestions') || 'Sugerencias Visuales'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSuggestedImages([])}
                        className={`${styles.iconMuted} hover:text-brand transition-colors`}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className={`${styles.suggestionsGrid} custom-scrollbar`}>
                      {suggestedImages.map((img) => (
                        <div
                          key={img.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => selectSuggestedImage(img.url)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              selectSuggestedImage(img.url);
                            }
                          }}
                          className={styles.suggestionItem}
                        >
                          <ImagePreview
                            src={img.url}
                            category={getValues('categoria')}
                            alt="Suggested"
                            loading="lazy"
                          />
                          <div className={styles.suggestionOverlay}>
                            <div className={styles.suggestionSelectIcon}>
                              <ImageIcon size={14} className={styles.textBrand} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className={styles.aiSourceText}>
                      {t('modals.product_form.ai_source') || 'Imágenes generadas en tiempo real por IA'}
                    </p>
                  </div>
                )}
              </div>

              <div className={styles.gridCols2}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => document.getElementById('image-upload')?.click()}
                  icon={Upload}
                  className={`${styles.wFull} ${styles.textXs}`}
                >
                  {t('modals.product_form.button_upload')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={startCamera}
                  disabled={isCameraActive}
                  icon={Camera}
                  className={`${styles.wFull} ${styles.textXs}`}
                >
                  {t('modals.product_form.button_camera')}
                </Button>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className={styles.hidden}
                  onChange={handleFileChange}
                />
              </div>
              <canvas ref={canvasRef} className={styles.hidden} />
            </div>
          </Accordion>

          <Accordion
            id="principal"
            label={t('modals.product_form.accordion_principal')}
            icon={Package}
            isExpanded={expandedSection === 'principal'}
            onToggle={toggleSection}
            hasError={!!(errors.nombre || errors.sku || errors.categoria || (errors as Record<string, unknown>).subcategoria || (errors as Record<string, unknown>).marca || (errors as Record<string, unknown>).descripcionLarga)}
          >
            <div className={styles.gridCols1Md2}>
              <Input
                className={styles.colSpan2}
                label={t('modals.product_form.label_name')}
                placeholder={t('modals.product_form.placeholder_name')}
                {...register('nombre')}
                icon={Package}
                error={(errors.nombre as { message?: string })?.message}
              />
              <Input
                label={t('modals.product_form.label_sku')}
                placeholder={t('modals.product_form.placeholder_sku')}
                {...register('sku')}
                icon={Barcode}
                error={(errors.sku as { message?: string })?.message}
                action={
                  <div className={styles.flexItemsCenterGap1}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (hasCamera) {
                          setIsScannerOpen(!isScannerOpen);
                        } else {
                          addNotification(t('modals.generic.info'), t('modals.product_form.hardware_scanner_info') || 'Modo Escáner Físico Activo: Simplemente escanee su producto.', 'info');
                        }
                      }}
                      className={`${isScannerOpen || !hasCamera ? 'text-brand bg-brand/10' : styles.iconMuted} hover:bg-brand/10 p-1.5 transition-colors relative`}
                      title={hasCamera ? t('modals.product_form.button_scan') : t('modals.product_form.hardware_scanner_active') || 'Escáner Físico Activo'}
                    >
                      {hasCamera ? <Camera size={18} /> : (
                        <>
                          <Barcode size={18} className={styles.animatePulse} />
                          <div className={styles.greenDot} />
                        </>
                      )}
                    </Button>
                  </div>
                }
              />
              <Input
                label={t('modals.product_form.label_category')}
                placeholder={t('modals.product_form.placeholder_select')}
                {...register('categoria')}
                icon={Layers}
                error={(errors.categoria as { message?: string })?.message}
              />
              <Input
                label={t('modals.product_form.label_subcategory')}
                placeholder={t('modals.product_form.placeholder_select')}
                {...register('subcategoria')}
                icon={Tags}
                error={((errors as Record<string, { message?: string }>).subcategoria)?.message}
              />
              <Input
                className={styles.colSpan2}
                label={t('modals.product_form.label_brand')}
                placeholder={t('modals.product_form.label_brand')}
                {...register('marca')}
                icon={Target}
                error={((errors as Record<string, { message?: string }>).marca)?.message}
              />
              <div className={`${styles.colSpan2} ${styles.spaceY2}`}>
                <label className={styles.labelMuted}>
                  <Info size={14} /> {t('modals.product_form.label_description_extended')}
                </label>
                <textarea
                  {...register('descripcionLarga')}
                  className={`${styles.textarea} custom-scrollbar`}
                  placeholder={t('modals.product_form.label_description_extended')}
                />
              </div>
            </div>
          </Accordion>

          <Accordion
            id="precios"
            label={t('modals.product_form.accordion_prices')}
            icon={DollarSign}
            isExpanded={expandedSection === 'precios'}
            onToggle={toggleSection}
            hasError={!!(errors.precio || errors.costo || errors.iva || errors.margen || errors.precioMinimo)}
          >
            <div className={styles.gridCols1Md2Relative}>
              <Input
                className={styles.colSpan2}
                label={t('modals.product_form.label_min_price')}
                type="number"
                step="0.01"
                {...register('precioMinimo')}
                icon={Target}
                error={(errors.precioMinimo as { message?: string })?.message}
                placeholder="0.00"
                helper={
                  <span className={styles.brandLabel}>
                    {t('modals.product_form.suggested_min_price', { price: calculations.precioMinimoSugerido })}
                  </span>
                }
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSuggestMinPrice}
                    className={styles.suggestAction}
                  >
                    {t('modals.product_form.button_suggest')}
                  </Button>
                }
              />

              <div className={styles.sectionDivider} />

              <div className={styles.fullWidthRow}>
                <div className={styles.toggleRow}>
                  <div className={styles.toggleInfo}>
                    <div className={`${styles.toggleIconBox} ${isCustomPriceEnabled ? styles.custom : styles.default}`}>
                      <Info size={18} />
                    </div>
                    <div>
                      <h4 className={styles.toggleTitle}>{t('modals.product_form.custom_price_toggle_title')}</h4>
                      <p className={styles.toggleDesc}>{t('modals.product_form.custom_price_toggle_desc')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isCustomPriceEnabled) {
                        setValue('precio', calculations.precioVenta);
                      }
                      setIsCustomPriceEnabled(!isCustomPriceEnabled);
                    }}
                    className={`${styles.toggleSwitch} ${isCustomPriceEnabled ? styles.active : styles.inactive}`}
                  >
                    <span className={`${styles.toggleBall} ${isCustomPriceEnabled ? styles.active : styles.inactive}`} />
                  </button>
                </div>

                <Input
                  label={t('modals.product_form.label_sale_price')}
                  type="number"
                  step="0.01"
                  {...register('precio')}
                  icon={DollarSign}
                  error={(errors.precio as { message?: string })?.message}
                  readOnly={!isCustomPriceEnabled}
                  className={!isCustomPriceEnabled ? 'opacity-80' : ''}
                  helper={
                    parseFloat(String(precioActual)) < parseFloat(calculations.precioMinimoSugerido) ? (
                      <div className={styles.inputWarning}>
                        <AlertTriangle size={14} />
                        {t('modals.product_form.warning_below_min')} ({formatPrice(calculations.precioMinimoSugerido)})
                      </div>
                    ) : (
                      <span className={`${styles.labelMuted} !text-[10px]`}>
                        {isCustomPriceEnabled ? t('modals.product_form.custom_price_enabled') : t('modals.product_form.auto_price_enabled')}
                      </span>
                    )
                  }
                />
              </div>

              <div className={styles.priceCard}>
                <div className={styles.priceHeader}>
                  <div>
                    <div className={`${styles.flexItemsCenterGap2} ${styles.mb1}`}>
                      <span className={styles.priceLabel}>{t('modals.product_form.label_suggested_price')}</span>
                      {calculations.isAtSecurityFloor && (
                        <span className={styles.securityFloorBadge}>
                          {t('modals.product_form.info_security_floor_reached')}
                        </span>
                      )}
                    </div>
                    <div className={styles.mainPriceValue}>
                      {formatPrice(calculations.precioVenta)}
                    </div>
                  </div>
                  <div className={styles.profitContainer}>
                    <span className={styles.profitLabel}>{t('modals.product_form.label_net_profit')}</span>
                    <div className={styles.profitValue}>
                      +{formatPrice(parseFloat(String(precioActual)) - (parseFloat(String(calculations.montoIva)) + parseFloat(String(costo)) || 0))}
                    </div>
                  </div>
                </div>

                <div className={styles.priceDetailsGrid}>
                  <div>
                    <span className={styles.priceDetailLabel}>{t('modals.product_form.label_tax_base')}</span>
                    <span className={styles.priceDetailValue}>{formatPrice(parseFloat(String(precioActual)) / (1 + parseFloat(String(iva)) / 100))}</span>
                  </div>
                  <div className={styles.textRight}>
                    <span className={styles.priceDetailLabel}>{t('modals.product_form.label_tax_amount')} ({iva}%)</span>
                    <span className={styles.priceDetailValue}>{formatPrice(parseFloat(String(precioActual)) - (parseFloat(String(precioActual)) / (1 + parseFloat(String(iva)) / 100)))}</span>
                  </div>
                </div>
              </div>
            </div>
          </Accordion>

          <Accordion
            id="mayoreo"
            label={t('modals.product_form.accordion_wholesale')}
            icon={ShoppingBag}
            isExpanded={expandedSection === 'mayoreo'}
            onToggle={toggleSection}
            hasError={!!(errors.precioMayoreo || errors.cantidadMayoreo)}
          >
            <div className={styles.spaceY6}>
              <div className={styles.infoBox}>
                <p className={styles.infoText}>
                  <ShieldAlert size={12} className={styles.textBrand} /> {t('modals.product_form.wholesale_info')}
                </p>
              </div>

              <div className={styles.gridCols1Md2Relative}>
                <Input
                  label={t('modals.product_form.label_wholesale_margin')}
                  type="number"
                  step="0.1"
                  {...register('margenMayoreo')}
                  icon={TrendingUp}
                  error={(errors.margenMayoreo as { message?: string })?.message}
                />
                <Input
                  label={t('modals.product_form.label_wholesale_min_qty')}
                  type="number"
                  {...register('cantidadMayoreo')}
                  icon={Package}
                  placeholder="12"
                  error={(errors.cantidadMayoreo as { message?: string })?.message}
                />

                <div className={styles.sectionDivider} />

                <div className={styles.fullWidthRow}>
                  <div className={styles.toggleRow}>
                    <div className={styles.toggleInfo}>
                      <div className={`${styles.toggleIconBox} ${isWholesaleCustom ? styles.custom : styles.default}`}>
                        <ShoppingBag size={18} />
                      </div>
                      <div>
                        <h4 className={styles.toggleTitle}>{isWholesaleCustom ? t('modals.product_form.wholesale_custom_enabled') : t('modals.product_form.wholesale_auto_enabled')}</h4>
                        <p className={styles.toggleDesc}>{t('modals.product_form.custom_price_toggle_desc')}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsWholesaleCustom(!isWholesaleCustom)}
                      className={`${styles.toggleSwitch} ${isWholesaleCustom ? styles.active : styles.inactive}`}
                    >
                      <span className={`${styles.toggleBall} ${isWholesaleCustom ? styles.active : styles.inactive}`} />
                    </button>
                  </div>

                  <Input
                    label={t('modals.product_form.label_wholesale_price')}
                    type="number"
                    step="0.01"
                    {...register('precioMayoreo')}
                    readOnly={!isWholesaleCustom}
                    disabled={!isWholesaleCustom}
                    icon={DollarSign}
                    className={!isWholesaleCustom ? styles.disabledInput : styles.activeInput}
                    error={(errors.precioMayoreo as { message?: string })?.message}
                    helper={
                      (() => {
                        const isTooLow = parseFloat(String(precioMayoreo)) > 0 && parseFloat(String(precioMayoreo)) < parseFloat(calculations.precioMinimoSugerido);
                        const isTooHigh = parseFloat(String(precioMayoreo)) > parseFloat(String(precioActual)) && parseFloat(String(precioActual)) > 0;

                        if (isTooLow) {
                          return (
                            <div className={styles.inputError}>
                              <AlertOctagon size={14} />
                              {t('modals.product_form.error_wholesale_unsafe')}
                            </div>
                          );
                        }

                        if (isTooHigh) {
                          return (
                            <div className={styles.inputWarning}>
                              <AlertTriangle size={14} />
                              {t('modals.product_form.error_wholesale_higher_than_retail')}
                            </div>
                          );
                        }

                        if (!isWholesaleCustom) {
                          return (
                            <div className={styles.gap1}>
                              <div className={`${styles.flexItemsCenterGap2} ${styles.mb4}`}>
                                <Sparkles className={styles.textBrand} size={16} />
                                <span className={styles.labelMuted}>
                                  Calculado automáticamente
                                </span>
                              </div>
                              <span className={styles.brandLabel}>
                                {t('modals.product_form.label_suggested_price')}: {formatPrice(calculations.precioMayoreoVenta)}
                              </span>
                              {calculations.isWholesaleAtSecurityFloor && (
                                <span className={styles.securityFloorBadge}>
                                  {t('modals.product_form.info_security_floor_reached')}
                                </span>
                              )}
                            </div>
                          );
                        }

                        return null;
                      })()
                    }
                  />
                </div>
              </div>
            </div>
          </Accordion>

          <Accordion
            id="inventario"
            label={t('modals.product_form.accordion_stock')}
            icon={Truck}
            isExpanded={expandedSection === 'inventario'}
            onToggle={toggleSection}
            hasError={!!(errors.stock || errors.stockMin || (errors as Record<string, unknown>).puntoReorden || errors.unidad || errors.batches)}
          >
            <div className={styles.spaceY6}>
              <div className={styles.gridCols1Md2}>
                <Input
                  label={t('modals.product_form.label_stock_initial')}
                  type="number"
                  placeholder="0"
                  {...register('stock')}
                  icon={Package}
                  error={(errors.stock as { message?: string })?.message}
                />
                <Select
                  label={t('modals.product_form.label_unit')}
                  {...register('unidad')}
                  value={unidad}
                  icon={Layers}
                  options={[
                    { label: t('inventory.units.und'), value: 'und' },
                    { label: t('inventory.units.cja'), value: 'cja' },
                    { label: t('inventory.units.blt'), value: 'blt' },
                    { label: t('inventory.units.kg'), value: 'kg' },
                    { label: t('inventory.units.gr'), value: 'gr' },
                    { label: t('inventory.units.l'), value: 'l' },
                    { label: t('inventory.units.ml'), value: 'ml' },
                    { label: t('inventory.units.pza'), value: 'pza' },
                    { label: t('inventory.units.service'), value: 'service' },
                  ]}
                />

                <Input
                  label={t('modals.product_form.label_stock_min')}
                  type="number"
                  placeholder="10"
                  {...register('stockMin')}
                  icon={AlertTriangle}
                  error={(errors.stockMin as { message?: string })?.message}
                />
                <Input
                  label={t('modals.product_form.label_reorder_point')}
                  type="number"
                  placeholder="20"
                  {...register('puntoReorden')}
                  icon={RotateCcw}
                  error={((errors as Record<string, { message?: string }>).puntoReorden)?.message}
                />
              </div>

              <div className={styles.sectionDivider} />

              <div className={styles.batchesHeader}>
                <div className={styles.flexItemsCenterGap2}>
                  <ShieldCheck size={18} className={styles.textBrand} />
                  <h3 className={styles.sectionTitle}>{t('modals.product_form.label_batches_title') || 'Gestión de Lotes / Trazabilidad'}</h3>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendBatch({ batchNumber: `LOTE-${Date.now().toString().slice(-4)}`, stock: 0 })}
                  icon={Plus}
                  className={styles.addBatchBtn}
                >
                  {t('modals.product_form.button_add_batch') || 'Agregar Lote'}
                </Button>
              </div>

              <div className={styles.batchesList}>
                {batchFields.length === 0 ? (
                  <div className={styles.noBatchesInfo}>
                    <Info size={16} />
                    <p>{t('modals.product_form.no_batches_info') || 'No hay lotes registrados para este producto.'}</p>
                  </div>
                ) : (
                  batchFields.map((field, index) => (
                    <div key={field.id} className={styles.batchCard}>
                      <div className={styles.batchCardHeader}>
                        <span className={styles.batchIndex}>#{index + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeBatch(index)}
                          className={styles.removeBatchBtn}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className={styles.batchGrid}>
                        <Input
                          label={t('modals.product_form.label_batch_number') || 'Número de Lote'}
                          {...register(`batches.${index}.batchNumber` as const)}
                          placeholder="LOTE-001"
                        />
                        <Input
                          label={t('modals.product_form.label_batch_stock') || 'Stock en Lote'}
                          type="number"
                          {...register(`batches.${index}.stock` as const)}
                          placeholder="0"
                        />
                        <Input
                          label={t('modals.product_form.label_expiry') || 'Vencimiento'}
                          type="date"
                          className={styles.colSpan2}
                          {...register(`batches.${index}.expirationDate` as const)}
                          icon={CalendarIcon}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className={styles.sectionDivider} />

              <div className={styles.gridCols1Md2}>
                <Input
                  label={t('modals.product_form.label_location')}
                  placeholder={t('modals.product_form.placeholder_location')}
                  {...register('ubicacion')}
                  icon={MapPin}
                  error={(errors.ubicacion as { message?: string })?.message}
                />
                <Input
                  label={t('modals.product_form.label_supplier')}
                  placeholder={t('modals.product_form.placeholder_supplier')}
                  {...register('proveedor')}
                  icon={Truck}
                  error={(errors.proveedor as { message?: string })?.message}
                />
              </div>
            </div>
          </Accordion>
        </Modal.Body>

        <Modal.Footer>
          <Button
            type="button"
            variant="ghost"
            onClick={() => closeModal('form')}
            disabled={isSubmitting}
            className={styles.flex1}
          >
            {t('modals.generic.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className={styles.flex2Py4}
          >
            {isSubmitting ? (
              <span className={styles.flexItemsCenterGap2}>
                <Loader2 className={styles.animateSpin} size={18} /> {t('modals.generic.saving')}
              </span>
            ) : (
              mode === 'create' ? t('modals.product_form.submit_new') : t('modals.product_form.submit_edit')
            )}
          </Button>
        </Modal.Footer>

        <BarcodeScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScan={handleBarcodeScan}
        />
      </form>
    </Modal>
  );
};

export default ProductFormModal;