import { API_BASE } from '../api.js';

export const createContactsSlice = (set, get) => ({
  clients: [],
  suppliers: [],

  fetchClients: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/clients`);
      const data = await res.json();
      set({ clients: Array.isArray(data) ? data : (data.data || []) });
    } catch (err) {
      console.error('Fetch clients error:', err);
    }
  },

  fetchSuppliers: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/suppliers`);
      const data = await res.json();
      set({ suppliers: Array.isArray(data) ? data : (data.data || []) });
    } catch (err) {
      console.error('Fetch suppliers error:', err);
    }
  },

  createClient: async (clientData) => {
    try {
      const response = await fetch(`${API_BASE}/api/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clientData)
      });
      if (response.ok) {
        await get().fetchClients();
        set({ activeClientTab: 'todos' });
        get().addNotification('Cliente Registrado', `${clientData.nombre} añadido.`, 'success');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  updateClient: async (id, clientData) => {
    try {
      const response = await fetch(`${API_BASE}/api/clients/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clientData)
      });
      if (response.ok) {
        await get().fetchClients();
        get().addNotification('Cliente Actualizado', `${clientData.nombre} actualizado.`, 'info');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  deleteClient: async (id) => {
    try {
      const response = await fetch(`${API_BASE}/api/clients/${id}`, { method: 'DELETE' });
      if (response.ok) {
        await get().fetchClients();
        get().addNotification('Cliente Eliminado', 'El registro ha sido borrado.', 'info');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  createClientPayment: async (clientId, paymentData) => {
    try {
      const response = await fetch(`${API_BASE}/api/clients/${clientId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData)
      });
      if (response.ok) {
        await get().init();
        get().addNotification('Pago Registrado', 'Abono procesado correctamente.', 'success');
        return { success: true };
      }
      const result = await response.json();
      return { success: false, error: result.error };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  createSupplier: async (supplierData) => {
    try {
      const response = await fetch(`${API_BASE}/api/suppliers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supplierData)
      });
      if (response.ok) {
        await get().fetchSuppliers();
        set({ activeSupplierTab: 'todos' });
        get().addNotification('Proveedor Registrado', `${supplierData.nombre} añadido.`, 'success');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  updateSupplier: async (id, supplierData) => {
    try {
      const response = await fetch(`${API_BASE}/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supplierData)
      });
      if (response.ok) {
        await get().init();
        get().addNotification('Proveedor Actualizado', `${supplierData.nombre} actualizado.`, 'info');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  deleteSupplier: async (id) => {
    try {
      const response = await fetch(`${API_BASE}/api/suppliers/${id}`, { method: 'DELETE' });
      if (response.ok) {
        await get().init();
        get().addNotification('Proveedor Eliminado', 'El registro ha sido borrado.', 'info');
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  createSupplierPayment: async (supplierId, paymentData) => {
    try {
      const response = await fetch(`${API_BASE}/api/suppliers/${supplierId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData)
      });
      if (response.ok) {
        await get().init();
        get().addNotification('Pago Registrado', 'Pago a proveedor procesado.', 'success');
        return { success: true };
      }
      const result = await response.json();
      return { success: false, error: result.error };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
});
