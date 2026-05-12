import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authFetch, API_BASE } from '@/store/api';
import { useStore } from '@/store/useStore';
import { Supplier } from '@/store/types';

interface PaymentData {
  monto: number;
  metodoPago: string;
  referencia?: string;
  notas?: string;
}

export const useSuppliersQuery = () => {
  return useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/suppliers`);
      const data = await res.json();
      return Array.isArray(data) ? data : (data.data || []);
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useSupplierDebtReportQuery = () => {
  return useQuery({
    queryKey: ['suppliers', 'debt-report'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/suppliers/debtors/report`);
      const data = await res.json();
      return Array.isArray(data) ? data : (data.data || []);
    },
    staleTime: 1000 * 60 * 5,
  });
};

export const useSupplierDetailQuery = (id: number | null) => {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${id}`);
      if (!res.ok) throw new Error('Error al cargar proveedor');
      return res.json();
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  });
};

export const useSupplierTransactionsQuery = (supplierId: number | null) => {
  return useQuery({
    queryKey: ['suppliers', supplierId, 'transactions'],
    queryFn: async () => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${supplierId}/transactions`);
      if (!res.ok) throw new Error('Error al cargar transacciones del proveedor');
      return res.json();
    },
    enabled: !!supplierId,
  });
};

export const useCreateSupplierMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async (supplierData: Partial<Supplier>) => {
      const res = await authFetch(`${API_BASE}/api/suppliers`, {
        method: 'POST',
        body: supplierData,
      });
      if (!res.ok) throw new Error('Error al registrar proveedor');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      addNotification({
        title: 'Éxito',
        message: `${variables.nombre} agregado correctamente`,
        type: 'success',
      });
    },
  });
};

export const useUpdateSupplierMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Supplier> }) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${id}`, {
        method: 'PUT',
        body: data,
      });
      if (!res.ok) throw new Error('Error al actualizar proveedor');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['suppliers', variables.id] });
      addNotification({
        title: 'Info',
        message: `${variables.data.nombre} actualizado correctamente`,
        type: 'info',
      });
    },
  });
};

export const useDeleteSupplierMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar proveedor');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      addNotification({
        title: 'Info',
        message: 'Proveedor eliminado correctamente',
        type: 'info',
      });
    },
  });
};

export const useCreateSupplierPaymentMutation = () => {
  const queryClient = useQueryClient();
  const addNotification = useStore((state) => state.addNotification);

  return useMutation({
    mutationFn: async ({ supplierId, paymentData }: { supplierId: number; paymentData: PaymentData }) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${supplierId}/payments`, {
        method: 'POST',
        body: paymentData,
      });
      if (!res.ok) throw new Error('Error al registrar pago');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['suppliers', variables.supplierId] });
      useStore.getState().fetchActiveSession();
      addNotification({
        title: 'Éxito',
        message: 'Pago registrado correctamente',
        type: 'success',
      });
    },
  });
};
