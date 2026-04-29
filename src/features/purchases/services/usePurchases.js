import { useQuery } from '@tanstack/react-query';

const API_BASE = import.meta.env.PROD || window.__TAURI_INTERNALS__ ? 'http://127.0.0.1:3001' : '';

export const usePurchasesQuery = (params = {}) => {
  return useQuery({
    queryKey: ['purchases', params],
    queryFn: async () => {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE}/api/purchases?${query}`);
      if (!res.ok) throw new Error('Error al cargar compras');
      return res.json();
    },
    staleTime: 1000 * 60 * 2, // 2 minutos
  });
};