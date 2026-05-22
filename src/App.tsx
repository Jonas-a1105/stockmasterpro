import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import { useThemeSync } from './hooks/useTheme';
import { Sidebar } from './components/layouts/Sidebar/Sidebar';
import MobileNavbar from './components/layouts/MobileNavbar/MobileNavbar';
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
import { TimeMachineModal } from './features/inventory/components/modals/TimeMachineModal/TimeMachineModal';
import { SalesDashboard } from './features/sales/components/SalesDashboard/SalesDashboard';
import { KioskMode } from './features/sales/components/KioskMode/KioskMode';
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
import { TransfersDashboard } from './features/branches/components/TransfersDashboard/TransfersDashboard';
import DeliveriesDashboard from './features/deliveries/components/DeliveriesDashboard/DeliveriesDashboard';
import PromotionsDashboard from './features/promotions/components/PromotionsDashboard/PromotionsDashboard';
import RecipesDashboard from './features/recipes/components/RecipesDashboard/RecipesDashboard';
import TreasuryDashboard from './features/treasury/components/TreasuryDashboard/TreasuryDashboard';
import { ConnectivityBanner } from './components/shared/ConnectivityBanner/ConnectivityBanner';
import { CommandPalette } from './components/shared/CommandPalette/CommandPalette';
import { KeyboardShortcutsPanel } from './components/shared/KeyboardShortcutsPanel/KeyboardShortcutsPanel';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useBranchesQuery } from './features/branches/services/useBranches';
import { useProductsQuery } from './features/inventory/services/useProducts';

import { Bell, User, Search, Store, Sun, Moon, ChevronDown, Menu, Volume2 } from 'lucide-react';
import { Logo } from './components/shared/Logo/Logo';
import { formatPriceVES, parsePrice } from './utils/formatters';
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
  const isFocusMode = useStore(state => state.isFocusMode);
  const selectedBranchId = useStore(state => state.selectedBranchId);
  const setSelectedBranchId = useStore(state => state.setSelectedBranchId);
  const setSidebarOpen = useStore(state => state.setSidebarOpen);
  const { systemSettings, activeSession } = useStore() as any;
  const user = useStore(state => state.user);
  const bcvRate = systemSettings.exchangeRateMode === 'auto'
    ? systemSettings.automaticExchangeRate
    : systemSettings.manualExchangeRate;

  const { data: branchesData } = useBranchesQuery();
  const branches = branchesData?.data || [];

  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const products = productsData?.data || [];
  const totalValue = products.reduce((acc: number, p: any) => acc + (parsePrice(p.precio) * (p.stock || 0)), 0);
  const lowStockCount = products.filter((p: any) => p.stock <= (p.stockMin || 5)).length;

  const location = useLocation();
  const navigate = useNavigate();
  const isHistoryOpen = useStore(state => state.salesActiveTab === 'history');
  const setSalesActiveTab = useStore(state => state.setSalesActiveTab);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useKeyboardShortcuts({
    onOpenCommandPalette: () => setCmdOpen(true),
    onOpenShortcutsPanel: () => setShortcutsOpen(true),
    onCloseModal: () => { setCmdOpen(false); setShortcutsOpen(false); },
    onNewSale: () => navigate('/sales'),
    onRefresh: () => window.location.reload(),
  });

  const handleGlobalClick = () => {
    setOpenMenuId(null);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  // Track dynamic mouse movement Spotlight
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const orb = document.getElementById('glow-orb');
      if (orb) {
        orb.style.transform = `translate(${e.clientX - 200}px, ${e.clientY - 200}px)`;
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Web Audio API Sound Feedback
  useEffect(() => {
    let audioCtx: AudioContext | null = null;
    const playFeedback = (type: 'click' | 'success' | 'warning' = 'click') => {
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'click') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(700, audioCtx.currentTime + 0.04);
          gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.04);
        } else if (type === 'success') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
          osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08); // E5
          osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.16); // G5
          gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.3);
        } else if (type === 'warning') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, audioCtx.currentTime);
          osc.frequency.linearRampToValueAtTime(120, audioCtx.currentTime + 0.15);
          gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.15);
        }
      } catch (e) {
        // Browser blocks audio without initial interaction
      }
    };

    (window as any).playFeedback = playFeedback;
  }, []);

  // Celebration DOM Particles
  useEffect(() => {
    const lanzarParticulas = (elementoGatillo: HTMLElement) => {
      try {
        const rect = elementoGatillo.getBoundingClientRect();
        const centroX = rect.left + rect.width / 2;
        const centroY = rect.top + rect.height / 2;
        
        const numParticulas = 35;
        const colores = ['#FFD700', '#FFA500', '#F59E0B', '#D97706', '#FFF7ED'];

        for (let i = 0; i < numParticulas; i++) {
          const particula = document.createElement('div');
          particula.className = 'particle';
          
          const angulo = Math.random() * Math.PI * 2;
          const distancia = 50 + Math.random() * 120;
          const tx = Math.cos(angulo) * distancia;
          const ty = Math.sin(angulo) * distancia;
          
          particula.style.setProperty('--tx', `${tx}px`);
          particula.style.setProperty('--ty', `${ty}px`);
          
          particula.style.backgroundColor = colores[Math.floor(Math.random() * colores.length)];
          const tam = 5 + Math.random() * 8;
          particula.style.width = `${tam}px`;
          particula.style.height = `${tam}px`;
          particula.style.left = `${centroX}px`;
          particula.style.top = `${centroY}px`;
          
          document.body.appendChild(particula);
          
          setTimeout(() => { particula.remove(); }, 1200);
        }
      } catch (e) {
        console.warn(e);
      }
    };

    (window as any).lanzarParticulas = lanzarParticulas;
    
    (window as any).mostrarMensaje = (msg: string) => {
      const notifyState = useStore.getState().addNotification as any;
      if (notifyState) notifyState('StockMaster Pro', msg, 'info');
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = systemSettings.theme === 'dark' ? 'light' : 'dark';
    (window as any).playFeedback?.('click');
    const updateSettingsFn = useStore.getState().updateSettings as any;
    if (updateSettingsFn) updateSettingsFn({ theme: nextTheme });
  };

  return (
    <div
      className={styles.appContainer}
      onClick={handleGlobalClick}
      style={{ '--sb-current-width': '280px' } as React.CSSProperties}
    >
      {/* Spotlight cursor orb */}
      <div 
        id="glow-orb" 
        className={styles.glowOrb}
      />

      {(!isFocusMode) && <Sidebar />}
      
      <div
        className={`main-island ${styles.mainIsland} relative z-10`}
        style={isFocusMode ? { borderRadius: 0, padding: 0 } : {}}
      >
        {!isFocusMode && (
          <header className={styles.header}>
            {/* Left: mobile menu + greeting */}
            <div className={styles.headerLeft}>
              <button 
                className={styles.mobileMenuBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  (window as any).playFeedback?.('click');
                  setSidebarOpen(true);
                }}
              >
                <Menu size={20} />
              </button>
              <div>
                <h2 className={styles.headerGreeting}>
                  ¡Hola!, {activeSession?.username || user?.nombre || 'Jonas'}
                </h2>
                <p className={styles.headerSubtitle}>Control inteligente de almacén en tiempo real</p>
              </div>
            </div>

            {/* Right: Branch select, Search input, BCV, theme, notifications, profile */}
            <div className={styles.headerRight}>
              
              {/* Branch selector */}
              <div className={styles.branchSelector}>
                <Store size={14} className={styles.branchIcon} />
                <select 
                  value={selectedBranchId || ''} 
                  onChange={(e) => {
                    (window as any).playFeedback?.('click');
                    setSelectedBranchId(e.target.value ? Number(e.target.value) : null);
                  }}
                  className={styles.branchSelect}
                >
                  <option value="">Todas las sucursales</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <ChevronDown size={12} className={styles.branchChevron} />
              </div>

              {/* Buscador Premium - Abre CommandPalette */}
              <div 
                className={styles.searchWrapper}
                onClick={() => setCmdOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') setCmdOpen(true); }}
              >
                <input 
                  type="text" 
                  readOnly
                  placeholder="Buscar comando... Ctrl+K" 
                  className={styles.searchInput}
                />
                <Search size={14} className={styles.searchIcon} />
                <span className={styles.searchBadge}>Ctrl+K</span>
              </div>

              {/* Tasa del Día BCV (Interactiva y Volumétrica) */}
              <div className={styles.bcvCard}>
                <span className={styles.bcvLabel}>BCV</span>
                <span className={styles.bcvValue}>{formatPriceVES(bcvRate)}</span>
                <span className={styles.bcvDot} title="Sincronizado con Banco Central"></span>
              </div>

              {/* Alternador de Modo Oscuro */}
              <button 
                onClick={toggleTheme} 
                className={styles.premiumControlBtn}
                title="Alternar modo oscuro/claro"
              >
                {systemSettings?.theme === 'dark' ? (
                  <Sun size={16} className={styles.sunIcon} />
                ) : (
                  <Moon size={16} className={styles.moonIcon} />
                )}
              </button>
              
              {/* Alertas / Notificaciones Campana */}
              <button 
                onClick={() => {
                  (window as any).playFeedback?.('click');
                  setNotificationModalOpen(true);
                }} 
                className={styles.premiumAlertsBtn}
                title="Notificaciones"
              >
                <Bell size={16} className={unreadCount > 0 ? styles.animateWiggle : ''} />
                {unreadCount > 0 && (
                  <span className={styles.notificationPing}></span>
                )}
              </button>

              {/* Botón rápido perfil naranja */}
              <button 
                onClick={() => {
                  (window as any).playFeedback?.('click');
                  navigate('/settings');
                }} 
                className={styles.premiumProfileBtn}
                title="Configuración de Cuenta"
              >
                <User size={16} />
              </button>

            </div>
          </header>
        )}

        <main
          className={`custom-scrollbar ${styles.mainContent} relative z-10`}
          style={isFocusMode ? { padding: 0 } : {}}
        >
          <div
            key={location.pathname}
            className={`${styles.contentWrapper} ${styles.contentAnimated}`}
          >
            {children}
            <div className={styles.bottomSpacer} />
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
      <TimeMachineModal />
      <SupplierFormModal />
      <OrderFormModal />
      <ExpenseFormModal />

      {!isFocusMode && <MobileNavbar />}

      <ConfirmModal />
      <CashMovementModal />
      <ZReportModal />
      <SalesHistoryPanel 
        isOpen={isHistoryOpen} 
        onClose={() => setSalesActiveTab('todos')}
      />

      <UpdateModal />

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
      <KeyboardShortcutsPanel isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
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

        <Route path="/transfers" element={
          <ProtectedRoute>
            <Layout><TransfersDashboard /></Layout>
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

        <Route path="/kiosk" element={
          <ProtectedRoute>
            <KioskMode />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;