import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';
import { useStore } from '@/store/useStore.js';
import { useTranslation } from 'react-i18next';

export const useSalesQuery = (params = {}) => {
  return useQuery({
    queryKey: ['sales', params],
    queryFn: async () => {
      const query = new URLSearchParams(params).toString();
      const url = query ? `${API_BASE}/api/sales?${query}` : `${API_BASE}/api/sales`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error('Error al cargar ventas');
      return res.json();
    },
    staleTime: 1000 * 60 * 2, // 2 minutos
  });
};

export const useProcessSaleMutation = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const addNotification = useStore(state => state.addNotification);
  const clearCart = useStore(state => state.clearCart);

  return useMutation({
    mutationFn: async (saleData) => {
      const res = await authFetch(`${API_BASE}/api/sales`, {
        method: 'POST',
        body: saleData
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al procesar venta');
      return result;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] }); 
      clearCart();
    },
    onError: (error) => {
      // We let the component handle the specific error notification for better UX
      console.error('Mutation Error:', error);
    }
  });
};
