import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';

export const useDebtsStats = () => {
  return useQuery({
    queryKey: ['debts', 'stats'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/debts/stats`);
      if (!res.ok) throw new Error('Error al cargar estadísticas de deudas');
      return res.json();
    }
  });
};

export const useDebtsActivity = (limit: number = 10) => {
  return useQuery({
    queryKey: ['debts', 'activity', limit],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/debts/activity?limit=${limit}`);
      if (!res.ok) throw new Error('Error al cargar actividad de deudas');
      return res.json();
    }
  });
};

export const useClientStatement = (clientId?: number) => {
  return useQuery({
    queryKey: ['debts', 'client', clientId, 'statement'],
    queryFn: async () => {
      if (!clientId) return null;
      const res = await authFetch(`${API_BASE}/api/debts/client/${clientId}/statement`);
      if (!res.ok) throw new Error('Error al cargar estado de cuenta del cliente');
      return res.json();
    },
    enabled: !!clientId
  });
};

export const useSupplierStatement = (supplierId?: number) => {
  return useQuery({
    queryKey: ['debts', 'supplier', supplierId, 'statement'],
    queryFn: async () => {
      if (!supplierId) return null;
      const res = await authFetch(`${API_BASE}/api/debts/supplier/${supplierId}/statement`);
      if (!res.ok) throw new Error('Error al cargar estado de cuenta del proveedor');
      return res.json();
    },
    enabled: !!supplierId
  });
};

export const useAddPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { 
      type: 'client' | 'supplier', 
      id: number, 
      amount: number, 
      method: string, 
      reference?: string,
      date?: string,
      note?: string 
    }) => {
      const endpoint = data.type === 'client' 
        ? `${API_BASE}/api/debts/client/${data.id}/payment`
        : `${API_BASE}/api/debts/supplier/${data.id}/payment`;
      
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          amount: data.amount, 
          method: data.method, 
          reference: data.reference,
          date: data.date,
          note: data.note 
        })
      });
      
      if (!res.ok) throw new Error('Error al registrar pago');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    }
  });
};
