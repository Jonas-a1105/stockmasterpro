import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { useStore } from '@/store/useStore';

interface SaleParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  clientId?: number;
  metodoPago?: string;
  status?: string;
  isShadow?: boolean;
}

interface SaleItem {
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  nombre?: string;
}

interface SaleData {
  cliente_id: number;
  metodo_pago: string;
  items: SaleItem[];
  subtotal: number;
  iva: number;
  total: number;
  tasa_cambio?: number;
  total_ves?: number;
  isShadow?: boolean;
}

export const useSalesQuery = (params: SaleParams = {}) => {
  return useQuery({
    queryKey: ['sales', params],
    queryFn: async () => {
      const query = new URLSearchParams(params as Record<string, string>).toString();
      const url = query ? `${API_BASE}/api/sales?${query}` : `${API_BASE}/api/sales`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error('Error al cargar ventas');
      return res.json();
    },
    staleTime: 1000 * 60 * 2,
  });
};

export const useProcessSaleMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);
  const clearCart = useStore((state) => state.clearCart);

  return useMutation({
    mutationFn: async (saleData: SaleData) => {
      const res = await authFetch(`${API_BASE}/api/sales`, {
        method: 'POST',
        body: saleData,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al procesar venta');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['pendingSales'] });
      useStore.getState().fetchActiveSession();
      clearCart();
    },
    onError: (error: Error) => {
      console.error('Mutation Error:', error);
    },
  });
};

export const usePendingSalesQuery = () => {
  return useQuery({
    queryKey: ['pendingSales'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/sales?status=PENDIENTE&limit=50`);
      if (!res.ok) throw new Error('Error al cargar ventas pendientes');
      return res.json();
    },
    staleTime: 1000 * 60,
  });
};

export const useDeleteSaleMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/sales/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Error al eliminar venta');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingSales'] });
    },
  });
};

export const useCashHistoryQuery = () => {
  return useQuery({
    queryKey: ['cashHistory'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/cash/history`);
      if (!res.ok) throw new Error('Error al cargar historial de caja');
      return res.json();
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useCashSessionQuery = (sessionId: number | null) => {
  return useQuery({
    queryKey: ['cashSession', sessionId],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/cash/${sessionId}`);
      if (!res.ok) throw new Error('Error al cargar sesión de caja');
      return res.json();
    },
    enabled: !!sessionId,
  });
};

export const useRecommendationsQuery = (productIds: number[]) => {
  return useQuery({
    queryKey: ['recommendations', productIds],
    queryFn: async () => {
      if (!productIds || productIds.length === 0) return [];
      const res = await authFetch(`${API_BASE}/api/sales/recommendations`, {
        method: 'POST',
        body: { productIds },
      });
      if (!res.ok) throw new Error('Error al cargar recomendaciones');
      return res.json();
    },
    enabled: productIds.length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useValidateShadowSaleMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/sales/${id}/validate-shadow`, {
        method: 'POST',
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || result.error || 'Error al validar venta en Shadow Mode');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

