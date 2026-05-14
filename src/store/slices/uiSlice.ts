import { Product, Client, Supplier, Expense, CashSession } from '../types';

interface ModalConfig {
  isOpen: boolean;
  mode?: 'create' | 'edit' | 'view';
  product?: Product | null;
  client?: Client | null;
  supplier?: Supplier | null;
  expense?: Expense | null;
  session?: CashSession | null;
}

interface ModalsState {
  ajuste: ModalConfig;
  etiqueta: ModalConfig;
  kardex: ModalConfig;
  timeMachine: ModalConfig;
  form: ModalConfig;
  clientForm: ModalConfig;
  clientProfile: ModalConfig;
  clientStatement: ModalConfig;
  clientPayment: ModalConfig;
  supplierForm: ModalConfig;
  supplierProfile: ModalConfig;
  supplierStatement: ModalConfig;
  supplierPayment: ModalConfig;
  orderForm: ModalConfig;
  expenseForm: ModalConfig;
  cashMovementForm: ModalConfig;
  zReport: ModalConfig;
  importProducts: ModalConfig;
  invoiceScanner: ModalConfig;
}

interface UISliceState {
  activeModule: string;
  setActiveModule: (module: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  activeClientTab: string;
  setActiveClientTab: (tab: string) => void;
  activeSupplierTab: string;
  setActiveSupplierTab: (tab: string) => void;
  viewMode: string;
  setViewMode: (mode: string) => void;
  salesActiveTab: string;
  setSalesActiveTab: (tab: string) => void;
  salesViewMode: string;
  setSalesViewMode: (mode: string) => void;
  isMobileCartOpen: boolean;
  setMobileCartOpen: (isOpen: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  selectedClient: Client | null;
  setSelectedClient: (client: Client | null) => void;
  selectedSupplier: Supplier | null;
  setSelectedSupplier: (supplier: Supplier | null) => void;
  purchasesTab: string;
  setPurchasesTab: (tab: string) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (isOpen: boolean) => void;
  isSidebarCollapsed: boolean;
  setSidebarCollapsed: (isCollapsed: boolean) => void;
  isFocusMode: boolean;
  setFocusMode: (isFocus: boolean) => void;
  isShadowMode: boolean;
  setShadowMode: (isShadow: boolean) => void;
  isNotificationModalOpen: boolean;
  setNotificationModalOpen: (isOpen: boolean) => void;
  confirmModal: {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: (() => void) | null;
    type: 'danger' | 'warning' | 'info';
  };
  openConfirmModal: (config: Partial<{
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>) => void;
  closeConfirmModal: () => void;
  openMenuId: string | null;
  setOpenMenuId: (id: string | null) => void;
  modals: ModalsState;
  openModal: (type: keyof ModalsState, data?: any, mode?: 'create' | 'edit' | 'view') => void;
  closeModal: (type: keyof ModalsState) => void;
  productFormExpandedSection: string | null;
  setProductFormExpandedSection: (section: string | null) => void;
}

const defaultModals: ModalsState = {
  ajuste: { isOpen: false, product: null },
  etiqueta: { isOpen: false, product: null },
  kardex: { isOpen: false, product: null },
  timeMachine: { isOpen: false, product: null },
  form: { isOpen: false, mode: 'create', product: null },
  clientForm: { isOpen: false, mode: 'create', client: null },
  clientProfile: { isOpen: false, client: null },
  clientStatement: { isOpen: false, client: null },
  clientPayment: { isOpen: false, client: null },
  supplierForm: { isOpen: false, mode: 'create', supplier: null },
  supplierProfile: { isOpen: false, supplier: null },
  supplierStatement: { isOpen: false, supplier: null },
  supplierPayment: { isOpen: false, supplier: null },
  orderForm: { isOpen: false, supplier: null },
  expenseForm: { isOpen: false, expense: null },
  cashMovementForm: { isOpen: false },
  zReport: { isOpen: false, session: null },
  importProducts: { isOpen: false },
  invoiceScanner: { isOpen: false },
};

export const createUISlice = (set: any, get: any): UISliceState => ({
  activeModule: 'dashboard',
  setActiveModule: (module: string) => set({ activeModule: module }),
  activeTab: 'todos',
  setActiveTab: (tab: string) => set({ activeTab: tab }),
  activeClientTab: 'todos',
  setActiveClientTab: (tab: string) => set({ activeClientTab: tab }),
  activeSupplierTab: 'todos',
  setActiveSupplierTab: (tab: string) => set({ activeSupplierTab: tab }),
  viewMode: 'list_detailed',
  setViewMode: (mode: string) => set({ viewMode: mode }),
  salesActiveTab: 'todos',
  setSalesActiveTab: (tab: string) => set({ salesActiveTab: tab }),
  salesViewMode: 'grid',
  setSalesViewMode: (mode: string) => set({ salesViewMode: mode }),

  isMobileCartOpen: false,
  setMobileCartOpen: (isOpen: boolean) => set({ isMobileCartOpen: isOpen }),

  selectedProduct: null,
  setSelectedProduct: (product: Product | null) => set({ selectedProduct: product }),

  selectedClient: null,
  setSelectedClient: (client: Client | null) => set({ selectedClient: client }),

  selectedSupplier: null,
  setSelectedSupplier: (supplier: Supplier | null) => set({ selectedSupplier: supplier }),

  purchasesTab: 'todos',
  setPurchasesTab: (tab: string) => set({ purchasesTab: tab }),
  isSidebarOpen: false,
  setSidebarOpen: (isOpen: boolean) => set({ isSidebarOpen: isOpen }),
  isSidebarCollapsed: false,
  setSidebarCollapsed: (isCollapsed: boolean) => set({ isSidebarCollapsed: isCollapsed }),
  isFocusMode: false,
  setFocusMode: (isFocus: boolean) => set({ isFocusMode: isFocus }),
  isShadowMode: false,
  setShadowMode: (isShadow: boolean) => set({ isShadowMode: isShadow }),

  isNotificationModalOpen: false,
  setNotificationModalOpen: (isOpen: boolean) => set({ isNotificationModalOpen: isOpen }),

  confirmModal: { isOpen: false, title: '', message: '', onConfirm: null, type: 'danger' },
  openConfirmModal: (config) =>
    set((state: any) => ({
      confirmModal: { ...state.confirmModal, ...config, isOpen: true },
    })),
  closeConfirmModal: () =>
    set((state: any) => ({
      confirmModal: { ...state.confirmModal, isOpen: false },
    })),

  openMenuId: null,
  setOpenMenuId: (id: string | null) => set({ openMenuId: id }),

  modals: defaultModals,

  openModal: (type, data = null, mode = 'create') =>
    set((state: any) => ({
      modals: {
        ...state.modals,
        [type]: {
          isOpen: true,
          [type === 'zReport'
            ? 'session'
            : type.startsWith('client')
            ? 'client'
            : type.startsWith('supplier') || type === 'orderForm'
            ? 'supplier'
            : 'product']: data,
          mode,
        },
      },
      openMenuId: null,
    })),
  closeModal: (type) =>
    set((state: any) => ({
      modals: { ...state.modals, [type]: { ...state.modals[type], isOpen: false } },
    })),

  productFormExpandedSection: 'general',
  setProductFormExpandedSection: (section: string | null) =>
    set({ productFormExpandedSection: section }),
});
