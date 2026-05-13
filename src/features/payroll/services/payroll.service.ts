import { authFetch, API_BASE } from '@/store/api';

export const payrollService = {
  getEmployees: async () => {
    const response = await authFetch(`${API_BASE}/api/payroll/employees`);
    if (!response.ok) throw new Error('Error');
    return response.json();
  },

  getEmployeeStats: async (userId: number) => {
    const response = await authFetch(`${API_BASE}/api/payroll/stats/${userId}`);
    if (!response.ok) throw new Error('Error');
    return response.json();
  },

  recordPayment: async (data: {
    userId: number;
    monto: number;
    periodo: string;
    metodoPago: string;
    referencia?: string;
    notas?: string;
  }) => {
    const response = await authFetch(`${API_BASE}/api/payroll/payment`, {
      method: 'POST',
      body: data
    });
    if (!response.ok) throw new Error('Error');
    return response.json();
  },
};
