import { Notification, SystemSettings, UpdateState } from '../types';
import { authFetch, API_BASE } from '../api';

interface NotificationInput {
  title: string;
  message: string;
  type?: Notification['type'];
}

interface SystemSliceState {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  appInitialized: boolean;
  systemSettings: SystemSettings;
  updateState: UpdateState;
  addNotification: (titleOrObj: string | NotificationInput, message?: string, type?: Notification['type']) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  removeNotification: (id: string) => void;
  fetchSystemSettings: () => Promise<void>;
  warmupSystem: () => Promise<void>;
  fetchAutomaticRate: () => Promise<number | null>;
  updateSettings: (newSettings: Partial<SystemSettings>) => Promise<boolean>;
  checkForUpdates: () => Promise<unknown>;
  downloadAndInstallUpdate: () => Promise<void>;
  resetUpdateState: () => void;
  selectedBranchId: number | null;
  setSelectedBranchId: (branchId: number | null) => void;
}

const defaultSystemSettings: SystemSettings = {
  exchangeRateMode: 'auto',
  manualExchangeRate: 1,
  automaticExchangeRate: 1,
  notificationsEnabled: true,
  theme: 'dark',
  inventoryLayout: 'bento',
  taxRate: 16.0,
  businessName: '',
  businessId: '',
  businessAddress: '',
  businessPhone: '',
  businessEmail: '',
  businessLogo: '',
  ticketMessage: '¡Gracias por su compra!',
  ticketFooter: 'www.stockmasterpro.com',
  showLogoOnTicket: true,
  showUSDOnTicket: false,
  lastUpdated: null,
};

const defaultUpdateState: UpdateState = {
  status: 'idle',
  manifest: null,
  progress: 0,
  speed: 0,
  downloaded: 0,
  total: 0,
  error: null,
};

export const createSystemSlice = (set: any, get: any): SystemSliceState => ({
  notifications: [],
  isLoading: false,
  error: null,
  appInitialized: false,
  systemSettings: defaultSystemSettings,
  updateState: defaultUpdateState,
  selectedBranchId: null,

  setSelectedBranchId: (branchId: number | null) => set({ selectedBranchId: branchId }),

  addNotification: (titleOrObj, message, type = 'info') => {
    const { notifications } = get();

    let title: string;
    let msg: string;
    let t: Notification['type'] = type;

    if (typeof titleOrObj === 'object' && titleOrObj !== null) {
      title = titleOrObj.title;
      msg = titleOrObj.message;
      t = titleOrObj.type || type;
    } else {
      title = titleOrObj as string;
      msg = message || '';
    }

    const isDuplicate = notifications.some((n: Notification) => {
      const isIdentical = n.title === title && n.message === msg;
      const isRecent =
        Date.now() - new Date(n.timestamp).getTime() < 5000;
      return isIdentical && (isRecent || !n.read);
    });

    if (isDuplicate) return;

    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const time = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const notification: Notification = {
      id,
      title,
      message: msg,
      type: t,
      time,
      read: false,
      timestamp: new Date(),
    };

    set((state: any) => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    }));
  },

  markNotificationAsRead: (id: string) =>
    set((state: any) => ({
      notifications: state.notifications.map((n: Notification) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  markAllNotificationsAsRead: () =>
    set((state: any) => ({
      notifications: state.notifications.map((n: Notification) => ({
        ...n,
        read: true,
      })),
    })),

  removeNotification: (id: string) =>
    set((state: any) => ({
      notifications: state.notifications.filter((n: Notification) => n.id !== id),
    })),

  fetchSystemSettings: async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        set((state: any) => ({
          systemSettings: {
            ...state.systemSettings,
            ...data,
            notificationsEnabled: !!data.notificationsEnabled,
            showLogoOnTicket: !!data.showLogoOnTicket,
            showUSDOnTicket: !!data.showUSDOnTicket,
          },
        }));
      }
    } catch (err) {
      console.error('Fetch settings error:', err);
    }
  },

  warmupSystem: async () => {
    try {
      await authFetch(`${API_BASE}/api/settings/warmup`);
    } catch (err) {
      console.warn('System warmup failed (non-critical):', err);
    }
  },

  fetchAutomaticRate: async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/settings/sync`, {
        method: 'POST',
      });
      if (response.ok) {
        const { rate } = await response.json();
        if (rate) {
          set((state: any) => ({
            systemSettings: {
              ...state.systemSettings,
              automaticExchangeRate: rate,
            },
          }));
          return rate;
        }
      }
    } catch (err) {
      console.error('Fetch automatic rate error:', err);
    }
    return null;
  },

  updateSettings: async (newSettings: Partial<SystemSettings>) => {
    try {
      const whitelistedFields: (keyof SystemSettings)[] = [
        'exchangeRateMode',
        'manualExchangeRate',
        'notificationsEnabled',
        'theme',
        'inventoryLayout',
        'taxRate',
        'businessName',
        'businessId',
        'businessAddress',
        'businessPhone',
        'businessEmail',
        'businessLogo',
        'ticketMessage',
        'ticketFooter',
        'showLogoOnTicket',
        'showUSDOnTicket',
      ];

      const filteredSettings: Partial<SystemSettings> = {};

      Object.keys(newSettings).forEach((key) => {
        if (whitelistedFields.includes(key as keyof SystemSettings)) {
          let value = (newSettings as any)[key];
          
          // Convert booleans to numbers for SQLite
          if (['notificationsEnabled', 'showLogoOnTicket', 'showUSDOnTicket'].includes(key)) {
            value = value ? 1 : 0;
          }
          
          (filteredSettings as any)[key] = value;
        }
      });

      const response = await authFetch(`${API_BASE}/api/settings`, {
        method: 'PUT',
        body: filteredSettings,
      });

      if (response.ok) {
        get().addNotification(
          'Configuración Guardada',
          'Los ajustes se han actualizado correctamente.',
          'success'
        );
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
    if (!(window as any).__TAURI_INTERNALS__) return null;

    set((state: any) => ({
      updateState: { ...state.updateState, status: 'checking', error: null },
    }));

    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        set((state: any) => ({
          updateState: { ...state.updateState, status: 'available', manifest: update },
        }));
        return update;
      } else {
        set((state: any) => ({
          updateState: { ...state.updateState, status: 'up-to-date' },
        }));
      }
    } catch (error) {
      console.error('Update check failed:', error);
      set((state: any) => ({
        updateState: {
          ...state.updateState,
          status: 'error',
          error: (error as Error).message || 'Error al buscar actualizaciones',
        },
      }));
    }
    return null;
  },

  downloadAndInstallUpdate: async () => {
    const { updateState } = get();
    if (!updateState.manifest) return;

    set((state: any) => ({
      updateState: { ...state.updateState, status: 'downloading', progress: 0 },
    }));

    let lastTime = Date.now();

    try {
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await (updateState.manifest as any).downloadAndInstall((event: any) => {
        switch (event.event) {
          case 'Started':
            set((state: any) => ({
              updateState: {
                ...state.updateState,
                total: event.data.contentLength,
                status: 'downloading',
              },
            }));
            break;
          case 'Progress': {
            const now = Date.now();
            const timeDiff = (now - lastTime) / 1000;
            const downloadedDiff = event.data.chunkLength;
            const speed = timeDiff > 0 ? downloadedDiff / timeDiff : 0;

            set((state: any) => ({
              updateState: {
                ...state.updateState,
                downloaded: state.updateState.downloaded + downloadedDiff,
                progress: Math.round(
                  ((state.updateState.downloaded + downloadedDiff) /
                    state.updateState.total) *
                    100
                ),
                speed,
              },
            }));

            lastTime = now;
            break;
          }
          case 'Finished':
            set((state: any) => ({
              updateState: { ...state.updateState, status: 'relaunching', progress: 100 },
            }));
            setTimeout(async () => {
              await relaunch();
            }, 1500);
            break;
        }
      });
    } catch (error) {
      console.error('Download/Install failed:', error);
      set((state: any) => ({
        updateState: {
          ...state.updateState,
          status: 'error',
          error: (error as Error).message || 'Error durante la descarga',
        },
      }));
    }
  },

  resetUpdateState: () => {
    set({ updateState: defaultUpdateState });
  },
});
