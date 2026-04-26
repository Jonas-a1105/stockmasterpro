import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE } from '@/store/api.js';
import { useStore } from '@/store/useStore.js';
import { useNotify } from '@/hooks/useNotify.js';

export const usePurchasesQuery = () => {
  return useQuery({
    queryKey: ['purchases'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/purchases`);
      if (!res.ok) throw new Error('Error al cargar compras');
      return res.json();
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useProcessPurchaseMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (purchaseData) => {
      const res = await fetch(`${API_BASE}/api/purchases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(purchaseData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Error al procesar compra');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] }); // Stock updated
      notify.success('Compra Exitosa', 'La compra se procesó correctamente.');
    },
    onError: (error) => {
      notify.alert('Error', error.message);
    }
  });
};
