import { authFetch, API_BASE } from '../api';
import { CashSession } from '../types';

interface CashState {
  activeSession: CashSession | null;
  isCashLoading: boolean;
  fetchActiveSession: () => Promise<void>;
  openCashSession: (initialAmount: number, notes?: string) => Promise<boolean>;
  addCashMovement: (type: 'IN' | 'OUT', amount: number, description: string) => Promise<boolean>;
  closeCashSession: (actualAmount: number, notes?: string) => Promise<boolean | CashSession>;
}

export const createCashSlice = (set: any, get: any): CashState => ({
  activeSession: null,
  isCashLoading: false,

  fetchActiveSession: async () => {
    set({ isCashLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/cash/current`);
      const data = await response.json();
      if (response.ok) {
        set({ activeSession: data, isCashLoading: false });
      } else {
        set({ activeSession: null, isCashLoading: false });
      }
    } catch (error) {
      console.error('Error fetching cash session:', error);
      set({ activeSession: null, isCashLoading: false });
    }
  },

  openCashSession: async (initialAmount: number, notes?: string) => {
    set({ isCashLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/cash/open`, {
        method: 'POST',
        body: { initialAmount, notes },
      });
      const data = await response.json();
      if (response.ok) {
        set({ activeSession: data, isCashLoading: false });
        get().addNotification(
          'Caja Abierta',
          `Turno iniciado con ${initialAmount}`,
          'success'
        );
        return true;
      }
      const message = data?.message || 'Error al abrir caja';
      get().addNotification('Error', message, 'error');
      set({ isCashLoading: false });
      return false;
    } catch (error) {
      const msg = (error as Error)?.message || '';
      const errorMessage = msg === 'Failed to fetch' ? 'Error de conexión' : msg;
      get().addNotification('Error', errorMessage || 'Error al abrir caja', 'error');
      set({ isCashLoading: false });
      return false;
    }
  },

  addCashMovement: async (type: 'IN' | 'OUT', amount: number, description: string) => {
    set({ isCashLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/cash/movement`, {
        method: 'POST',
        body: { type, amount, description },
      });
      const data = await response.json();
      if (response.ok) {
        set({ activeSession: data, isCashLoading: false });
        get().addNotification(
          type === 'IN' ? 'Ingreso Registrado' : 'Egreso Registrado',
          `${description}: ${amount}`,
          'success'
        );
        return true;
      }
      const message = data?.message || 'Error al registrar movimiento';
      get().addNotification('Error', message, 'error');
      set({ isCashLoading: false });
      return false;
    } catch (error) {
      const msg = (error as Error)?.message || '';
      const errorMessage = msg === 'Failed to fetch' ? 'Error de conexión' : msg;
      get().addNotification(
        'Error',
        errorMessage || 'Error al registrar movimiento',
        'error'
      );
      set({ isCashLoading: false });
      return false;
    }
  },

  closeCashSession: async (actualAmount: number, notes?: string) => {
    const session = get().activeSession;
    if (!session) return false;

    set({ isCashLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/cash/close/${session.id}`, {
        method: 'POST',
        body: { actualAmount, notes },
      });
      const data = await response.json();
      if (response.ok) {
        set({ activeSession: null, isCashLoading: false });
        get().addNotification('Caja Cerrada', 'Turno finalizado correctamente', 'success');
        return data;
      }
      const message = data?.message || 'Error al cerrar caja';
      get().addNotification('Error', message, 'error');
      set({ isCashLoading: false });
      return false;
    } catch (error) {
      const msg = (error as Error)?.message || '';
      const errorMessage = msg === 'Failed to fetch' ? 'Error de conexión' : msg;
      get().addNotification('Error', errorMessage || 'Error al cerrar caja', 'error');
      set({ isCashLoading: false });
      return false;
    }
  },
});
