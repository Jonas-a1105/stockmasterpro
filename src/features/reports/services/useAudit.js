import { useQuery } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';

export const useAuditQuery = (params = {}) => {
  return useQuery({
    queryKey: ['audit', params],
    queryFn: async () => {
      const query = new URLSearchParams(params).toString();
      const res = await authFetch(`${API_BASE}/api/audit?${query}`);
      if (!res.ok) throw new Error('Error al cargar logs de auditoría');
      return res.json();
    },
    staleTime: 1000 * 60, // 1 minuto
  });
};
