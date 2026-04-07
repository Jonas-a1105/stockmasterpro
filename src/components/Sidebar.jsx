import {
  LayoutDashboard, Package, Users, BarChart3, Settings,
  HelpCircle, LogOut, ChevronRight, X, ShoppingCart, ArrowLeftRight, Truck, Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore.js';

export const Sidebar = () => {
  const navigate = useNavigate();
  const { isSidebarOpen, setSidebarOpen, activeModule, setActiveModule, user, logout, addNotification } = useStore();

  const navItems = [
    { id: 'dashboard', label: 'Panel de Control', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'sales', label: 'Ventas', icon: ShoppingCart },
    { id: 'purchases', label: 'Compras', icon: Briefcase },
    { id: 'movements', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'suppliers', label: 'Proveedores', icon: Truck },
    { id: 'reports', label: 'Reportes', icon: BarChart3, adminOnly: true },
    { id: 'settings', label: 'Configuración', icon: Settings, adminOnly: true },
  ];

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const filteredNavItems = navItems.filter(item => !item.adminOnly || isAdmin);

  const handleNavClick = (id) => {
    navigate(`/${id}`);
    setSidebarOpen(false);
  };

  const handleHelp = () => {
    addNotification('Soporte StockMaster', 'El centro de ayuda se encuentra en mantenimiento. Para asistencia inmediata, contacte a soporte@stockmaster.pro', 'info');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Backdrop for mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden animate-in fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`fixed lg:sticky top-0 left-0 w-72 h-screen flex-shrink-0 bg-white border-r border-slate-200 flex flex-col z-50 transition-transform duration-300 ease-out transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}>
        {/* BRANDING */}
        <div className="p-8 pb-4 relative">
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute top-8 right-6 p-2 rounded-system-button text-slate-400 hover:bg-slate-50 hover:text-slate-600 lg:hidden transition-all"
          >
            <X size={20} />
          </button>

          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-system-card bg-brand flex items-center justify-center text-white shadow-lg shadow-brand/20">
              <Package size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">
                StockMaster <span className="text-brand block -mt-0.5 matte-label">Pro v2026</span>
              </h1>
            </div>
          </div>

          <div className="h-px w-full bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 mb-6" />
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 px-4 flex flex-col gap-1.5 overflow-y-auto custom-scrollbar">
          <div className="px-4 mb-2">
            <span className="matte-label !mb-0">General</span>
          </div>

          {filteredNavItems.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`group matte-sidebar-nav-item ${isActive ? 'matte-sidebar-item-active' : 'matte-sidebar-item-inactive'}`}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`matte-sidebar-icon-container ${isActive ? 'matte-sidebar-icon-active' : 'matte-sidebar-icon-inactive'}`}>
                    <item.icon size={18} strokeWidth={2} />
                  </div>
                  <span className={`matte-sidebar-nav-label ${isActive ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}>
                    {item.label}
                  </span>
                </div>
                {isActive && <ChevronRight size={14} strokeWidth={3} className="text-brand animate-in fade-in" />}
              </button>
            );
          })}

          <div className="px-4 mt-8 mb-2">
            <span className="matte-label !mb-0">Soporte</span>
          </div>

          <button
            onClick={handleHelp}
            className="group w-full flex items-center gap-3.5 p-3.5 rounded-system-card text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-all duration-200"
          >
            <div className="p-2 rounded-system-card bg-transparent group-hover:bg-white group-hover:shadow-sm transition-all duration-200">
              <HelpCircle size={18} />
            </div>
            <span className="text-sm font-semibold opacity-80 group-hover:opacity-100">Ayuda</span>
          </button>
        </nav>

        {/* USER PROFILE */}
        <div className="p-6 mt-auto">
          <div className="bg-slate-50/80 backdrop-blur-sm rounded-system-card p-4 border border-slate-200/60 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative">
                <div className="w-10 h-10 rounded-system-card bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center font-bold text-slate-600 shadow-inner">
                  {user?.nombre?.substring(0, 2).toUpperCase() || 'AD'}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{user?.nombre || 'Administrador'}</p>
                <p className="text-slate-500 truncate matte-label">Administrador de sistema</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 p-2.5 rounded-system-card bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-100 hover:bg-red-50 font-bold transition-all group matte-label"
            >
              <LogOut size={14} className="group-hover:rotate-12 transition-transform" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
