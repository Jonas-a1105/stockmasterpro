import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Slices
import { createAuthSlice } from './slices/authSlice.js';
import { createUISlice } from './slices/uiSlice.js';
import { createInventorySlice } from './slices/inventorySlice.js';
import { createSalesSlice } from './slices/salesSlice.js';
import { createSystemSlice } from './slices/systemSlice.js';

/**
 * Main Store (Modularized)
 * StockMaster Pro Global State Management
 */
export const useStore = create(
  persist(
    (set, get) => ({
      ...createAuthSlice(set, get),
      ...createUISlice(set, get),
      ...createInventorySlice(set, get),
      ...createSalesSlice(set, get),
      ...createSystemSlice(set, get),

      appInitialized: false,
      
      init: async () => {
        set({ isLoading: true, error: null });
        try {
          const { warmupSystem, fetchSystemSettings, addNotification } = get();

          // 1. Kick off warm-up first (it's essential for DB responsiveness)
          await warmupSystem();

          // 2. Load standard settings
          await fetchSystemSettings();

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
            isLoading: false 
          });
        }
      }
    }),
    {
      name: 'stock-master-storage',
      // Persist only essential session data
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        appInitialized: state.appInitialized,
        theme: state.systemSettings?.theme || 'dark'
      }),
    }
  )
);

export default useStore;
