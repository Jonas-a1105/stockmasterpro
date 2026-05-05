import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';
import { useNotify } from '@/hooks/useNotify.js';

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
  const notify = useNotify();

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
      notify.success('Compra Exitosa', 'La compra se procesó correctamente.');
    },
    onError: (error) => {
      notify.alert('Error', error.message);
    }
  });
};