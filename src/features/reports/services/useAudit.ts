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
export const useInventorySnapshot = (date: string) => {
  return useQuery({
    queryKey: ['inventory-snapshot', date],
    queryFn: async () => {
      if (!date) return [];
      const res = await authFetch(`${API_BASE}/api/audit/snapshot?date=${date}`);
      if (!res.ok) throw new Error('Error al cargar snapshot de inventario');
      return res.json();
    },
    enabled: !!date,
    staleTime: 0, // Ensure we get fresh reconstructions
  });
};
