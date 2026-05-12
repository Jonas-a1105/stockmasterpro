import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { useStore } from '@/store/useStore';

interface PurchaseParams {
  page?: number;
  limit?: number;
  supplierId?: number;
  startDate?: string;
  endDate?: string;
}

interface PurchaseItem {
  id: number;
  cantidad: number;
  costo: number;
}

interface PurchaseData {
  supplierId: number;
  metodoPago: string;
  items: PurchaseItem[];
  total: number;
  referencia?: string;
  notas?: string;
}

export const usePurchasesQuery = (params: PurchaseParams = {}) => {
  return useQuery({
    queryKey: ['purchases', params],
    queryFn: async () => {
      const query = new URLSearchParams(params as Record<string, string>).toString();
      const res = await authFetch(`${API_BASE}/api/purchases?${query}`);
      if (!res.ok) throw new Error('Error al cargar compras');
      return res.json();
    },
    staleTime: 1000 * 60 * 2,
  });
};

export const usePurchasesBySupplierQuery = (supplierId: number | null) => {
  return useQuery({
    queryKey: ['purchases', 'supplier', supplierId],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/purchases/supplier/${supplierId}`);
      if (!res.ok) throw new Error('Error al cargar historial de compras');
      return res.json();
    },
    enabled: !!supplierId,
    staleTime: 1000 * 60 * 5,
  });
};

export const useProcessPurchaseMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async (purchaseData: PurchaseData) => {
      const res = await authFetch(`${API_BASE}/api/purchases`, {
        method: 'POST',
        body: purchaseData,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al procesar compra');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      useStore.getState().fetchActiveSession();
    },
    onError: (error: Error) => {
      addNotification({
        title: 'Error',
        message: error.message,
        type: 'error',
      });
    },
  });
};
