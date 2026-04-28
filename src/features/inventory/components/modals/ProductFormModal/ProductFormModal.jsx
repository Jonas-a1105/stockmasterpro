import React, { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  X, Package, Tags, DollarSign, Truck,
  ChevronDown, Barcode, Layers, MapPin,
  AlertTriangle, Calendar as CalendarIcon, Phone, ShieldCheck, Loader2,
  Camera, Upload, Image as ImageIcon, RotateCcw,
  Sparkles, Search, Wand2, Info, Calculator, Target, TrendingUp,
  ShoppingBag, ShieldAlert, AlertOctagon
} from 'lucide-react';
import { useStore } from '@/store/useStore.js';
import { useProductForm, calculatePrices } from '@/features/inventory/hooks/useProductForm.js';
import { Button, Input, Select, Modal } from '@/components/shared';
import { useTranslation } from 'react-i18next';
import { useCreateProductMutation, useUpdateProductMutation } from '@/features/inventory/services/useProducts.js';
import { productSchema } from '@/utils/validators.js';
import { formatPrice } from '@/utils/formatters.js';
import { ProductImage } from '@/features/inventory/components';
import { BarcodeScannerModal } from '@/features/inventory/components/modals';
import styles from './ProductFormModal.module.css';

/**
 * Top-level Accordion component to prevent re-mounts and focus loss.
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
          <div className={`${styles.accordionIconWrapper} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default
            }`}>
            <Icon size={18} />
          </div>
          <span className={`${styles.accordionLabel} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default
            }`}>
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

// Internal components for improved UX
const ImagePreview = ({ src, alt, className, category }) => {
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

  const [previewUrl, setPreviewUrl] = React.useState('');
  const [isCameraActive, setIsCameraActive] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isSearching, setIsSearching] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [suggestedImages, setSuggestedImages] = React.useState([]);

  const [hasCamera, setHasCamera] = React.useState(false);

  // Check for camera availability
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

  const [isScannerOpen, setIsScannerOpen] = React.useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = React.useState(false);
  const [assistantData, setAssistantData] = React.useState({ factura: '', flete: '', unidades: '' });
  const [videoRef, canvasRef] = [React.useRef(null), React.useRef(null)];
  const [isCustomPriceEnabled, setIsCustomPriceEnabled] = React.useState(false);
  const [isWholesaleCustom, setIsWholesaleCustom] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    getValues,
    formState: { errors }
  } = useForm({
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
      cantidadMayoreo: 1
    }
  });

  // Watch for price calculations
  const watchedFields = useWatch({
    control,
    name: ['costo', 'margen', 'iva', 'margenSeguridad', 'unidad', 'precio', 'precioMayoreo', 'cantidadMayoreo', 'precioMinimo', 'margenMayoreo']
  });

  const [costo, margen, iva, margenSeguridad, unidad, precioActual, precioMayoreo, cantidadMayoreo, precioMinimoManual, margenMayoreo] = watchedFields;

  // Watch ALL fields for draft persistence
  const allValues = useWatch({ control });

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
    return calculatePrices(costo, margen, iva, margenSeguridad, margenMayoreo);
  }, [costo, margen, iva, margenSeguridad, margenMayoreo]);

  // Update precio field when calculations change (Only if not in custom mode)
  useEffect(() => {
    if (!isCustomPriceEnabled) {
      setValue('precio', calculations.precioVenta);
    }
    if (!isWholesaleCustom) {
      setValue('precioMayoreo', calculations.precioMayoreoVenta);
    }
  }, [calculations.precioVenta, calculations.precioMayoreoVenta, setValue, isCustomPriceEnabled, isWholesaleCustom]);

  // Sync with store data when modal opens
  useEffect(() => {
    if (isOpen) {
      // Logic to check if we should restore a draft
      const isSameProduct = productFormDraft?.productId === product?.id;
      const isSameMode = productFormDraft?.mode === mode;
      const shouldRestore = productFormDraft && isSameMode && (mode === 'create' || isSameProduct);

      if (shouldRestore) {
        reset(productFormDraft.values);
        if (productFormDraft.values.img) {
          setPreviewUrl(productFormDraft.values.img);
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
          puntoReorden: product.puntoReorden || 0,
          unidad: product.unidad || 'und',
          img: product.img || '',
          vencimiento: product.vencimiento || '',
          ubicacion: product.ubicacion || '',
          proveedor: product.proveedor || '',
          iva: product.iva || '16',
          margen: product.margen || 0,
          precioMinimo: product.precioMinimo || 0,
          margenSeguridad: product.margenSeguridad || 5,
          precioMayoreo: product.precioMayoreo || 0,
          cantidadMayoreo: product.cantidadMayoreo || 1,
          margenMayoreo: product.margenMayoreo || 10,
          subcategoria: product.subcategoria || '',
          marca: product.marca || '',
          descripcionLarga: product.descripcionLarga || ''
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
    }
  }, [isOpen, mode, product, reset, t]); // Removed productFormDraft from deps to avoid infinite loops

  // Global Keyboard Listener for Hardware Scanner (while modal is open)
  useEffect(() => {
    if (!isOpen) return;

    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e) => {
      // If focused on a standard text input (not SKU), ignore mostly
      // But hardware scanners are MUCH faster than humans (>50ms interval)
      const now = Date.now();
      const interval = now - lastKeyTime;

      if (interval > 50) {
        buffer = '';
      }

      if (e.key.length === 1) {
        buffer += e.key;
        lastKeyTime = now;
      }

      if (e.key === 'Enter' && buffer.length >= 3) {
        // High speed + Enter detected: assume hardware scan
        setValue('sku', buffer, { shouldDirty: true, shouldValidate: true });
        addNotification(t('modals.generic.success'), `${t('modals.product_form.scanner_detecting') || 'Código Identificado'}: ${buffer}`, 'success');
        buffer = '';
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, setValue, t, addNotification]);

  // Real AI/Search functionality using Lexica.art for search and Pollinations.ai for generation
  const handleSearchImages = async () => {
    const rawNombre = getValues('nombre');
    if (!rawNombre) {
      addNotification(t('modals.generic.info'), t('modals.product_form.no_suggestions'), 'info');
      return;
    }

    // Clean name for prompt/search
    const nombre = rawNombre.replace(/[^\w\s]/gi, '').trim();
    setIsSearching(true);
    setSuggestedImages([]);

    try {
      // Senior Approach: Use local proxy to avoid CORS issues
      const response = await fetch(`/api/products/search-images?q=${encodeURIComponent(nombre)}`);
      if (!response.ok) throw new Error('Search failed');

      const data = await response.json();

      if (data.images && data.images.length > 0) {
        // Map the first 8 results for variety
        const results = data.images.slice(0, 8).map((img) => {
          const url = (img.srcSmall || img.src);
          return {
            id: img.id,
            // Original URL, backend will download it on save
            url: url
          };
        });
        setSuggestedImages(results);
      } else {
        // Fallback: If no Lexica results, generate 4 prompts for Pollinations as before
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

    // Clean name for prompt
    const nombre = rawNombre.replace(/[^\w\s]/gi, '');
    setIsGenerating(true);

    try {
      // Enhanced professional prompt for a "Wow" effect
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

  const selectSuggestedImage = (url) => {
    setValue('img', url);
    setPreviewUrl(url);
    addNotification(t('modals.generic.success'), 'Sugerencia aplicada', 'success');
  };

  const uploadImage = async (file) => {
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/products/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (result.success) {
        setValue('img', result.url);
        setPreviewUrl(result.url);
        return result.url;
      }
      throw new Error('Error en la carga');
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.upload_error') || 'No se pudo subir la imagen', 'alert');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      uploadImage(file);
    }
  };

  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.camera_error') || 'No se pudo acceder a la cámara', 'alert');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0);

      canvasRef.current.toBlob((blob) => {
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        uploadImage(file);
        stopCamera();
      }, 'image/jpeg', 0.8);
    }
  };

  const handleBarcodeScan = (code) => {
    setValue('sku', code, { shouldDirty: true, shouldValidate: true });
    setIsScannerOpen(false);
    addNotification(t('modals.generic.success'), `Código detectado: ${code}`, 'success');
  };

  const handleSuggestMinPrice = () => {
    setValue('precioMinimo', calculations.precioMinimoSugerido, { shouldDirty: true });
    addNotification(t('modals.generic.success'), t('modals.product_form.suggest_success') || 'Sugerencia aplicada', 'success');
  };

  const handleAssistantCalculate = (e) => {
    e.preventDefault();
    const invoice = parseFloat(assistantData.factura) || 0;
    const shipping = parseFloat(assistantData.flete) || 0;
    const units = parseFloat(assistantData.unidades) || 1;

    if (units <= 0) return;

    const unitCost = (invoice + shipping) / units;
    setValue('costo', unitCost.toFixed(2), { shouldDirty: true, shouldValidate: true });
    setIsAssistantOpen(false);
    setAssistantData({ factura: '', flete: '', unidades: '' }); // Reset assistant
    addNotification(t('modals.generic.success'), 'Costo calculado e inyectado', 'success');
  };

  if (!isOpen) return null;

  const isSubmitting = createProduct.isLoading || updateProduct.isLoading;

  const onSubmit = async (data) => {
    try {
      if (mode === 'create') {
        await createProduct.mutateAsync(data);
        addNotification(t('modals.generic.success'), t('modals.product_form.notif_create_success'), 'success');
      } else {
        await updateProduct.mutateAsync({ id: product.id, data });
        addNotification(t('modals.generic.success'), t('modals.product_form.notif_update_success'), 'success');
      }
      clearProductFormDraft(); // Important: clear draft on success
      closeModal('form');
    } catch (err) {
      addNotification(t('modals.generic.error'), t('modals.product_form.notif_error'), 'alert');
    }
  };

  const handleValidationErrors = (errors) => {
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
            <div className="space-y-4">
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
                  <div className="relative h-full w-full">
                    <ImagePreview
                      src={previewUrl}
                      category={getValues('categoria')}
                      alt="Preview"
                      className="object-contain"
                    />
                    <div className={styles.imagePreviewOverlay}>
                      <Button type="button" variant="secondary" size="icon" onClick={() => { setValue('img', ''); setPreviewUrl(''); }} className="bg-white/20 hover:bg-white/40 text-white border-0">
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
                      <Loader2 size={32} className="animate-spin" />
                      <span className={styles.uploadingText}>{t('modals.product_form.is_uploading') || 'Subiendo...'}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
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
                              <ImageIcon size={14} className="text-brand" />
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

              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => document.getElementById('image-upload').click()}
                  icon={Upload}
                  className="w-full text-xs"
                >
                  {t('modals.product_form.button_upload')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={startCamera}
                  disabled={isCameraActive}
                  icon={Camera}
                  className="w-full text-xs"
                >
                  {t('modals.product_form.button_camera')}
                </Button>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </Accordion>

          <Accordion
            id="principal"
            label={t('modals.product_form.accordion_principal')}
            icon={Package}
            isExpanded={expandedSection === 'principal'}
            onToggle={toggleSection}
            hasError={!!(errors.nombre || errors.sku || errors.categoria || errors.subcategoria || errors.marca || errors.descripcionLarga)}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                className="md:col-span-2"
                label={t('modals.product_form.label_name')}
                placeholder={t('modals.product_form.placeholder_name')}
                {...register('nombre')}
                icon={Package}
                error={errors.nombre?.message}
              />
              <Input
                label={t('modals.product_form.label_sku')}
                placeholder={t('modals.product_form.placeholder_sku')}
                {...register('sku')}
                icon={Barcode}
                error={errors.sku?.message}
                action={
                  <div className="flex items-center gap-1">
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
                          <Barcode size={18} className="animate-pulse" />
                          <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-green-500 rounded-full border border-white" />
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
                error={errors.categoria?.message}
              />
              <Input
                label={t('modals.product_form.label_subcategory')}
                placeholder={t('modals.product_form.placeholder_select')}
                {...register('subcategoria')}
                icon={Tags}
                error={errors.subcategoria?.message}
              />
              <Input
                className="md:col-span-2"
                label={t('modals.product_form.label_brand')}
                placeholder={t('modals.product_form.label_brand')}
                {...register('marca')}
                icon={Target}
                error={errors.marca?.message}
              />
              <div className="md:col-span-2 space-y-2">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
              {/* Cost Assistant Section */}
              {isAssistantOpen && (
                <div className={styles.assistantContainer}>
                  <div className={styles.assistantHeader}>
                    <h4 className={styles.assistantTitle}>
                      <Calculator size={16} /> {t('modals.product_form.assistant_title')}
                    </h4>
                    <button type="button" onClick={() => setIsAssistantOpen(false)} className={styles.closeAssistant}>
                      <X size={16} />
                    </button>
                  </div>
                  <div className={styles.assistantGrid}>
                    <Input
                      label={t('modals.product_form.invoice_amount')}
                      type="number"
                      placeholder="0.00"
                      value={assistantData.factura}
                      onChange={(e) => setAssistantData({ ...assistantData, factura: e.target.value })}
                    />
                    <Input
                      label={t('modals.product_form.shipping_costs')}
                      type="number"
                      placeholder="0.00"
                      value={assistantData.flete}
                      onChange={(e) => setAssistantData({ ...assistantData, flete: e.target.value })}
                    />
                    <Input
                      label={t('modals.product_form.total_units')}
                      type="number"
                      placeholder="1"
                      value={assistantData.unidades}
                      onChange={(e) => setAssistantData({ ...assistantData, unidades: e.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleAssistantCalculate}
                    disabled={!assistantData.unidades || parseFloat(assistantData.unidades) <= 0}
                    className="w-full py-3 shadow-md"
                  >
                    {t('modals.product_form.calculate')}
                  </Button>
                </div>
              )}

              <Input
                label={t('modals.product_form.label_cost')}
                type="number"
                step="0.01"
                {...register('costo')}
                icon={DollarSign}
                error={errors.costo?.message}
                action={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsAssistantOpen(!isAssistantOpen)}
                    className={styles.calculatorAction}
                    title={t('modals.product_form.assistant_title')}
                  >
                    <Calculator size={18} />
                  </Button>
                }
              />
              <Input
                label={t('modals.product_form.label_margin')}
                type="number"
                step="0.1"
                {...register('margen')}
                icon={TrendingUp}
                error={errors.margen?.message}
              />

              <Select
                label={t('modals.product_form.label_tax')}
                {...register('iva')}
                value={iva}
                icon={ShieldCheck}
                options={[
                  { label: t('modals.product_form.tax_exempt'), value: '0' },
                  { label: t('modals.product_form.tax_general'), value: '16' },
                  { label: t('modals.product_form.tax_reduced'), value: '8' },
                ]}
              />

              <Input
                label={t('modals.product_form.label_security_margin')}
                type="number"
                step="1"
                {...register('margenSeguridad')}
                icon={ShieldCheck}
                error={errors.margenSeguridad?.message}
              />

              <Input
                className="md:col-span-2"
                label={t('modals.product_form.label_min_price')}
                type="number"
                step="0.01"
                {...register('precioMinimo')}
                icon={Target}
                error={errors.precioMinimo?.message}
                placeholder="0.00"
                helper={
                  <span className="text-[10px] text-brand font-bold tracking-wider">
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
                  error={errors.precio?.message}
                  readOnly={!isCustomPriceEnabled}
                  className={!isCustomPriceEnabled ? 'opacity-80' : ''}
                  helper={
                    precioActual < parseFloat(calculations.precioMinimoSugerido) ? (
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
                    <div className="flex items-center gap-2 mb-1">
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
                      +{formatPrice(parseFloat(precioActual) - (parseFloat(calculations.montoIva) + parseFloat(costo) || 0))}
                    </div>
                  </div>
                </div>

                <div className={styles.priceDetailsGrid}>
                  <div>
                    <span className={styles.priceDetailLabel}>{t('modals.product_form.label_tax_base')}</span>
                    <span className={styles.priceDetailValue}>{formatPrice(precioActual / (1 + parseFloat(iva) / 100))}</span>
                  </div>
                  <div className="text-right">
                    <span className={styles.priceDetailLabel}>{t('modals.product_form.label_tax_amount')} ({iva}%)</span>
                    <span className={styles.priceDetailValue}>{formatPrice(precioActual - (precioActual / (1 + parseFloat(iva) / 100)))}</span>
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
            <div className="space-y-6">
              <div className={styles.infoBox}>
                <p className={styles.infoText}>
                  <ShieldAlert size={12} className="text-brand" /> {t('modals.product_form.wholesale_info')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                <Input
                  label={t('modals.product_form.label_wholesale_margin')}
                  type="number"
                  step="0.1"
                  {...register('margenMayoreo')}
                  icon={TrendingUp}
                  error={errors.margenMayoreo?.message}
                />
                <Input
                  label={t('modals.product_form.label_wholesale_min_qty')}
                  type="number"
                  {...register('cantidadMayoreo')}
                  icon={Package}
                  placeholder="12"
                  error={errors.cantidadMayoreo?.message}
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
                    error={errors.precioMayoreo?.message}
                    helper={
                      (() => {
                        const isTooLow = parseFloat(precioMayoreo) > 0 && parseFloat(precioMayoreo) < parseFloat(calculations.precioMinimoSugerido);
                        const isTooHigh = parseFloat(precioMayoreo) > parseFloat(precioActual) && parseFloat(precioActual) > 0;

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
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2 mb-4">
                                <Sparkles className="text-brand" size={16} />
                                <span className={styles.labelMuted}>
                                  Calculado automáticamente
                                </span>
                              </div>
                              <span className="text-[10px] text-brand font-bold tracking-wider">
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
            hasError={!!(errors.stock || errors.stockMin || errors.puntoReorden || errors.unidad)}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label={t('modals.product_form.label_stock_initial')}
                type="number"
                placeholder="0"
                {...register('stock')}
                icon={Package}
                error={errors.stock?.message}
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
                error={errors.stockMin?.message}
              />
              <Input
                label={t('modals.product_form.label_reorder_point')}
                type="number"
                placeholder="20"
                {...register('puntoReorden')}
                icon={RotateCcw}
                error={errors.puntoReorden?.message}
              />
              <Input
                label={t('modals.product_form.label_location')}
                placeholder={t('modals.product_form.placeholder_location')}
                {...register('ubicacion')}
                icon={MapPin}
                error={errors.ubicacion?.message}
              />
              <Input
                label={t('modals.product_form.label_expiry')}
                type="date"
                {...register('vencimiento')}
                icon={CalendarIcon}
                error={errors.vencimiento?.message}
              />
              <Input
                label={t('modals.product_form.label_supplier')}
                placeholder={t('modals.product_form.placeholder_supplier')}
                {...register('proveedor')}
                icon={Truck}
                error={errors.proveedor?.message}
              />
            </div>
          </Accordion>
        </Modal.Body>

        <Modal.Footer>
          <Button
            type="button"
            variant="ghost"
            onClick={() => closeModal('form')}
            disabled={isSubmitting}
            className="flex-1"
          >
            {t('modals.generic.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="flex-[2] py-4"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="animate-spin" size={18} /> {t('modals.generic.saving')}
              </span>
            ) : (
              mode === 'create' ? t('modals.product_form.submit_new') : t('modals.product_form.submit_edit')
            )}
          </Button>
        </Modal.Footer>

        {/* Floating Barcode Scanner (Portalled to Body) */}
        <BarcodeScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScan={handleBarcodeScan}
        />
      </form>
    </Modal>
  );
};
