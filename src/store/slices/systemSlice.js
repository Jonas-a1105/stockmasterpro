import React from 'react';
import { API_BASE } from '@/store/api.js';


export const createSystemSlice = (set, get) => ({
  notifications: [],
  isLoading: false,
  error: null,
  systemSettings: {
    monedaPrincipal: 'USD',
    tasaCambio: 1,
    iva: 16,
    nombreEmpresa: 'StockMaster Pro',
    impresora: '',
    theme: 'dark'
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

  addNotification: (title, message, type = 'info') => {
    const id = Date.now().toString();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const notification = { id, title, message, type, time, read: false };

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
      const res = await fetch(`${API_BASE}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        set({ systemSettings: data });
      }
    } catch (err) {
      console.error('Fetch settings error:', err);
    }
  },

  updateSettings: async (newSettings) => {
    try {
      const payload = {};
      if (newSettings.exchangeRateMode !== undefined) payload.exchangeRateMode = newSettings.exchangeRateMode;
      if (newSettings.manualExchangeRate !== undefined) payload.manualExchangeRate = Number(newSettings.manualExchangeRate);
      if (newSettings.notificationsEnabled !== undefined) payload.notificationsEnabled = Boolean(newSettings.notificationsEnabled);
      if (newSettings.theme !== undefined) payload.theme = newSettings.theme;

      const response = await fetch(`${API_BASE}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        get().addNotification('Configuración Guardada', 'Los ajustes se han actualizado correctamente.', 'success');
        await get().init();
        return true;
      }
      return false;
    } catch (err) {
      get().addNotification('Error', 'No se pudieron guardar los ajustes', 'alert');
      return false;
    }
  },

  init: async () => {
    set({ isLoading: true, error: null });
    try {
      const { fetchProducts, fetchDashboardStats, fetchClients, fetchSuppliers, fetchSystemSettings } = get();
      await fetchSystemSettings();
      await fetchProducts();
      await fetchClients();
      await fetchSuppliers();
      await fetchDashboardStats();
      set({ isLoading: false });
    } catch (err) {
      console.error('Error during init:', err);
      set({ isLoading: false, error: 'Error al cargar datos iniciales. Por favor, reinicie la aplicación.' });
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

    let lastDownloaded = 0;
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
