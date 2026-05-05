import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';
import { useStore } from '@/store/useStore.js';
import { useTranslation } from 'react-i18next';

export const usePurchasesQuery = (params = {}) => {
  return useQuery({
    queryKey: ['purchases', params],
    queryFn: async () => {
      const query = new URLSearchParams(params).toString();
      const res = await authFetch(`${API_BASE}/api/purchases?${query}`);
      if (!res.ok) throw new Error('Error al cargar compras');
      return res.json();
    },
    staleTime: 1000 * 60 * 2, // 2 minutos
  });
};

export const useProcessPurchaseMutation = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const addNotification = useStore(state => state.addNotification);

  return useMutation({
    mutationFn: async (purchaseData) => {
      const res = await authFetch(`${API_BASE}/api/purchases`, {
        method: 'POST',
        body: purchaseData
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al procesar compra');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (error) => {
      addNotification({
        title: t('common.error'),
        message: error.message,
        type: 'error'
      });
    }
  });
};