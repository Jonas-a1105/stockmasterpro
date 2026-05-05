import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';
import { useStore } from '@/store/useStore.js';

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] }); // Stock updated
      addNotification('Venta Exitosa', 'La transacción se ha procesado correctamente.', 'mail');
      clearCart();
    },
    onError: (error) => {
      addNotification('Error de Venta', error.message, 'alert');
    }
  });
};
