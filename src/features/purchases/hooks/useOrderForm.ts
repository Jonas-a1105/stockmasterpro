import { useState, useMemo, useEffect } from 'react';
import { useForm, useFieldArray, useWatch, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { purchaseSchema } from '@/utils/validators';
import { useStore } from '@/store/useStore';
import { useProcessPurchaseMutation } from '../services/usePurchases';
import { Supplier, Product } from '@/store/types';

interface OrderItem {
  id: number;
  nombre: string;
  sku: string;
  costo: number;
  cantidad: number;
}

interface OrderFormData {
  supplierId: number | string;
  metodoPago: string;
  referencia: string;
  notas: string;
  items: OrderItem[];
  total: number;
}

interface UseOrderFormReturn {
  register: ReturnType<UseFormReturn<OrderFormData>['register']>;
  control: UseFormReturn<OrderFormData>['control'];
  errors: UseFormReturn<OrderFormData>['formState']['errors'];
  isSubmitting: boolean;
  fields: { id: string; [key: string]: any }[];
  remove: (index: number) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filteredProducts: Product[];
  addItem: (product: Product) => void;
  totals: { subtotal: number; iva: number; total: number };
  handleSubmit: (data: OrderFormData) => Promise<void>;
  reset: UseFormReturn<OrderFormData>['reset'];
}

export const useOrderForm = (supplier: Supplier | null): UseOrderFormReturn => {
  const products = useStore((state) => (state as any).products);
  const { closeModal } = useStore();
  const { mutateAsync: processPurchase } = useProcessPurchaseMutation();
  const [searchTerm, setSearchTerm] = useState('');

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrderFormData>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      supplierId: supplier?.id || '',
      metodoPago: 'TRANSFERENCIA',
      referencia: '',
      notas: '',
      items: [],
      total: 0,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedItems = useWatch({
    control,
    name: 'items',
  });

  const taxRate = useStore((state) => state.systemSettings.taxRate) || 16.0;

  const totals = useMemo(() => {
    const subtotal =
      watchedItems?.reduce((acc: number, item: OrderItem) => {
        const q = parseFloat(String(item.cantidad)) || 0;
        const c = parseFloat(String(item.costo)) || 0;
        return acc + q * c;
      }, 0) || 0;
    const iva = subtotal * (taxRate / 100);
    const total = subtotal + iva;
    return { subtotal, iva, total };
  }, [watchedItems, taxRate]);

  useEffect(() => {
    setValue('total', totals.total, { shouldValidate: true });
  }, [totals.total, setValue]);

  useEffect(() => {
    if (supplier) {
      setValue('supplierId', supplier.id);
    }
  }, [supplier, setValue]);

  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const term = searchTerm.toLowerCase();
    return products
      .filter(
        (p: Product) =>
          p.nombre.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term)
      )
      .slice(0, 5);
  }, [searchTerm, products]);

  const addItem = (product: Product & { scannedQty?: number }, qty?: number) => {
    if (!product || !product.id) return;

    const exists = watchedItems.some(
      (item: any) => String(item.id) === String(product.id)
    );
    if (exists) return;

    const defaultQty = qty !== undefined ? qty : (product.scannedQty || 1);

    append({
      id: product.id,
      nombre: product.nombre,
      sku: product.sku || 'N/A',
      costo: parseFloat(String(product.costo)) || 0,
      cantidad: defaultQty,
    });
    setSearchTerm('');
  };

  const onSubmit = async (data: OrderFormData) => {
    try {
      await processPurchase(data as any);
      closeModal('orderForm');
      reset();
    } catch (error) {
      // Error handled by mutation onError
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
    reset,
  };
};
