import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useStore } from './store/useStore.js';
import { useThemeSync } from './hooks/useTheme.js';
import { Sidebar } from './components/layouts/Sidebar/Sidebar.jsx';
import MobileNavbar from './components/layouts/MobileNavbar/MobileNavbar';
import { SidebarToolbar } from './components/layouts/SidebarToolbar/SidebarToolbar.jsx';
import { InventoryDashboard } from './features/inventory/components/InventoryDashboard/InventoryDashboard.jsx';
import { ClientsDashboard } from './features/clients/components/ClientsDashboard/ClientsDashboard.jsx';
import { ProductDetail } from './features/inventory/components/ProductDetail/ProductDetail.jsx';
import { ProductFormModal } from './features/inventory/components/modals/ProductFormModal/ProductFormModal.jsx';
import { ClientFormModal } from './features/clients/components/modals/ClientFormModal/ClientFormModal.jsx';
import { ClientPaymentModal } from './features/clients/components/modals/ClientPaymentModal/ClientPaymentModal.jsx';
import { SupplierPaymentModal } from './features/suppliers/components/modals/SupplierPaymentModal/SupplierPaymentModal.jsx';
import { ClientStatementModal } from './features/clients/components/modals/ClientStatementModal/ClientStatementModal.jsx';
import { ClientDetail } from './features/clients/components/ClientDetail/ClientDetail.jsx';
import { AjusteModal } from './features/payroll/components/modals/AjusteModal.jsx';
import { EtiquetaModal } from './features/inventory/components/modals/EtiquetaModal/EtiquetaModal.jsx';
import { KardexModal } from './features/inventory/components/modals/KardexModal/KardexModal.jsx';
import { SalesDashboard } from './features/sales/components/SalesDashboard/SalesDashboard.jsx';
import { PurchasesDashboard } from './features/purchases/components/PurchasesDashboard/PurchasesDashboard.jsx';

import ReportsDashboard from './features/reports/components/ReportsDashboard/ReportsDashboard.jsx';
import { NotificationSystem } from './features/notification/components/NotificationSystem/NotificationSystem.jsx';
import { SuppliersDashboard } from './features/suppliers/components/SuppliersDashboard/SuppliersDashboard.jsx';
import { SupplierDetail } from './features/suppliers/components/SupplierDetail/SupplierDetail.jsx';
import { SupplierFormModal } from './features/suppliers/components/modals/SupplierFormModal/SupplierFormModal.jsx';
import { OrderFormModal } from './features/sales/components/modals/OrderFormModal/OrderFormModal.jsx';
import { ConfirmModal } from './features/reports/components/modals/ConfirmModal/ConfirmModal.jsx';
import { UpdateModal } from './features/reports/components/modals/UpdateModal/UpdateModal.jsx';
import { MobileCartOverlay } from './components/shared/MobileCartOverlay/index.jsx';
import { SettingsDashboard } from './features/settings/components/SettingsDashboard/SettingsDashboard.jsx';
import { MainDashboard } from './features/dashboard/components/MainDashboard/MainDashboard.jsx';
import { Login } from './features/auth/components/Login/Login.jsx';
import SalaryDashboard from './features/payroll/components/SalaryDashboard/SalaryDashboard.jsx';
import { Register } from './features/auth/components/Register/Register.jsx';
import { SplashScreen } from './components/shared/SplashScreen/SplashScreen.jsx';

import {
  Menu, Bell, User
} from 'lucide-react';
import { Logo } from './components/shared/Logo/Logo.jsx';

// Component to handle route synchronization with the store
function RouteSync() {
  const location = useLocation();
  const setActiveModule = useStore(state => state.setActiveModule);
  const setSelectedProduct = useStore(state => state.setSelectedProduct);
  const setSelectedClient = useStore(state => state.setSelectedClient);
  const setSelectedSupplier = useStore(state => state.setSelectedSupplier);

  useEffect(() => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const module = pathParts[0] || 'dashboard';

    const validModules = ['dashboard', 'inventory', 'clients', 'sales', 'purchases', 'reports', 'suppliers', 'settings', 'salary'];

    if (validModules.includes(module)) {
      setActiveModule(module);

      if (pathParts.length === 1 && !location.state?.keepSelection) {
        setSelectedProduct(null);
        setSelectedClient(null);
        setSelectedSupplier(null);
      }
    }
  }, [location, setActiveModule, setSelectedProduct, setSelectedClient, setSelectedSupplier]);

  return null;
}

function ProtectedRoute({ children }) {
  const isAuthenticated = useStore(state => state.isAuthenticated);
  const authView = useStore(state => state.authView);

  if (!isAuthenticated) {
    return authView === 'login' ? <Login /> : <Register />;
  }

  return children;
}

function Layout({ children }) {
  const setOpenMenuId = useStore(state => state.setOpenMenuId);
  const notifications = useStore(state => state.notifications);
  const setNotificationModalOpen = useStore(state => state.setNotificationModalOpen);
  const isNotificationModalOpen = useStore(state => state.isNotificationModalOpen);
  const isSidebarCollapsed = useStore(state => state.isSidebarCollapsed);

  const location = useLocation();

  const handleGlobalClick = () => {
    setOpenMenuId(null);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div
      className="flex h-[100dvh] w-full bg-[#1e1b1a] text-slate-800 font-sans lg:p-6 lg:gap-6"
      onClick={handleGlobalClick}
      style={{ '--sb-current-width': `${isSidebarCollapsed ? 90 : 280}px` }}
    >
      <Sidebar />
      <div
        className="main-island flex-1 h-full flex flex-col rounded-none lg:rounded-[48px] relative"
        style={{ zIndex: 10 }}
      >
        {/* ═══ GLOBAL HEADER BAR ═══ */}
        <header className="flex items-center justify-between py-4 bg-white/20 backdrop-blur-md sticky top-0 z-40 lg:absolute lg:top-0 lg:left-0 lg:right-0 lg:bg-transparent lg:backdrop-blur-none lg:border-none lg:pointer-events-none lg:z-50">
          <div className="flex items-center gap-2">
            <div className="lg:hidden">
              <Logo variant="inline" size="sm" />
            </div>
            {/* Espacio para títulos dinámicos si se desea en el futuro */}
          </div>

          <div className="flex items-center gap-3 lg:pointer-events-auto">
            <div className="relative">
              <div
                onClick={() => setNotificationModalOpen(true)}
                className={`w-10 h-10 rounded-full bg-[#f97316] flex items-center justify-center relative cursor-pointer hover:scale-105 active:scale-95 transition-all duration-150 ${isNotificationModalOpen ? 'scale-0 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}
                style={{ boxShadow: '0 4px 12px rgba(249, 115, 22, 0.3)' }}
              >
                <Bell size={18} className={`text-white ${unreadCount > 0 ? 'animate-wiggle' : ''}`} />

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#facc15] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-4.5 w-4.5 bg-[#facc15] text-white text-[10px] font-bold items-center justify-center border-2 border-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200/60 cursor-pointer hover:bg-slate-100 transition-colors">
              <User size={18} className="text-slate-600" />
            </div>
          </div>
        </header>

        <main
          className="main-app-content custom-scrollbar"
          style={{ minHeight: 0 }}
        >
          <div 
            key={location.pathname} 
            className="animate-entrance flex-1 flex flex-col min-h-0 mx-auto w-full"
            style={{ maxWidth: 'var(--db-layout-max-width)' }}
          >
            {children}
          </div>
        </main>
      </div>

      {/* ═══ GLOBAL OVERLAYS (Outside main-island to avoid stacking trap) ═══ */}
      <NotificationSystem />

      <ProductFormModal />
      <ClientFormModal />
      <ClientPaymentModal />
      <SupplierPaymentModal />
      <ClientStatementModal />
      <AjusteModal />
      <EtiquetaModal />
      <KardexModal />
      <SupplierFormModal />
      <OrderFormModal />

      <MobileNavbar />
      <SidebarToolbar />
      <MobileCartOverlay />

      <ConfirmModal />
      <UpdateModal />
    </div>
  );

}

function App() {
  const { init, checkForUpdates, selectedProduct, selectedClient, selectedSupplier } = useStore();
  useThemeSync();

  const [showSplash, setShowSplash] = useState(() => {
    return !localStorage.getItem('hasSeenSplash');
  });

  useEffect(() => {
    init();
  }, [init]);

  const handleSplashComplete = () => {
    localStorage.setItem('hasSeenSplash', 'true');
    setShowSplash(false);
    checkForUpdates();
  };

  if (showSplash) return <SplashScreen onComplete={handleSplashComplete} />;

  const renderCurrentView = (Component) => {
    if (selectedProduct) return <ProductDetail />;
    if (selectedClient) return <ClientDetail />;
    if (selectedSupplier) return <SupplierDetail />;
    return <Component />;
  };

  return (
    <BrowserRouter>
      <RouteSync />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(MainDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(MainDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/inventory" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(InventoryDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/inventory/:id" element={
          <ProtectedRoute>
            <Layout><ProductDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(ClientsDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients/:id" element={
          <ProtectedRoute>
            <Layout><ClientDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/sales" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(SalesDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/purchases" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(PurchasesDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/reports" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(ReportsDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/suppliers" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(SuppliersDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/suppliers/:id" element={
          <ProtectedRoute>
            <Layout><SupplierDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/settings" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(SettingsDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/salary" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(SalaryDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
