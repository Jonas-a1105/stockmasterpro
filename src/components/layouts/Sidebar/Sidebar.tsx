import React, { useState, useEffect, useTransition } from 'react';
import {
  LayoutDashboard, Package, Users, BarChart3, Settings,
  LogOut, ChevronRight, ChevronLeft, ChevronDown,
  X, Plus, ShoppingCart, Truck, Briefcase,
  DollarSign, Receipt, RotateCcw, Tag, ChefHat, Landmark,
  Settings2, Shield, Sparkles, Compass, Coins, Boxes
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { useNotify } from '@/hooks/useNotify';
import { useQueryClient } from '@tanstack/react-query';
import styles from './Sidebar.module.css';
import { useProductsQuery } from '@/features/inventory/services/useProducts';

interface NavItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  hasChildren?: boolean;
  children?: Array<{ id: string; label: string }>;
}

interface NavSection {
  category: string;
  items: NavItem[];
}

export const Sidebar = React.memo(() => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const user = useStore(state => state.user);
  const logout = useStore(state => state.logout);
  const isSidebarOpen = useStore(state => state.isSidebarOpen);
  const setSidebarOpen = useStore(state => state.setSidebarOpen);
  const isSidebarCollapsed = useStore(state => state.isSidebarCollapsed);
  const setSidebarCollapsed = useStore(state => state.setSidebarCollapsed);
  const openModal = useStore(state => (state as any).openModal);

  const notify = useNotify();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const isCollapsed = false;
  const setIsCollapsed = (val: boolean) => {};
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  // Simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const simIntervalRef = React.useRef<NodeJS.Timeout | null>(null);

  // Fetch products to show dynamic count
  const { data: productsData } = useProductsQuery({ limit: 1000 });
  const productCount = productsData?.data?.length || 0;

  useEffect(() => {
    if (isSidebarOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isSidebarOpen]);

  const currentPath = location.pathname.substring(1) || 'dashboard';
  const activeModule = currentPath.split('/')[0] || 'dashboard';

  const navSections: NavSection[] = [
    {
      category: 'MÓDULOS DE CONTROL',
      items: [
        {
          id: 'dashboard_group',
          label: t('sidebar.dashboard', 'Panel de Control'),
          icon: Compass,
          hasChildren: true,
          children: [
            { id: 'dashboard', label: t('sidebar.overview', 'Vista General') },
            { id: 'reports', label: t('sidebar.reports', 'Reportes') },
            { id: 'audit', label: t('sidebar.audit', 'Auditoría') },
          ]
        },
        {
          id: 'inventory',
          label: t('sidebar.inventory', 'Inventario'),
          icon: Boxes,
          hasChildren: false
        },
        {
          id: 'salary',
          label: t('sidebar.salary', 'Salarios'),
          icon: Coins,
          hasChildren: false
        },
        {
          id: 'sales_group',
          label: t('sidebar.sales', 'Ventas'),
          icon: ShoppingCart,
          hasChildren: true,
          children: [
            { id: 'sales', label: t('sidebar.pos', 'Punto de Venta') },
            { id: 'debts', label: t('sidebar.debts', 'Deudas') },
            { id: 'cash', label: t('sidebar.cash', 'Caja') },
          ]
        },
        {
          id: 'purchases',
          label: t('sidebar.purchases', 'Compras'),
          icon: Truck,
          hasChildren: false
        },
        {
          id: 'expenses',
          label: t('sidebar.expenses', 'Gastos'),
          icon: Receipt,
          hasChildren: false
        }
      ]
    }
  ];

  useEffect(() => {
    navSections.forEach(section => {
      section.items.forEach(item => {
        if (item.children?.some(c => c.id === activeModule)) {
          setOpenMenus(prev => ({ ...prev, [item.id]: true }));
        }
      });
    });
  }, [activeModule]);

  const toggleSubmenu = (id: string) => {
    (window as any).playFeedback?.('click');
    if (isCollapsed && !isSidebarOpen) return;
    setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavClick = (id: string) => {
    (window as any).playFeedback?.('click');
    startTransition(() => {
      navigate(`/${id === 'dashboard' ? '' : id}`);
      setSidebarOpen(false);
    });
  };

  const handleLogout = () => {
    (window as any).playFeedback?.('warning');
    const logoutBtn = document.getElementById('logout-btn-el');
    if (logoutBtn) {
      (window as any).lanzarParticulas?.(logoutBtn);
    }
    logout();
    navigate('/login');
  };

  const handlePrefetch = (id: string) => {
    if (activeModule === id) return;
    const prefetchMap: Record<string, [string, object | undefined]> = {
      'inventory': ['products', {}],
      'sales': ['sales', {}],
      'cash': ['cash-sessions', {}],
      'purchases': ['purchases', {}],
      'reports': ['reports', undefined],
      'audit': ['audit', { limit: 100 }],
      'clients': ['contacts', { type: 'client' }],
      'suppliers': ['contacts', { type: 'supplier' }],
    };
    const config = prefetchMap[id];
    if (config) {
      const [key, params] = config;
      queryClient.prefetchQuery({ queryKey: [key, params], staleTime: 5000 });
    }
  };

  // Live simulation toggle handler
  const handleSimulationToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setIsSimulating(checked);
    
    if (checked) {
      (window as any).playFeedback?.('success');
      (window as any).mostrarMensaje?.('¡Simulador en Vivo Activado! Escuchando flujos...');
      
      const addNotification = useStore.getState().addNotification as any;
      
      simIntervalRef.current = setInterval(() => {
        const esVenta = Math.random() > 0.4;
        if (esVenta) {
          const montoVenta = Math.floor(Math.random() * 450) + 50;
          (window as any).playFeedback?.('click');
          (window as any).mostrarMensaje?.(`Pedido en vivo procesado por $${montoVenta}.00`);
          if (addNotification) {
            addNotification(
              'Venta Simulada',
              `Despacho completado por valor de $${montoVenta}.00.`,
              'success'
            );
          }
        } else {
          const productosSimulados = [
            "Bujía de Iridio NGK", "Filtro de Aire Deportivo", 
            "Kit Limpiador de Cadenas", "Empacadura de Cárter", "Líquido de Freno Brembo"
          ];
          const item = productosSimulados[Math.floor(Math.random() * productosSimulados.length)];
          const cant = Math.floor(Math.random() * 60) + 10;
          const precio = Math.floor(Math.random() * 35) + 15;
          (window as any).playFeedback?.('success');
          (window as any).mostrarMensaje?.(`Abastecimiento automatizado: ${item}`);
          if (addNotification) {
            addNotification(
              'Abastecimiento Simulado',
              `El simulador automatizado ingresó ${cant} unidades de "${item}" a $${precio}.`,
              'info'
            );
          }
        }
      }, 8000);
    } else {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
      }
      (window as any).playFeedback?.('warning');
      (window as any).mostrarMensaje?.('Simulador desactivado.');
    }
  };

  useEffect(() => {
    return () => {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
      }
    };
  }, []);

  const showFull = !isCollapsed || isSidebarOpen;
  const userInitials = user?.nombre?.substring(0, 2).toUpperCase() || 'AD';

  return (
    <>
      {isSidebarOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`${styles.root} ${isSidebarOpen ? styles.mobileOpen : ''} ${isCollapsed ? styles.collapsed : ''}`}>

        <div className={`${styles.topbar} ${isCollapsed && !isSidebarOpen ? styles.topbarCentered : ''}`}>
          <button
            onClick={() => setSidebarOpen(false)}
            className={styles.mobileClose}
          >
            <X size={18} />
          </button>
        </div>

        {/* Premium Brand Logo Header */}
        <div className={`${styles.brand} ${isCollapsed && !isSidebarOpen ? styles.brandCentered : ''}`}>
          {isCollapsed && !isSidebarOpen ? (
            <div className={styles.logoBadge} title="StockMaster Pro">
              <Shield size={20} className={styles.logoShield} />
            </div>
          ) : (
            <>
              <div className={styles.logoBadge} title="StockMaster Pro">
                <Shield size={20} className={styles.logoShield} />
              </div>
              <div>
                <div className={styles.logoText}>
                  StockMaster <span className={styles.proBadge}>Pro</span>
                </div>
                <p className={styles.logoSub}>ECOSISTEMA DE CONTROL</p>
              </div>
            </>
          )}
        </div>

         {/* Administrator Profile Card with Pulse Dot */}
        <div className={`${styles.profile} ${isCollapsed && !isSidebarOpen ? styles.profileCentered : ''}`}>
          <div className={styles.avatar}>
            {userInitials}
            <span className={styles.avatarStatus}></span>
          </div>
          {showFull && (
            <>
              <div>
                <p className={styles.profileRole}>{t('sidebar.admin_role')}</p>
                <p className={styles.profileName}>{user?.nombre || t('common.admin')}</p>
              </div>
              <button 
                onClick={() => {
                  (window as any).playFeedback?.('click');
                  navigate('/settings');
                }} 
                className={styles.settingsBtn}
              >
                <Settings2 size={16} />
              </button>
            </>
          )}
        </div>

        {/* Navigation scroll area */}
        <div className={styles.navScroll}>
          {navSections.map((section, idx) => (
            <div key={idx} className={styles.section}>
              {showFull && (
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionLabel}>{section.category}</span>
                </div>
              )}

              <ul className={styles.navList}>
                {section.items.map((item) => {
                  const isActive = activeModule === item.id;
                  const Icon = item.icon;
                  const isMenuOpen = openMenus[item.id];
                  const hasActiveChild = item.children?.some(c => c.id === activeModule);
                  const isMainItemActive = isActive || hasActiveChild;

                  return (
                    <li key={item.id} className={styles.navItemWrap}>
                      <button
                        onClick={() => item.hasChildren ? toggleSubmenu(item.id) : handleNavClick(item.id)}
                        onMouseEnter={() => !item.hasChildren && handlePrefetch(item.id)}
                        className={`${styles.navBtn} ${isMainItemActive ? styles.navBtnActive : ''} ${isCollapsed && !isSidebarOpen ? styles.navBtnCentered : ''}`}
                        disabled={isPending}
                      >
                        <div className={styles.navBtnLeft}>
                          {Icon && (
                            <Icon
                              size={22}
                              strokeWidth={1.5}
                              className={styles.navIcon}
                            />
                          )}
                          {showFull && (
                            <span className={styles.navLabel}>
                              {item.label}
                            </span>
                          )}
                        </div>

                        {/* Display dynamic badge count for inventory */}
                        {item.id === 'inventory' && showFull && (
                          <span className={styles.badgeCount}>
                            {productCount || 3}
                          </span>
                        )}

                        {item.hasChildren && showFull && (
                          <ChevronDown
                            size={16}
                            className={`${styles.chevron} ${isMenuOpen ? styles.chevronOpen : ''}`}
                          />
                        )}
                      </button>

                      {item.hasChildren && showFull && (
                        <div className={`${styles.submenu} ${isMenuOpen ? styles.submenuOpen : ''}`}>
                          <div className={styles.submenuInner}>
                            {item.children?.map((child) => {
                              const isChildActive = activeModule === child.id;
                              return (
                                <div key={child.id} className={styles.submenuItem}>
                                  <button
                                    onClick={() => handleNavClick(child.id)}
                                    onMouseEnter={() => handlePrefetch(child.id)}
                                    className={`${styles.submenuBtn} ${isChildActive ? styles.submenuBtnActive : ''}`}
                                  >
                                    <span className={styles.submenuLabel}>
                                      {child.label}
                                    </span>
                                    {isChildActive && (
                                      <span className={styles.activePing}></span>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {item.hasChildren && isCollapsed && !isSidebarOpen && (
                        <div className={styles.popover}>
                          <div className={styles.popoverInner}>
                            {item.children?.map((child) => {
                              const isChildActive = activeModule === child.id;
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => handleNavClick(child.id)}
                                  className={`${styles.popoverBtn} ${isChildActive ? styles.popoverBtnActive : ''}`}
                                >
                                  <span className={styles.popoverLabel}>{child.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Live Simulation Card + Creative CTA Bottom Panel */}
        <div className={styles.footer}>
          
          {/* Live Simulator Toggle Card */}
          {showFull && (
            <div className={styles.simulatorCard}>
              <div className={styles.simulatorHeader}>
                <h5 className={styles.simulatorTitle}>
                  <span className={styles.simulatorPing}></span>
                  MOTOR DE SIMULACIÓN
                </h5>
                <label className={styles.switchLabel}>
                  <input 
                    type="checkbox" 
                    id="simulador-toggle" 
                    checked={isSimulating}
                    onChange={handleSimulationToggle}
                    className={styles.switchInput} 
                  />
                  <div className={styles.switchRail}></div>
                </label>
              </div>
              <p className={styles.simulatorDesc}>Simula ingresos de ventas y actualizaciones críticas de manera automática cada 8s.</p>
            </div>
          )}

          {/* New product CTA Card */}
          <div className={styles.ctaCard}>
            <div className={styles.ctaGlow}></div>
            {showFull && (
              <>
                <h4 className={styles.ctaTitle}>
                  <Sparkles size={14} className={styles.ctaSparkle} />
                  Libertad Creativa
                </h4>
                <p className={styles.ctaDesc}>
                  Sube existencias de manera inmediata e interactiva.
                </p>
              </>
            )}
            <button
              onClick={() => {
                (window as any).playFeedback?.('success');
                const triggerElement = document.getElementById('new-product-btn-footer');
                if (triggerElement) {
                  (window as any).lanzarParticulas?.(triggerElement);
                }
                if (openModal) {
                  openModal('form', null, 'create');
                } else {
                  navigate('/inventory');
                }
              }}
              id="new-product-btn-footer"
              className={styles.ctaBtn}
            >
              <Plus size={showFull ? 16 : 20} strokeWidth={2.5} />
              {showFull && <span>Nuevo Producto</span>}
            </button>
          </div>

          {/* Logout Button */}
          {showFull && (
            <button 
              id="logout-btn-el"
              onClick={handleLogout} 
              className={styles.logoutBtn}
            >
              <LogOut size={16} className={styles.logoutIcon} />
              <span>{t('sidebar.logout')}</span>
            </button>
          )}
          {!showFull && (
            <button 
              id="logout-btn-el-mini"
              onClick={handleLogout} 
              className={styles.logoutBtnMini} 
              title={t('sidebar.logout')}
            >
              <LogOut size={18} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
});

export default Sidebar;