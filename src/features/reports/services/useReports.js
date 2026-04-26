import { useQuery } from '@tanstack/react-query';
import { API_BASE } from '@/store/api.js';

export const useReportsQuery = () => {
  return useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reports`);
      if (!res.ok) throw new Error('Error al cargar reportes');
      return res.json();
    },
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
};

export const useDashboardStatsQuery = () => {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reports/stats`);
      if (!res.ok) throw new Error('Error al cargar estadísticas');
      return res.json();
    },
    staleTime: 1000 * 60, // 1 minuto
    refetchInterval: 1000 * 60 * 5, // Auto-refetch cada 5 min
  });
};

export const useMovementsQuery = () => {
  return useQuery({
    queryKey: ['movements'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reports/movements`);
      if (!res.ok) throw new Error('Error al cargar movimientos');
      return res.json();
    },
    staleTime: 1000 * 60 * 2,
  });
};

export const useProductMovementsQuery = (productId) => {
  return useQuery({
    queryKey: ['movements', 'product', productId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reports/movements/product/${productId}`);
      if (!res.ok) throw new Error('Error al cargar movimientos de producto');
      return res.json();
    },
    enabled: !!productId,
  });
};

export const useClientTransactionsQuery = (clientId) => {
  return useQuery({
    queryKey: ['transactions', 'client', clientId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/clients/${clientId}/transactions`);
      if (!res.ok) throw new Error('Error al cargar transacciones del cliente');
      const data = await res.json();
      return Array.isArray(data) ? data : (data.transactions || []);
    },
    enabled: !!clientId,
  });
};

export const useSupplierPurchasesQuery = (supplierId) => {
  return useQuery({
    queryKey: ['purchases', 'supplier', supplierId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/purchases/supplier/${supplierId}`);
      if (!res.ok) throw new Error('Error al cargar compras del proveedor');
      const data = await res.json();
      return Array.isArray(data) ? data : (data.purchases || []);
    },
    enabled: !!supplierId,
  });
};
