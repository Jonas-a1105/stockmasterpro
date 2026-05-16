import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { createAuthSlice } from './slices/authSlice';
import { createUISlice } from './slices/uiSlice';
import { createInventorySlice } from './slices/inventorySlice';
import { createSalesSlice } from './slices/salesSlice';
import { createSystemSlice } from './slices/systemSlice';
import { createCashSlice } from './slices/cashSlice';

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
        // Wait for hydration to complete before proceeding (with a timeout)
        if (!get()._hasHydrated) {
          await new Promise((resolve) => {
            let attempts = 0;
            const checkHydration = () => {
              if (get()._hasHydrated || attempts > 20) {
                if (!get()._hasHydrated) {
                  console.warn('Hydration timeout, forcing _hasHydrated to true');
                  get().setHasHydrated(true);
                }
                resolve(true);
              } else {
                attempts++;
                setTimeout(checkHydration, 50);
              }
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
            appInitialized: true,
          });
        }
      },
    }),
    {
      name: 'stock-master-storage',
      partialize: (state: any) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        appInitialized: state.appInitialized,
        theme: state.systemSettings?.theme || 'dark',
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Zustand hydration error:', error);
        }
        setTimeout(() => {
          useStore.getState().setHasHydrated(true);
        }, 0);
      },
    }
  )
);

export default useStore;