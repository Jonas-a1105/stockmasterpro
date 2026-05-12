import { useQuery } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';

interface AuditParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  userId?: number;
  action?: string;
}

export const useAuditQuery = (params: AuditParams = {}) => {
  return useQuery({
    queryKey: ['audit', params],
    queryFn: async () => {
      const query = new URLSearchParams(params as Record<string, string>).toString();
      const res = await authFetch(`${API_BASE}/api/audit?${query}`);
      if (!res.ok) throw new Error('Error al cargar logs de auditoría');
      return res.json();
    },
    staleTime: 1000 * 60,
  });
};
