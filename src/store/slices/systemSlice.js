import { API_BASE, authFetch } from '../api.js';

export const createSystemSlice = (set, get) => ({
  notifications: [],
  isLoading: false,
  error: null,
  appInitialized: false,
  
  systemSettings: {
    exchangeRateMode: 'manual',
    manualExchangeRate: 1,
    automaticExchangeRate: 1,
    notificationsEnabled: true,
    theme: 'dark',
    inventoryLayout: 'bento',
    taxRate: 16.0,
    lastUpdated: null
  },

  updateState: {
    status: 'idle', // 'idle', 'checking', 'available', 'downloading', 'relaunching', 'error', 'up-to-date'
    manifest: null,
    progress: 0,
    speed: 0,
    downloaded: 0,
    total: 0,
    error: null
  },

  addNotification: (titleOrObj, message, type = 'info') => {
    const { notifications } = get();
    
    let title = titleOrObj;
    let msg = message;
    let t = type;

    // Handle object argument pattern used in some services
    if (typeof titleOrObj === 'object' && titleOrObj !== null) {
      title = titleOrObj.title;
      msg = titleOrObj.message;
      t = titleOrObj.type || 'info';
    }

    // Logic to avoid redundant notifications (identical and recent)
    // We ignore identical notifications if they are still unread OR were added in the last 5 seconds
    const isDuplicate = notifications.some(n => {
      const isIdentical = n.title === title && n.message === msg;
      const isRecent = (Date.now() - new Date(n.timestamp).getTime()) < 5000;
      return isIdentical && (isRecent || !n.read);
    });

    if (isDuplicate) return;

    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const notification = { 
      id, 
      title, 
      message: msg, 
      type: t, 
      time, 
      read: false,
      timestamp: new Date() 
    };

    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50)
    }));
  },

  markNotificationAsRead: (id) => set((state) => ({
    notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
  })),

  markAllNotificationsAsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, read: true }))
  })),

  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),

  fetchSystemSettings: async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        // Convertir campos si es necesario o asegurar que el estado se actualiza bien
        set((state) => ({ 
          systemSettings: { 
            ...state.systemSettings, 
            ...data,
            notificationsEnabled: !!data.notificationsEnabled
          } 
        }));
      }
    } catch (err) {
      console.error('Fetch settings error:', err);
    }
  },

  warmupSystem: async () => {
    try {
      // Warmup can be unauthenticated or authenticated, but settings/warmup is a GET
      // We use authFetch just in case, but it might work as a simple fetch if public
      await authFetch(`${API_BASE}/api/settings/warmup`);
    } catch (err) {
      console.warn('System warmup failed (non-critical):', err);
    }
  },

  fetchAutomaticRate: async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/settings/sync`, {
        method: 'POST'
      });
      if (response.ok) {
        const { rate } = await response.json();
        if (rate) {
          set((state) => ({
            systemSettings: {
              ...state.systemSettings,
              automaticExchangeRate: rate
            }
          }));
          return rate;
        }
      }
    } catch (err) {
      console.error('Fetch automatic rate error:', err);
    }
    return null;
  },

  updateSettings: async (newSettings) => {
    try {
      const whitelistedFields = ['exchangeRateMode', 'manualExchangeRate', 'notificationsEnabled', 'theme', 'inventoryLayout'];
      const filteredSettings = {};
      
      Object.keys(newSettings).forEach(key => {
        if (whitelistedFields.includes(key)) {
          filteredSettings[key] = newSettings[key];
        }
      });

      const response = await authFetch(`${API_BASE}/api/settings`, {
        method: 'PUT',
        body: filteredSettings
      });
      
      if (response.ok) {
        get().addNotification('Configuración Guardada', 'Los ajustes se han actualizado correctamente.', 'success');
        await get().fetchSystemSettings();
        return true;
      }
      return false;
    } catch (err) {
      get().addNotification('Error', 'No se pudieron guardar los ajustes', 'alert');
      return false;
    }
  },

  checkForUpdates: async () => {
    if (!window.__TAURI_INTERNALS__) return;

    set(state => ({ updateState: { ...state.updateState, status: 'checking', error: null } }));

    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        set(state => ({ updateState: { ...state.updateState, status: 'available', manifest: update } }));
        return update;
      } else {
        set(state => ({ updateState: { ...state.updateState, status: 'up-to-date' } }));
      }
    } catch (error) {
      console.error('Update check failed:', error);
      set(state => ({ updateState: { ...state.updateState, status: 'error', error: error.message || 'Error al buscar actualizaciones' } }));
    }
    return null;
  },

  downloadAndInstallUpdate: async () => {
    const { updateState } = get();
    if (!updateState.manifest) return;

    set(state => ({ updateState: { ...state.updateState, status: 'downloading', progress: 0 } }));

    let lastTime = Date.now();

    try {
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await updateState.manifest.downloadAndInstall((event) => {
        switch (event.event) {
          case 'Started':
            set(state => ({ updateState: { ...state.updateState, total: event.data.contentLength, status: 'downloading' } }));
            break;
          case 'Progress':
            const now = Date.now();
            const timeDiff = (now - lastTime) / 1000;
            const downloadedDiff = event.data.chunkLength;
            const speed = timeDiff > 0 ? (downloadedDiff / timeDiff) : 0;

            set(state => ({
              updateState: {
                ...state.updateState,
                downloaded: state.updateState.downloaded + downloadedDiff,
                progress: Math.round(((state.updateState.downloaded + downloadedDiff) / state.updateState.total) * 100),
                speed: speed
              }
            }));

            lastTime = now;
            break;
          case 'Finished':
            set(state => ({ updateState: { ...state.updateState, status: 'relaunching', progress: 100 } }));
            setTimeout(async () => {
              await relaunch();
            }, 1500);
            break;
        }
      });
    } catch (error) {
      console.error('Download/Install failed:', error);
      set(state => ({ updateState: { ...state.updateState, status: 'error', error: error.message || 'Error durante la descarga' } }));
    }
  },

  resetUpdateState: () => {
    set({ updateState: { status: 'idle', manifest: null, progress: 0, speed: 0, downloaded: 0, total: 0, error: null } });
  }
});
