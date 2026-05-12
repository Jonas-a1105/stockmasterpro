import { create } from 'zustand';
import { persist, StateStorage } from 'zustand/middleware';

import { createAuthSlice } from './slices/authSlice';
import { createUISlice } from './slices/uiSlice';
import { createInventorySlice } from './slices/inventorySlice';
import { createSalesSlice } from './slices/salesSlice';
import { createSystemSlice } from './slices/systemSlice';
import { createCashSlice } from './slices/cashSlice';

const storage: StateStorage = {
  getItem: (name: string): string | null => {
    const value = localStorage.getItem(name);
    return value || null;
  },
  setItem: (name: string, value: string): void => {
    localStorage.setItem(name, value);
  },
  removeItem: (name: string): void => {
    localStorage.removeItem(name);
  },
};

export const useStore = create(
  persist(
    (set, get) => ({
      ...createAuthSlice(set, get),
      ...createUISlice(set, get),
      ...createInventorySlice(set, get),
      ...createSalesSlice(set, get),
      ...createSystemSlice(set, get),
      ...createCashSlice(set, get),

      appInitialized: false,
      _hasHydrated: false,
      setHasHydrated: (state: boolean) => set({ _hasHydrated: state }),

      init: async () => {
        // Wait for hydration to complete before proceeding
        if (!get()._hasHydrated) {
          await new Promise((resolve) => {
            const checkHydration = () => {
              if (get()._hasHydrated) resolve(true);
              else setTimeout(checkHydration, 50);
            };
            checkHydration();
          });
        }

        set({ isLoading: true, error: null });
        try {
          const { warmupSystem, fetchSystemSettings, addNotification } = get();

          await warmupSystem();

          await fetchSystemSettings();

          await get().fetchActiveSession();

          set({ isLoading: false });

          if (!get().appInitialized) {
            addNotification(
              '¡Bienvenido!',
              'Sistema sincronizado correctamente. Monitorea tu inventario en tiempo real.',
              'info'
            );
            set({ appInitialized: true });
          }
        } catch (err) {
          console.error('❌ Initialization Error:', err);
          set({
            error: 'Error al cargar datos iniciales. Por favor, reinicie la aplicación.',
            isLoading: false,
          });
        }
      },
    }),
    {
      name: 'stock-master-storage',
      storage,
      partialize: (state: any) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        appInitialized: state.appInitialized,
        theme: state.systemSettings?.theme || 'dark',
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export default useStore;