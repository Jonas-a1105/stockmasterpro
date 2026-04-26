import { API_BASE } from '../../../store/api.js';

export const createReportSlice = (set, get) => ({
  reports: { sales: [], purchases: [], stockStatus: [], financials: null },
  dashboardStats: { totalRevenue: 0, totalSales: 0, todayRevenue: 0, todaySales: 0, creditSales: 0, creditCount: 0, methodMap: {} },
  movements: [],
  transactions: [],
  purchasesRes: [], // Detailed purchases list

  fetchReports: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/reports`);
      if (res.ok) {
        const data = await res.json();
        set({ reports: data || { sales: [], purchases: [], stockStatus: [], financials: null } });
      }
    } catch (err) {
      console.error('Fetch reports error:', err);
    }
  },

  fetchDashboardStats: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/reports/stats`);
      if (res.ok) {
        const stats = await res.json();
        set({ dashboardStats: stats });
      }
    } catch (err) {
      console.error('Fetch dashboard stats error:', err);
    }
  },

  fetchMovements: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/reports/movements`);
      const data = await res.json();
      set({ movements: Array.isArray(data) ? data : [] });
    } catch (err) {
      console.error('Fetch movements error:', err);
    }
  },

  fetchProductMovements: async (productId) => {
    if (!productId) return [];
    try {
      const res = await fetch(`${API_BASE}/api/reports/movements/product/${productId}`);
      if (!res.ok) throw new Error('Error fetching product movements');
      return await res.json();
    } catch (err) {
      console.error('Error loading product movements:', err.message);
      return [];
    }
  },

  fetchClientTransactions: async (clientId) => {
    if (!clientId) return;
    try {
      const res = await fetch(`${API_BASE}/api/clients/${clientId}/transactions`);
      if (!res.ok) throw new Error('Error fetching transactions');
      const data = await res.json();
      set({ transactions: Array.isArray(data) ? data : (data.transactions || []) });
    } catch (err) {
      console.error('Error loading client transactions:', err.message);
      set({ transactions: [] });
    }
  },

  fetchSupplierPurchases: async (supplierId) => {
    if (!supplierId) return;
    try {
      const res = await fetch(`${API_BASE}/api/purchases/supplier/${supplierId}`);
      if (!res.ok) throw new Error('Error fetching purchases');
      const data = await res.json();
      set({ purchasesRes: Array.isArray(data) ? data : (data.purchases || []) }); // Store in purchasesRes 
    } catch (err) {
      console.error('Error loading supplier purchases:', err.message);
      set({ purchasesRes: [] });
    }
  },

  fetchPurchases: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/purchases`);
      const data = await res.json();
      set({ purchasesRes: Array.isArray(data) ? data : (data.data || []) });
    } catch (err) {
      console.error('Fetch purchases error:', err);
    }
  }
});
