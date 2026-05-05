import { API_BASE, authFetch } from '../api.js';

export const createAuthSlice = (set, get) => ({
  authView: 'login',
  setAuthView: (view) => set({ authView: view }),
  user: null,
  token: null,
  isAuthenticated: false,
  
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        body: { email, password },
        skipAuthCheck: true // Don't logout if login fails
      });
      const data = await response.json();
      
      if (response.ok && data.success) {
        set({ 
          user: data.user, 
          token: data.token,
          isAuthenticated: true, 
          isLoading: false 
        });
        
        get().addNotification(
          'Sesión Iniciada', 
          `Bienvenido de nuevo, ${data.user.nombre}.`, 
          'success'
        );
        return { success: true };
      }
      set({ isLoading: false });
      return { success: false, error: data.error || 'Credenciales inválidas' };
    } catch (err) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  register: async (userData) => {
    set({ isLoading: true });
    try {
      const response = await authFetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        body: userData,
        skipAuthCheck: true
      });
      const data = await response.json();
      
      if (response.ok && data.success) {
        return get().login(userData.email, userData.password);
      }
      set({ isLoading: false });
      return { success: false, error: data.error || 'No se pudo completar el registro' };
    } catch (err) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  logout: () => {
    set({ user: null, token: null, isAuthenticated: false });
    get().addNotification('Sesión Cerrada', 'Has cerrado tu sesión correctamente.', 'info');
  }
});
