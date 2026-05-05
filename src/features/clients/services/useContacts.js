import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE, authFetch } from '@/store/api.js';
import { useNotify } from '@/hooks/useNotify.js';

// --- Clients ---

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

export const useCreateClientMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (clientData) => {
      const res = await authFetch(`${API_BASE}/api/clients`, {
        method: 'POST',
        body: clientData
      });
      if (!res.ok) throw new Error('Error al registrar cliente');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      notify.success('Cliente Registrado', `${variables.nombre} añadido.`);
    }
  });
};

export const useUpdateClientMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await authFetch(`${API_BASE}/api/clients/${id}`, {
        method: 'PUT',
        body: data
      });
      if (!res.ok) throw new Error('Error al actualizar cliente');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      notify.info('Cliente Actualizado', `${variables.data.nombre} actualizado.`);
    }
  });
};

export const useDeleteClientMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (id) => {
      const res = await authFetch(`${API_BASE}/api/clients/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar cliente');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      notify.info('Cliente Eliminado', 'El registro ha sido borrado.');
    }
  });
};

// --- Suppliers ---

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

export const useCreateSupplierMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (supplierData) => {
      const res = await authFetch(`${API_BASE}/api/suppliers`, {
        method: 'POST',
        body: supplierData
      });
      if (!res.ok) throw new Error('Error al registrar proveedor');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      notify.success('Proveedor Registrado', `${variables.nombre} añadido.`);
    }
  });
};

export const useUpdateSupplierMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${id}`, {
        method: 'PUT',
        body: data
      });
      if (!res.ok) throw new Error('Error al actualizar proveedor');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      notify.info('Proveedor Actualizado', `${variables.data.nombre} actualizado.`);
    }
  });
};

export const useDeleteSupplierMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (id) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar proveedor');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      notify.info('Proveedor Eliminado', 'El registro ha sido borrado.');
    }
  });
};

// --- Payments ---

export const useCreateClientPaymentMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({ clientId, paymentData }) => {
      const res = await authFetch(`${API_BASE}/api/clients/${clientId}/payments`, {
        method: 'POST',
        body: paymentData
      });
      if (!res.ok) throw new Error('Error al registrar pago');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      notify.success('Pago Registrado', 'Abono procesado correctamente.');
    }
  });
};

export const useCreateSupplierPaymentMutation = () => {
  const queryClient = useQueryClient();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({ supplierId, paymentData }) => {
      const res = await authFetch(`${API_BASE}/api/suppliers/${supplierId}/payments`, {
        method: 'POST',
        body: paymentData
      });
      if (!res.ok) throw new Error('Error al registrar pago');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      notify.success('Pago Registrado', 'Pago a proveedor procesado.');
    }
  });
};
