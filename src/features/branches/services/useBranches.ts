import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';

export const useBranchesQuery = () => {
  return useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/branches`);
      if (!res.ok) throw new Error('Error al cargar sucursales');
      return res.json();
    },
    staleTime: 1000 * 60 * 30, // 30 minutes (branches rarely change)
  });
};

export const useBranchTransfersQuery = () => {
  return useQuery({
    queryKey: ['branchTransfers'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/branches/transfers`);
      if (!res.ok) throw new Error('Error al cargar traslados');
      return res.json();
    },
  });
};

export const useCreateTransferMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { sourceBranchId: number, destBranchId: number, productId: number, quantity: number, reference?: string }) => {
      const res = await authFetch(`${API_BASE}/api/branches/transfers`, {
        method: 'POST',
        body: data,
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || 'Error al crear traslado');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branchTransfers'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};
