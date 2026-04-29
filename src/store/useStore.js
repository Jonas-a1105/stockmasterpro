import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

const API_BASE = import.meta.env.PROD || window.__TAURI_INTERNALS__ ? 'http://127.0.0.1:3001' : '';

export const useStore = create(
  persist(
    (set, get) => ({
      // --- UI State ---
      activeTab: 'todos',
      setActiveTab: (tab) => set({ activeTab: tab }),
      activeClientTab: 'todos',
      setActiveClientTab: (tab) => set({ activeClientTab: tab }),
      activeSupplierTab: 'todos',
      setActiveSupplierTab: (tab) => set({ activeSupplierTab: tab }),
      activeModule: 'dashboard',
      setActiveModule: (module) => set({
        activeModule: module,
        selectedProduct: null,
        selectedClient: null,
        selectedSupplier: null
      }),
      viewMode: 'list',
      setViewMode: (mode) => set({ viewMode: mode }),
      salesActiveTab: 'todos',
      setSalesActiveTab: (tab) => set({ salesActiveTab: tab }),
      salesViewMode: 'grid',
      setSalesViewMode: (mode) => set({ salesViewMode: mode }),
      isNotificationModalOpen: false,
      setNotificationModalOpen: (isOpen) => set({ isNotificationModalOpen: isOpen }),
      isMobileCartOpen: false,
      setMobileCartOpen: (isOpen) => set({ isMobileCartOpen: isOpen }),

      purchasesTab: 'todos',
      setPurchasesTab: (tab) => set({ purchasesTab: tab }),
      isSidebarOpen: false,
      setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
      isSidebarCollapsed: false,
      setSidebarCollapsed: (isCollapsed) => set({ isSidebarCollapsed: isCollapsed }),
      authView: 'login',
      setAuthView: (view) => set({ authView: view }),
      
      // Modal persistent UI state
      productFormExpandedSection: 'imagen',
      setProductFormExpandedSection: (section) => set({ productFormExpandedSection: section }),
      
      productFormDraft: null,
      setProductFormDraft: (draft) => set({ productFormDraft: draft }),
      clearProductFormDraft: () => set({ productFormDraft: null }),
      
      confirmModal: {
        isOpen: false,
        title: '',
        message: '',
        onConfirm: null,
        type: 'danger'
      },
      openConfirmModal: (config) => set((state) => ({ 
        confirmModal: { ...state.confirmModal, ...config, isOpen: true } 
      })),
      closeConfirmModal: () => set((state) => ({ 
        confirmModal: { ...state.confirmModal, isOpen: false } 
      })),

      // --- Data State ---
      products: [],
      clients: [],
      suppliers: [],
      sales: [],
      movements: [],
      purchases: [],
      transactions: [],
      notifications: [],
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      dashboardStats: {
        totalSales: 0,
        totalRevenue: 0,
        todaySales: 0,
        todayRevenue: 0,
        topProducts: []
      },
      reportData: null,
      systemSettings: {
        exchangeRateMode: 'manual',
        manualExchangeRate: 45.00,
        automaticExchangeRate: 45.00,
        exchangeRateHistory: Array(40).fill(45.00),
        notificationsEnabled: true,
        inventoryLayout: 'bento',
        lastUpdated: null
      },

      updateState: {
        status: 'idle', // idle, checking, available, downloading, error, up-to-date
        manifest: null,
        progress: 0,
        speed: 0,
        downloaded: 0,
        total: 0,
        error: null
      },

      // --- API Actions ---
      // OPTIMIZED: Only load essential data initially (lazy loading for rest)
      init: async () => {
        set({ isLoading: true, error: null });

        try {
          // Only load ESSENTIAL data for initial render (settings + stats)
          // Other data loads on-demand via React Query hooks
          const essentialTasks = [
            { key: 'systemSettings', url: `${API_BASE}/api/settings`, default: get().systemSettings },
            { key: 'dashboardStats', url: `${API_BASE}/api/stats`, default: get().dashboardStats }
          ];

          const results = await Promise.all(essentialTasks.map(async (task) => {
            try {
              const res = await fetch(task.url);
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const data = await res.json();
              const extractedData = data[task.key] || data;
              return { [task.key]: extractedData };
            } catch (err) {
              console.warn(`⚠️ Error loading ${task.key}:`, err.message);
              return { [task.key]: task.default };
            }
          }));

          const newState = results.reduce((acc, curr) => {
            const key = Object.keys(curr)[0];
            if (key === 'systemSettings') {
              acc[key] = { ...get().systemSettings, ...curr[key] };
            } else {
              acc[key] = curr[key];
            }
            return acc;
          }, {});

          set({
            ...newState,
            isLoading: false
          });

          if (!get().appInitialized) {
            get().addNotification(
              '¡Bienvenido!',
              'Sistema sincronizado correctamente. Monitorea tu inventario en tiempo real.',
              'info'
            );
            set({ appInitialized: true });
          }
        } catch (err) {
          console.error('❌ Error fatal en inicialización:', err);
          set({ error: 'Error al conectar con el servidor', isLoading: false });
        }
      },

      // Lazy load individual data (called by components when needed)
      loadAllData: async () => {
        const tasks = [
          { key: 'products', url: `${API_BASE}/api/products`, default: [] },
          { key: 'clients', url: `${API_BASE}/api/clients`, default: [] },
          { key: 'suppliers', url: `${API_BASE}/api/suppliers`, default: [] },
          { key: 'movements', url: `${API_BASE}/api/movements`, default: [] },
          { key: 'purchases', url: `${API_BASE}/api/purchases`, default: [] },
          { key: 'sales', url: `${API_BASE}/api/sales`, default: [] }
        ];

        const results = await Promise.all(tasks.map(async (task) => {
          try {
            const res = await fetch(task.url);
            const data = await res.json();
            return { [task.key]: data[task.key] || data };
          } catch (err) {
            return { [task.key]: task.default };
          }
        }));

        const newState = results.reduce((acc, curr) => ({ ...acc, ...curr }), {});
        set(newState);
      },

      fetchSettings: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/settings`);
          const settings = await res.json();
          set(state => ({ 
            systemSettings: { 
              ...state.systemSettings, 
              ...settings 
            } 
          }));
        } catch (err) {
          console.error('Fetch settings error:', err);
        }
      },

      updateSettings: async (newSettings) => {
        try {
          const { systemSettings } = get();
          const response = await fetch(`${API_BASE}/api/settings`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings)
          });
          if (response.ok) {
            // Update history if rate changed
            let updatedHistory = [...(systemSettings.exchangeRateHistory || Array(40).fill(newSettings.manualExchangeRate))];
            const newRate = newSettings.exchangeRateMode === 'auto' ? newSettings.automaticExchangeRate : newSettings.manualExchangeRate;
            const lastRate = updatedHistory[updatedHistory.length - 1];
            
            if (newRate !== lastRate) {
              updatedHistory = [...updatedHistory.slice(1), newRate];
            }

            set(state => ({ 
              systemSettings: { 
                ...state.systemSettings, 
                ...newSettings, 
                exchangeRateHistory: updatedHistory 
              } 
            }));
            await get().fetchProducts();
            get().addNotification('Ajustes Guardados', 'La configuración del sistema se ha actualizado.', 'success');
            return true;
          }
        } catch (err) {
          console.error('Update settings error:', err);
          get().addNotification('Error', 'No se pudieron guardar los ajustes.', 'alert');
        }
        return false;
      },

      fetchAutomaticRate: async () => {
        try {
          const { systemSettings } = get();
          const res = await fetch(`${API_BASE}/api/settings/fetch-rate`);
          const data = await res.json();
          
          if (data && data.success && data.rate) {
            const rate = data.rate;
            let updatedHistory = [...(systemSettings.exchangeRateHistory || Array(40).fill(rate))];
            
            if (rate !== updatedHistory[updatedHistory.length - 1]) {
               updatedHistory = [...updatedHistory.slice(1), rate];
            }

            const updatedSettings = { 
              ...systemSettings, 
              automaticExchangeRate: rate,
              exchangeRateHistory: updatedHistory
            };
            
            set({ systemSettings: updatedSettings });
            
            if (systemSettings.exchangeRateMode === 'auto' && rate !== systemSettings.automaticExchangeRate) {
              console.log('🔄 Auto-syncing exchange rate to backend:', rate);
              await get().updateSettings(updatedSettings);
            }
          }
        } catch (err) {
          console.error('Fetch automatic rate error:', err);
        }
      },

      fetchPurchases: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/purchases`);
          const data = await res.json();
          const purchases = data.purchases || data;
          set({ purchases });
        } catch (err) {
          console.error('Fetch purchases error:', err);
        }
      },

      fetchProducts: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/products`);
          const data = await res.json();
          const products = data.products || data;
          set({ products });
        } catch (err) {
          console.error('Fetch products error:', err);
        }
      },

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
            set({ 
              user: data.user,
              isAuthenticated: true,
              isLoading: false
            });
            get().addNotification('Sesión Iniciada', `Bienvenido de nuevo, ${data.user.nombre}.`, 'success');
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
            // Log in immediately after registration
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
      },

      fetchMovements: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/movements`);
          const data = await res.json();
          const movements = data.movements || data;
          set({ movements: Array.isArray(movements) ? movements : [] });
        } catch (err) {
          console.error('Fetch movements error:', err);
        }
      },

      adjustStock: async (movementData) => {
        try {
          const response = await fetch(`${API_BASE}/api/products/adjust`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(movementData)
          });
          if (response.ok) {
            await get().init(); // Refresh data
            get().addNotification('Stock Ajustado', 'El movimiento se ha registrado correctamente.', 'info');
            return { success: true };
          }
          return { success: false, error: 'Error al ajustar stock' };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      fetchSuppliers: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/suppliers`);
          const data = await res.json();
          const suppliers = data.suppliers || data;
          set({ suppliers });
        } catch (err) {
          console.error('Fetch suppliers error:', err);
        }
      },

      fetchStats: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/stats`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const dashboardStats = await res.json();
          set({ dashboardStats });
        } catch (err) {
          console.error('Fetch stats error:', err);
        }
      },

      fetchReports: async () => {
        try {
          const res = await fetch(`${API_BASE}/api/reports`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const reportData = await res.json();
          set({ reportData });
          return reportData;
        } catch (err) {
          console.error('Fetch reports error:', err);
        }
      },

      // --- Notifications ---
      addNotification: (title, message, type = 'info') => {
        const { systemSettings } = get();
        
        // Solo bloqueamos si explícitamente está en false
        if (systemSettings && systemSettings.notificationsEnabled === false) {
          return;
        }

        const newNotif = {
          id: Date.now(),
          title,
          message,
          type,
          read: false,
          time: 'Hace un momento'
        };
        
        set(state => ({ 
          // Keep only the 50 most recent notifications
          notifications: [newNotif, ...state.notifications].slice(0, 50) 
        }));
      },

      markNotificationAsRead: (id) => {
        set(state => ({
          notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
        }));
      },

      markAllNotificationsAsRead: () => {
        set(state => ({
          notifications: state.notifications.map(n => ({ ...n, read: true }))
        }));
      },

      // --- Cart & Sales ---
      cart: [],
      addToCart: (product) => set((state) => {
        const existing = state.cart.find(item => item.id === product.id);
        if (existing) {
          return {
            cart: state.cart.map(item =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          };
        }
        return { cart: [...state.cart, { ...product, quantity: 1 }] };
      }),
      updateCartQuantity: (productId, quantity) => set((state) => ({
        cart: state.cart.map(item =>
          item.id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
        )
      })),
      removeFromCart: (productId) => set((state) => ({
        cart: state.cart.filter(item => item.id !== productId)
      })),
      clearCart: () => set({ cart: [] }),

      processSale: async (saleData) => {
        const { cart } = get();

        // Clean cart prices for the backend (remove $ and convert to number)
        const cleanedCart = cart.map(item => ({
          ...item,
          precio_unitario: typeof item.precio === 'string'
            ? parseFloat(item.precio.replace('$', '').replace(',', ''))
            : item.precio
        }));

        try {
          const response = await fetch(`${API_BASE}/api/sales`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...saleData,
              cart: cleanedCart
            })
          });

          const result = await response.json();

          if (response.ok && result.success) {
            // Refresh products, clients, and movements
            await get().init();
            set({ cart: [] });
            get().addNotification('Venta Exitosa', 'La transacción se ha procesado correctamente.', 'mail');
            return { success: true };
          }
          const errorMsg = result.error || 'No se pudo procesar la venta.';
          get().addNotification('Error de Venta', errorMsg, 'alert');
          return { success: false, error: errorMsg };
        } catch (err) {
          get().addNotification('Error Crítico', 'Falla de conexión con el servidor', 'alert');
          return { success: false, error: 'Error de conexión con el servidor' };
        }
      },

      // --- Selection & Modals ---
      selectedProduct: null,
      setSelectedProduct: (product) => set({ selectedProduct: product }),
      selectedClient: null,
      setSelectedClient: (client) => set({ selectedClient: client }),
      selectedSupplier: null,
      setSelectedSupplier: (supplier) => set({ selectedSupplier: supplier }),
      openMenuId: null,
      setOpenMenuId: (id) => set({ openMenuId: id }),

      modals: {
        ajuste: { isOpen: false, product: null },
        etiqueta: { isOpen: false, product: null },
        kardex: { isOpen: false, product: null },
        form: { isOpen: false, mode: 'create', product: null },
        clientForm: { isOpen: false, mode: 'create', client: null },
        clientProfile: { isOpen: false, client: null },
        clientStatement: { isOpen: false, client: null },
        clientPayment: { isOpen: false, client: null },
        supplierForm: { isOpen: false, mode: 'create', supplier: null },
        supplierProfile: { isOpen: false, supplier: null },
        supplierPayment: { isOpen: false, supplier: null },
        orderForm: { isOpen: false, supplier: null },
      },

      openModal: (type, data = null, mode = 'create') => set((state) => ({
        modals: {
          ...state.modals,
          [type]: {
            isOpen: true,
            [type.startsWith('client') ? 'client' : (type.startsWith('supplier') || type === 'orderForm') ? 'supplier' : 'product']: data,
            mode
          }
        },
        openMenuId: null
      })),

      // --- Product Actions ---
      createProduct: async (productData) => {
        try {
          const response = await fetch(`${API_BASE}/api/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
          });
          const result = await response.json();
          if (response.ok) {
            await get().init();
            set({ activeTab: 'todos' }); // Reset filter to ensure visibility
            get().addNotification('Producto Registrado', `${productData.nombre} ha sido añadido al inventario.`, 'success');
            return { success: true, id: result.id };
          }
          return { success: false, error: result.error || 'Error al registrar producto' };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      updateProduct: async (id, productData) => {
        try {
          const response = await fetch(`${API_BASE}/api/products/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Producto Actualizado', `${productData.nombre} ha sido actualizado con éxito.`, 'info');
            return { success: true };
          }
          const result = await response.json();
          return { success: false, error: result.error || 'Error al actualizar producto' };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      deleteProduct: async (id) => {
        try {
          const response = await fetch(`${API_BASE}/api/products/${id}`, { method: 'DELETE' });
          if (response.ok) {
            await get().init();
            get().addNotification('Producto Eliminado', 'El registro ha sido borrado.', 'info');
            return { success: true };
          }
          const result = await response.json();
          return { success: false, error: result.error || 'Error al eliminar producto' };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      // --- Client Actions ---
      fetchClientTransactions: async (clientId) => {
        if (!clientId) return;
        try {
          const res = await fetch(`${API_BASE}/api/clients/${clientId}/transactions`);
          if (!res.ok) throw new Error('Error fetching transactions');
          const data = await res.json();
          const transactions = data.transactions || data;
          set({ transactions });
        } catch (err) {
          console.error('Error loading client transactions:', err.message);
          set({ transactions: [] });
        }
      },

      fetchProductMovements: async (productId) => {
        if (!productId) return;
        try {
          const res = await fetch(`${API_BASE}/api/movements/product/${productId}`);
          if (!res.ok) throw new Error('Error fetching product movements');
          const data = await res.json();
          // We can either store this in a specific detail state or update the global movements
          // For now, let's keep the global movements logic if we want, or just return them
          return data;
        } catch (err) {
          console.error('Error loading product movements:', err.message);
          return [];
        }
      },
      createClient: async (clientData) => {
        try {
          const response = await fetch(`${API_BASE}/api/clients`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(clientData)
          });
          if (response.ok) {
            await get().init();
            set({ activeClientTab: 'todos' }); // Reset filter
            get().addNotification('Cliente Registrado', `${clientData.nombre} añadido.`, 'success');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      createClientPayment: async (clientId, paymentData) => {
        try {
          const response = await fetch(`${API_BASE}/api/clients/${clientId}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paymentData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Pago Registrado', 'Abono procesado correctamente.', 'success');
            return { success: true };
          }
          const result = await response.json();
          return { success: false, error: result.error };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      updateClient: async (id, clientData) => {
        try {
          const response = await fetch(`${API_BASE}/api/clients/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(clientData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Cliente Actualizado', `${clientData.nombre} actualizado.`, 'info');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      deleteClient: async (id) => {
        try {
          const response = await fetch(`${API_BASE}/api/clients/${id}`, { method: 'DELETE' });
          if (response.ok) {
            await get().init();
            get().addNotification('Cliente Eliminado', 'El registro ha sido borrado.', 'info');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      // --- Supplier Actions ---
      createSupplier: async (supplierData) => {
        try {
          const response = await fetch(`${API_BASE}/api/suppliers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData)
          });
          if (response.ok) {
            await get().init();
            set({ activeSupplierTab: 'todos' }); // Reset filter
            get().addNotification('Proveedor Registrado', `${supplierData.nombre} añadido.`, 'success');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      createSupplierPayment: async (supplierId, paymentData) => {
        try {
          const response = await fetch(`${API_BASE}/api/suppliers/${supplierId}/payments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(paymentData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Pago Registrado', 'Pago a proveedor procesado.', 'success');
            return { success: true };
          }
          const result = await response.json();
          return { success: false, error: result.error };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      updateSupplier: async (id, supplierData) => {
        try {
          const response = await fetch(`${API_BASE}/api/suppliers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplierData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Proveedor Actualizado', `${supplierData.nombre} actualizado.`, 'info');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      deleteSupplier: async (id) => {
        try {
          const response = await fetch(`${API_BASE}/api/suppliers/${id}`, { method: 'DELETE' });
          if (response.ok) {
            await get().init();
            get().addNotification('Proveedor Eliminado', 'El registro ha sido borrado.', 'info');
            return { success: true };
          }
          return { success: false };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      // --- Purchase Actions ---
      createPurchase: async (purchaseData) => {
        try {
          const response = await fetch(`${API_BASE}/api/purchases`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(purchaseData)
          });
          if (response.ok) {
            await get().init();
            get().addNotification('Compra Exitosa', 'Mercancía añadida al inventario.', 'success');
            return { success: true };
          }
          const result = await response.json();
          return { success: false, error: result.error };
        } catch (err) {
          return { success: false, error: err.message };
        }
      },

      closeModal: (type) => set((state) => ({
        modals: {
          ...state.modals,
          [type]: { ...state.modals[type], isOpen: false }
        }
      })),

      // --- Update Actions ---
      checkForUpdates: async () => {
        if (!window.__TAURI_INTERNALS__) return;
        
        set(state => ({ updateState: { ...state.updateState, status: 'checking', error: null } }));
        
        try {
          const update = await check();
          if (update) {
            set(state => ({ 
              updateState: { 
                ...state.updateState, 
                status: 'available', 
                manifest: update 
              } 
            }));
            return update;
          } else {
            set(state => ({ updateState: { ...state.updateState, status: 'up-to-date' } }));
          }
        } catch (error) {
          console.error('Update check failed:', error);
          set(state => ({ 
            updateState: { 
              ...state.updateState, 
              status: 'error', 
              error: error.message || 'Error al buscar actualizaciones' 
            } 
          }));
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
          await updateState.manifest.downloadAndInstall((event) => {
            switch (event.event) {
              case 'Started':
                set(state => ({ 
                  updateState: { 
                    ...state.updateState, 
                    total: event.data.contentLength,
                    status: 'downloading' 
                  } 
                }));
                break;
              case 'Progress':
                const now = Date.now();
                const timeDiff = (now - lastTime) / 1000; // seconds
                const downloadedDiff = event.data.chunkLength;
                const speed = timeDiff > 0 ? (downloadedDiff / timeDiff) : 0; // bytes per second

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
          set(state => ({ 
            updateState: { 
              ...state.updateState, 
              status: 'error', 
              error: error.message || 'Error durante la descarga' 
            } 
          }));
        }
      },

      resetUpdateState: () => {
        set({ 
          updateState: { 
            status: 'idle', 
            manifest: null, 
            progress: 0, 
            speed: 0, 
            downloaded: 0, 
            total: 0, 
            error: null 
          } 
        });
      }
    }),
    {
      name: 'stockmaster-storage', // name of the item in the storage (must be unique)
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated,
        activeModule: state.activeModule,
        systemSettings: state.systemSettings 
      }), // only persist these fields
    }
  )
);
