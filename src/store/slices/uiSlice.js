export const createUISlice = (set, get) => ({
  activeModule: 'dashboard',
  setActiveModule: (module) => set({ activeModule: module }),
  activeTab: 'todos',
  setActiveTab: (tab) => set({ activeTab: tab }),
  activeClientTab: 'todos',
  setActiveClientTab: (tab) => set({ activeClientTab: tab }),
  activeSupplierTab: 'todos',
  setActiveSupplierTab: (tab) => set({ activeSupplierTab: tab }),
  viewMode: 'list_detailed',
  setViewMode: (mode) => set({ viewMode: mode }),
  salesActiveTab: 'todos',
  setSalesActiveTab: (tab) => set({ salesActiveTab: tab }),
  salesViewMode: 'grid',
  setSalesViewMode: (mode) => set({ salesViewMode: mode }),
  
  isMobileCartOpen: false,
  setMobileCartOpen: (isOpen) => set({ isMobileCartOpen: isOpen }),

  // Selection State (for drill-down views)
  selectedProduct: null,
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  
  selectedClient: null,
  setSelectedClient: (client) => set({ selectedClient: client }),
  
  selectedSupplier: null,
  setSelectedSupplier: (supplier) => set({ selectedSupplier: supplier }),

  purchasesTab: 'todos',
  setPurchasesTab: (tab) => set({ purchasesTab: tab }),
  isSidebarOpen: false,
  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
  isSidebarCollapsed: false,
  setSidebarCollapsed: (isCollapsed) => set({ isSidebarCollapsed: isCollapsed }),

  isNotificationModalOpen: false,
  setNotificationModalOpen: (isOpen) => set({ isNotificationModalOpen: isOpen }),
  
  confirmModal: { isOpen: false, title: '', message: '', onConfirm: null, type: 'danger' },
  openConfirmModal: (config) => set((state) => ({ confirmModal: { ...state.confirmModal, ...config, isOpen: true } })),
  closeConfirmModal: () => set((state) => ({ confirmModal: { ...state.confirmModal, isOpen: false } })),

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
  closeModal: (type) => set((state) => ({
    modals: { ...state.modals, [type]: { ...state.modals[type], isOpen: false } }
  })),

  productFormExpandedSection: 'general',
  setProductFormExpandedSection: (section) => set({ productFormExpandedSection: section })
});
