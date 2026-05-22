import { authFetch, API_BASE } from '../api';
import { User } from '../types';

interface AuthState {
  authView: string;
  setAuthView: (view: string) => void;
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

interface RegisterData {
  nombre: string;
  email: string;
  password: string;
  rif?: string;
  telefono?: string;
  direccion?: string;
}

export const createAuthSlice = (set: any, get: any): AuthState => ({
  authView: 'login',
  setAuthView: (view: string) => set({ authView: view }),
  user: null,
  token: null,
  isAuthenticated: false,

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        body: { email, password },
        skipAuthCheck: true,
      });
      const data = await response.json();

      if (response.ok && data.token) {
        set({
          user: data.user,
          token: data.token,
          isAuthenticated: true,
          isLoading: false,
        });

        get().addNotification(
          'Sesión Iniciada',
          `Bienvenido de nuevo, ${data.user.nombre}.`,
          'success'
        );
        return { success: true };
      }
      set({ isLoading: false });
      // Handle various NestJS error response formats
      const errorMsg = typeof data.message === 'string'
        ? data.message
        : Array.isArray(data.message)
          ? data.message[0]
          : data.error || 'Credenciales inválidas';
      return { success: false, error: errorMsg };
    } catch (err) {
      set({ isLoading: false, error: (err as Error).message });
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  },

  register: async (userData: RegisterData) => {
    set({ isLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        body: userData,
        skipAuthCheck: true,
      });
      const data = await response.json();

      if (response.ok && data.success) {
        return get().login(userData.email, userData.password);
      }
      set({ isLoading: false });
      return {
        success: false,
        error: data.error || 'No se pudo completar el registro',
      };
    } catch (err) {
      set({ isLoading: false, error: (err as Error).message });
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  },

  logout: () => {
    set({ user: null, token: null, isAuthenticated: false });
    get().addNotification(
      'Sesión Cerrada',
      'Has cerrado tu sesión correctamente.',
      'info'
    );
  },
});