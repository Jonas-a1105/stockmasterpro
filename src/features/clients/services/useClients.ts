import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { useStore } from '@/store/useStore';
import { Client } from '@/store/types';

interface PaymentData {
  monto: number;
  metodoPago: string;
  referencia?: string;
  notas?: string;
}

export const useClientsQuery = () => {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/clients`);
      const data = await res.json();
      return Array.isArray(data) ? data : (data.data || []);
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useDebtorsReportQuery = () => {
  return useQuery({
    queryKey: ['clients', 'debtors-report'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/clients/debtors/report`);
      if (!res.ok) throw new Error('Error al generar reporte de deudores');
      return res.json();
    },
    enabled: false,
  });
};

export const useClientDetailQuery = (id: number | null) => {
  return useQuery({
    queryKey: ['clients', id],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/clients/${id}`);
      if (!res.ok) throw new Error('Error al cargar cliente');
      return res.json();
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  });
};

export const useClientTransactionsQuery = (clientId: number | null) => {
  return useQuery({
    queryKey: ['clients', clientId, 'transactions'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/clients/${clientId}/transactions`);
      if (!res.ok) throw new Error('Error al cargar transacciones del cliente');
      return res.json();
    },
    enabled: !!clientId,
  });
};

export const useCreateClientMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async (clientData: Partial<Client>) => {
      const res = await authFetch(`${API_BASE}/api/clients`, {
        method: 'POST',
        body: clientData,
      });
      if (!res.ok) throw new Error('Error al registrar cliente');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      addNotification({
        title: 'Éxito',
        message: `${variables.nombre} agregado correctamente`,
        type: 'success',
      });
    },
  });
};

export const useUpdateClientMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Client> }) => {
      const res = await authFetch(`${API_BASE}/api/clients/${id}`, {
        method: 'PUT',
        body: data,
      });
      if (!res.ok) throw new Error('Error al actualizar cliente');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', variables.id] });
      addNotification({
        title: 'Info',
        message: `${variables.data.nombre} actualizado correctamente`,
        type: 'info',
      });
    },
  });
};

export const useDeleteClientMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/clients/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar cliente');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      addNotification({
        title: 'Info',
        message: 'Cliente eliminado correctamente',
        type: 'info',
      });
    },
  });
};

export const useCreateClientPaymentMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async ({ clientId, paymentData }: { clientId: number; paymentData: PaymentData }) => {
      const res = await authFetch(`${API_BASE}/api/clients/${clientId}/payments`, {
        method: 'POST',
        body: paymentData,
      });
      if (!res.ok) throw new Error('Error al registrar pago');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', variables.clientId] });
      useStore.getState().fetchActiveSession();
      addNotification({
        title: 'Éxito',
        message: 'Pago registrado correctamente',
        type: 'success',
      });
    },
  });
};
