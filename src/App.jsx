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
import { AjusteModal } from './features/inventory/components/modals/AjusteModal/AjusteModal.jsx';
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
import { formatPriceVES } from './utils/formatters';
import styles from './App.module.css';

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
  const systemSettings = useStore(state => state.systemSettings);
  const bcvRate = systemSettings?.tasaBcv || 1;

  const location = useLocation();

  const handleGlobalClick = () => {
    setOpenMenuId(null);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div
      className={`${styles.appContainer} bg-studio-master`}
      onClick={handleGlobalClick}
      style={{ '--sb-current-width': `${isSidebarCollapsed ? 90 : 280}px` }}
    >
      <Sidebar />
      <div
        className={`main-island ${styles.mainIsland}`}
      >
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.headerLogo}>
              <Logo variant="inline" size="sm" />
            </div>
          </div>

          <div className={styles.headerRight}>
            <div className={styles.bcvBadge} title="Tasa BCV del día">
              <span className={styles.bcvLabel}>BCV</span>
              <span className={styles.bcvValue}>{formatPriceVES(bcvRate)}</span>
            </div>

            <div
              onClick={() => setNotificationModalOpen(true)}
                className={`${styles.notificationBtn} ${isNotificationModalOpen ? styles.notificationBtnHidden : styles.notificationBtnVisible}`}
              >
                <Bell size={18} className={`${styles.notificationIcon} ${unreadCount > 0 ? styles.animateWiggle : ''}`} />

                {unreadCount > 0 && (
                  <span className={styles.notificationBadge}>
                    <span className={styles.notificationBadgeDot}></span>
                    <span className={styles.notificationBadgeCount}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </span>
                )}
              </div>

            <div className={styles.userBtn}>
              <User size={18} className={styles.userIcon} />
            </div>
          </div>
        </header>

        <main
          className={`custom-scrollbar ${styles.mainContent}`}
        >
          <div 
            key={location.pathname} 
            className={`${styles.contentWrapper} ${styles.contentAnimated}`}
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
  const init = useStore(state => state.init);
  const checkForUpdates = useStore(state => state.checkForUpdates);
  const selectedProduct = useStore(state => state.selectedProduct);
  const selectedClient = useStore(state => state.selectedClient);
  const selectedSupplier = useStore(state => state.selectedSupplier);
  useThemeSync();

  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    init();
  }, [init]);

  const handleSplashComplete = () => {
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
