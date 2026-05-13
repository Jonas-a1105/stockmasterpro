import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useStore } from './store/useStore';
import { useThemeSync } from './hooks/useTheme';
import { Sidebar } from './components/layouts/Sidebar/Sidebar';
import MobileNavbar from './components/layouts/MobileNavbar/MobileNavbar';
import { SidebarToolbar } from './components/layouts/SidebarToolbar/SidebarToolbar';
import { InventoryDashboard } from './features/inventory/components/InventoryDashboard/InventoryDashboard';
import { ClientsDashboard } from './features/clients/components/ClientsDashboard/ClientsDashboard';
import { ProductDetail } from './features/inventory/components/ProductDetail/ProductDetail';
import { ProductFormModal } from './features/inventory/components/modals/ProductFormModal/ProductFormModal';
import { ClientFormModal } from './features/clients/components/modals/ClientFormModal/ClientFormModal';
import { ClientPaymentModal } from './features/clients/components/modals/ClientPaymentModal/ClientPaymentModal';
import { SupplierPaymentModal } from './features/suppliers/components/modals/SupplierPaymentModal/SupplierPaymentModal';
import { ClientStatementModal } from './features/clients/components/modals/ClientStatementModal/ClientStatementModal';
import { SupplierStatementModal } from './features/suppliers/components/modals/SupplierStatementModal/SupplierStatementModal';
import { ClientDetail } from './features/clients/components/ClientDetail/ClientDetail';
import { AjusteModal } from './features/inventory/components/modals/AjusteModal/AjusteModal';
import { EtiquetaModal } from './features/inventory/components/modals/EtiquetaModal/EtiquetaModal';
import { KardexModal } from './features/inventory/components/modals/KardexModal/KardexModal';
import { SalesDashboard } from './features/sales/components/SalesDashboard/SalesDashboard';
import { CashControl } from './features/sales/components/CashControl/CashControl';
import { SalesHistoryPanel } from './features/sales/components/SalesHistoryPanel/SalesHistoryPanel';
import { CashMovementModal } from './features/sales/components/modals/CashMovementModal/CashMovementModal';
import { ZReportModal } from './features/sales/components/modals/ZReportModal/ZReportModal';
import { PurchasesDashboard } from './features/purchases/components/PurchasesDashboard/PurchasesDashboard';
import { ExpensesDashboard } from './features/expenses/components/ExpensesDashboard/ExpensesDashboard';
import { ExpenseFormModal } from './features/expenses/components/ExpenseFormModal/ExpenseFormModal';

import ReportsDashboard from './features/reports/components/ReportsDashboard/ReportsDashboard';
import AuditDashboard from './features/reports/components/AuditDashboard/AuditDashboard';
import { NotificationSystem } from './features/notification/components/NotificationSystem/NotificationSystem';
import { SuppliersDashboard } from './features/suppliers/components/SuppliersDashboard/SuppliersDashboard';
import { SupplierDetail } from './features/suppliers/components/SupplierDetail/SupplierDetail';
import { SupplierFormModal } from './features/suppliers/components/modals/SupplierFormModal/SupplierFormModal';
import { OrderFormModal } from './features/sales/components/modals/OrderFormModal/OrderFormModal';
import { ConfirmModal } from './features/reports/components/modals/ConfirmModal/ConfirmModal';
import { UpdateModal } from './features/reports/components/modals/UpdateModal/UpdateModal';
import { SettingsDashboard } from './features/settings/components/SettingsDashboard/SettingsDashboard';
import { MainDashboard } from './features/dashboard/components/MainDashboard/MainDashboard';
import { Login } from './features/auth/components/Login/Login';
import SalaryDashboard from './features/payroll/components/SalaryDashboard/SalaryDashboard';
import DebtsDashboard from './features/debts/components/DebtsDashboard/DebtsDashboard';
import { Register } from './features/auth/components/Register/Register';
import { SplashScreen } from './components/shared/SplashScreen/SplashScreen';
import ReturnsDashboard from './features/returns/components/ReturnsDashboard/ReturnsDashboard';
import DeliveriesDashboard from './features/deliveries/components/DeliveriesDashboard/DeliveriesDashboard';
import PromotionsDashboard from './features/promotions/components/PromotionsDashboard/PromotionsDashboard';
import RecipesDashboard from './features/recipes/components/RecipesDashboard/RecipesDashboard';
import TreasuryDashboard from './features/treasury/components/TreasuryDashboard/TreasuryDashboard';
import { ConnectivityBanner } from './components/shared/ConnectivityBanner/ConnectivityBanner';

import { Bell, User } from 'lucide-react';
import { Logo } from './components/shared/Logo/Logo';
import { formatPriceVES } from './utils/formatters';
import styles from './App.module.css';

function RouteSync() {
  const location = useLocation();
  const setActiveModule = useStore(state => state.setActiveModule);
  const setSelectedProduct = useStore(state => state.setSelectedProduct);
  const setSelectedClient = useStore(state => state.setSelectedClient);
  const setSelectedSupplier = useStore(state => state.setSelectedSupplier);

  useEffect(() => {
    const pathParts = location.pathname.split('/').filter(Boolean);
    const module = pathParts[0] || 'dashboard';

    const validModules = ['dashboard', 'inventory', 'clients', 'sales', 'debts', 'cash', 'purchases', 'expenses', 'reports', 'audit', 'suppliers', 'settings', 'salary', 'returns', 'deliveries', 'promotions', 'recipes', 'treasury'];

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

interface ProtectedRouteProps {
  children: React.ReactNode;
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useStore(state => state.isAuthenticated);
  const authView = useStore(state => state.authView);

  if (!isAuthenticated) {
    return authView === 'login' ? <Login /> : <Register />;
  }

  return <>{children}</>;
}

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const setOpenMenuId = useStore(state => state.setOpenMenuId);
  const notifications = useStore(state => state.notifications);
  const setNotificationModalOpen = useStore(state => state.setNotificationModalOpen);
  const isNotificationModalOpen = useStore(state => state.isNotificationModalOpen);
  const isSidebarCollapsed = useStore(state => state.isSidebarCollapsed);
  const { systemSettings, activeSession } = useStore();
  const bcvRate = systemSettings.exchangeRateMode === 'auto'
    ? systemSettings.automaticExchangeRate
    : systemSettings.manualExchangeRate;

  const location = useLocation();
  const isHistoryOpen = useStore(state => state.salesActiveTab === 'history');
  const setSalesActiveTab = useStore(state => state.setSalesActiveTab);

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

      <NotificationSystem />

      <ProductFormModal />
      <ClientFormModal />
      <ClientPaymentModal />
      <SupplierPaymentModal />
      <ClientStatementModal />
      <SupplierStatementModal />
      <AjusteModal />
      <EtiquetaModal />
      <KardexModal />
      <SupplierFormModal />
      <OrderFormModal />
      <ExpenseFormModal />

      <MobileNavbar />
      <SidebarToolbar />

      <ConfirmModal />
      <CashMovementModal />
      <ZReportModal />
      <SalesHistoryPanel 
        isOpen={isHistoryOpen} 
        onClose={() => setSalesActiveTab('todos')}
      />

      <UpdateModal />
    </div>
  );
}

function App() {
  const init = useStore(state => state.init);
  const checkForUpdates = useStore(state => state.checkForUpdates);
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

  return (
    <BrowserRouter>
      <ConnectivityBanner />
      <RouteSync />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout><MainDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Layout><MainDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/inventory" element={
          <ProtectedRoute>
            <Layout><InventoryDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/inventory/:id" element={
          <ProtectedRoute>
            <Layout><ProductDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients" element={
          <ProtectedRoute>
            <Layout><ClientsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients/:id" element={
          <ProtectedRoute>
            <Layout><ClientDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/sales" element={
          <ProtectedRoute>
            <Layout><SalesDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/cash" element={
          <ProtectedRoute>
            <Layout><CashControl /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/purchases" element={
          <ProtectedRoute>
            <Layout><PurchasesDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/expenses" element={
          <ProtectedRoute>
            <Layout><ExpensesDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/reports" element={
          <ProtectedRoute>
            <Layout><ReportsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/audit" element={
          <ProtectedRoute>
            <Layout><AuditDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/suppliers" element={
          <ProtectedRoute>
            <Layout><SuppliersDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/suppliers/:id" element={
          <ProtectedRoute>
            <Layout><SupplierDetail /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/settings" element={
          <ProtectedRoute>
            <Layout><SettingsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/salary" element={
          <ProtectedRoute>
            <Layout><SalaryDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/debts" element={
          <ProtectedRoute>
            <Layout><DebtsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/returns" element={
          <ProtectedRoute>
            <Layout><ReturnsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/deliveries" element={
          <ProtectedRoute>
            <Layout><DeliveriesDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/promotions" element={
          <ProtectedRoute>
            <Layout><PromotionsDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/recipes" element={
          <ProtectedRoute>
            <Layout><RecipesDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="/treasury" element={
          <ProtectedRoute>
            <Layout><TreasuryDashboard /></Layout>
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;