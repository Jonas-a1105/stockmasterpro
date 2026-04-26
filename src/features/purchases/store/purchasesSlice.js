import { API_BASE } from '../../../store/api.js';

export const createPurchasesSlice = (set, get) => ({
  purchases: [],
  purchasesTab: 'todos',

  setPurchasesTab: (tab) => set({ purchasesTab: tab }),

  fetchPurchases: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/purchases`);
      if (res.ok) {
        const data = await res.json();
        set({ purchases: data });
      }
    } catch (err) {
      console.error('Fetch purchases error:', err);
    }
  },

  processPurchase: async (purchaseData) => {
    try {
      const response = await fetch(`${API_BASE}/api/purchases`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(purchaseData)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        await get().fetchPurchases();

        // Notification logic if exists, not strictly required
        if (get().addNotification) {
          get().addNotification('Compra Exitosa', 'La compra se procesó correctamente.', 'check');
        }

        return { success: true, purchaseId: result.purchaseId };
      }

      const errorMsg = result.error || 'No se pudo procesar la compra.';
      if (get().addNotification) {
        get().addNotification('Error', errorMsg, 'alert');
      }
      return { success: false, error: errorMsg };
    } catch (error) {
      console.error('Failed to process purchase:', error);
      if (get().addNotification) {
        get().addNotification('Error Critico', 'Falla al procesar la compra', 'alert');
      }
      return { success: false, error: 'Network error or server unavailable' };
    }
  }
});
