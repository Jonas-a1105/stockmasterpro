import { API_BASE } from '../api.js';

export const createAuthSlice = (set, get) => ({
  authView: 'login',
  setAuthView: (view) => set({ authView: view }),
  user: null,
  isAuthenticated: false,
  
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      
      if (response.ok && data.success) {
        // NestJS nos devuelve { success: true, user: { access_token, user: { id, nombre, email, role } } }
        const session = data.user;
        set({ 
          user: session.user, 
          token: session.access_token,
          isAuthenticated: true, 
          isLoading: false 
        });
        
        get().addNotification(
          'Sesión Iniciada', 
          `Bienvenido de nuevo, ${session.user.nombre}.`, 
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
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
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
    set({ user: null, isAuthenticated: false });
    get().addNotification('Sesión Cerrada', 'Has cerrado tu sesión correctamente.', 'info');
  }
});
