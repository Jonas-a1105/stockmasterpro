import { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { purchaseSchema } from '@/utils/validators.js';
import { useStore } from '@/store/useStore.js';
import { useNotify } from '@/hooks/useNotify.js';

export const useOrderForm = (supplier) => {
  const products = useStore(state => state.products);
  const { createPurchase, closeModal } = useStore();
  const notify = useNotify();
  const [searchTerm, setSearchTerm] = useState('');

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      supplierId: supplier?.id || '',
      metodoPago: 'TRANSFERENCIA',
      referencia: '',
      notas: '',
      items: [],
      total: 0
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  // Observar items para calcular totales
  const watchedItems = useWatch({
    control,
    name: "items"
  });

  const totals = useMemo(() => {
    const subtotal = watchedItems?.reduce((acc, item) => {
      const q = parseFloat(item.cantidad) || 0;
      const c = parseFloat(item.costo) || 0;
      return acc + (q * c);
    }, 0) || 0;
    const iva = subtotal * 0.16;
    const total = subtotal + iva;
    return { subtotal, iva, total };
  }, [watchedItems]);

  // Sincronizar el campo 'total' del formulario con el cálculo reactivo
  useEffect(() => {
    setValue('total', totals.total, { shouldValidate: true });
  }, [totals.total, setValue]);

  // Actualizar proveedor si cambia el prop
  useEffect(() => {
    if (supplier) {
      setValue('supplierId', supplier.id);
    }
  }, [supplier, setValue]);

  // Búsqueda de productos
  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const term = searchTerm.toLowerCase();
    return products.filter(p =>
      p.nombre.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term)
    ).slice(0, 5);
  }, [searchTerm, products]);

  const addItem = (product) => {
    if (!product || !product.id) return;
    
    // Evitar duplicados
    const exists = watchedItems.some(item => String(item.id) === String(product.id));
    if (exists) return;

    append({
      id: product.id,
      nombre: product.nombre, // Solo para UI
      sku: product.sku || 'N/A', // Solo para UI
      costo: parseFloat(product.costo) || 0,
      cantidad: 1
    });
    setSearchTerm('');
  };

  const onSubmit = async (data) => {
    try {
      const res = await createPurchase(data);
      if (res.success) {
        closeModal('orderForm');
        notify.success('Éxito', 'Orden de compra procesada correctamente.');
        reset();
      } else {
        notify.alert('Error', res.message || 'No se pudo procesar la orden.');
      }
    } catch (error) {
      notify.alert('Error', 'Error de conexión con el servidor.');
    }
  };

  return {
    register,
    control,
    errors,
    isSubmitting,
    fields,
    remove,
    searchTerm,
    setSearchTerm,
    filteredProducts,
    addItem,
    totals,
    handleSubmit: handleSubmit(onSubmit),
    reset
  };
};
