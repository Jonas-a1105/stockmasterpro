import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useStore } from './store/useStore.js';
import { Sidebar } from './components/Sidebar.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { ClientsDashboard } from './components/clients/ClientsDashboard.jsx';
import { ProductDetail } from './components/ProductDetail.jsx';
import { ProductFormModal } from './components/modals/ProductFormModal.jsx';
import { ClientFormModal } from './components/modals/ClientFormModal.jsx';
import { ClientPaymentModal } from './components/modals/ClientPaymentModal.jsx';
import { SupplierPaymentModal } from './components/modals/SupplierPaymentModal.jsx';
import { ClientStatementModal } from './components/modals/ClientStatementModal.jsx';
import { ClientDetail } from './components/clients/ClientDetail.jsx';
import { AjusteModal } from './components/modals/AjusteModal.jsx';
import { EtiquetaModal } from './components/modals/EtiquetaModal.jsx';
import { KardexModal } from './components/modals/KardexModal.jsx';
import { SalesDashboard } from './components/SalesDashboard.jsx';
import { PurchasesDashboard } from './components/PurchasesDashboard.jsx';
import { MovementsDashboard } from './components/movements/MovementsDashboard.jsx';
import ReportsDashboard from './components/ReportsDashboard.jsx';
import { NotificationSystem } from './components/NotificationSystem.jsx';
import { SuppliersDashboard } from './components/suppliers/SuppliersDashboard.jsx';
import { SupplierDetail } from './components/suppliers/SupplierDetail.jsx';
import { SupplierFormModal } from './components/modals/SupplierFormModal.jsx';
import { OrderFormModal } from './components/modals/OrderFormModal.jsx';
import { ConfirmModal } from './components/modals/ConfirmModal.jsx';
import { UpdateModal } from './components/modals/UpdateModal.jsx';
import { SettingsDashboard } from './components/SettingsDashboard.jsx';
import { MainDashboard } from './components/MainDashboard.jsx';
import { Login } from './components/Login.jsx';
import { Register } from './components/Register.jsx';

import { 
  Menu, Package
} from 'lucide-react';

// Component to handle route synchronization with the store
function RouteSync() {
  const location = useLocation();
  const { setActiveModule, selectedProduct, selectedClient, selectedSupplier, setSelectedProduct, setSelectedClient, setSelectedSupplier } = useStore();

  useEffect(() => {
    const path = location.pathname.substring(1) || 'dashboard';
    
    // Simple mapping: /inventory -> inventory, etc.
    const validModules = ['dashboard', 'inventory', 'clients', 'sales', 'purchases', 'movements', 'reports', 'suppliers', 'settings'];
    
    if (validModules.includes(path)) {
      setActiveModule(path);
      // Clear selections when changing module via URL
      if (!location.state?.keepSelection) {
        setSelectedProduct(null);
        setSelectedClient(null);
        setSelectedSupplier(null);
      }
    }
  }, [location, setActiveModule, setSelectedProduct, setSelectedClient, setSelectedSupplier]);

  return null;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, authView } = useStore();
  
  if (!isAuthenticated) {
    return authView === 'login' ? <Login /> : <Register />;
  }

  return children;
}

function Layout({ children }) {
  const { setOpenMenuId, setSidebarOpen } = useStore();

  const handleGlobalClick = () => {
    setOpenMenuId(null);
  };

  return (
    <div className="flex min-h-screen w-full bg-slate-50 text-slate-800 font-sans" onClick={handleGlobalClick}>
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-system-card bg-brand flex items-center justify-center text-white shadow-sm">
              <Package size={18} strokeWidth={2.5} />
            </div>
            <span className="font-bold text-slate-900 text-sm">StockMaster Pro</span>
          </div>
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-system-card bg-slate-50 text-slate-600 border border-slate-200 hover:bg-white transition-all shadow-sm"
          >
            <Menu size={20} />
          </button>
        </div>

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
        <ConfirmModal />
        <UpdateModal />

        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
      <NotificationSystem />
    </div>
  );
}

function App() {
  const { init, checkForUpdates, selectedProduct, selectedClient, selectedSupplier } = useStore();

  useEffect(() => {
    init();
    // Start update check 2 seconds after init to avoid resource contention
    const timer = setTimeout(() => {
      checkForUpdates();
    }, 2000);
    return () => clearTimeout(timer);
  }, [init, checkForUpdates]);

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
            <Layout>{renderCurrentView(Dashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="/clients" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(ClientsDashboard)}</Layout>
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

        <Route path="/movements" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(MovementsDashboard)}</Layout>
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

        <Route path="/settings" element={
          <ProtectedRoute>
            <Layout>{renderCurrentView(SettingsDashboard)}</Layout>
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
