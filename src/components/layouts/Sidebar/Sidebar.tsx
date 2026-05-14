import React, { useState, useEffect, useTransition } from 'react';
import {
  LayoutDashboard, Package, Users, BarChart3, Settings,
  LogOut, ChevronRight, ChevronLeft, ChevronDown,
  X, Plus, ShoppingCart, Truck, Briefcase,
  DollarSign, Receipt, RotateCcw, Tag, ChefHat, Landmark
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore';
import { useNotify } from '@/hooks/useNotify';
import { useQueryClient } from '@tanstack/react-query';
import styles from './Sidebar.module.css';
import { Logo } from '@/components/shared/Logo/Logo';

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

  const notify = useNotify();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const isCollapsed = isSidebarCollapsed;
  const setIsCollapsed = setSidebarCollapsed;
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isSidebarOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isSidebarOpen]);

  const currentPath = location.pathname.substring(1) || 'dashboard';
  const activeModule = currentPath.split('/')[0] || 'dashboard';

  const navSections: NavSection[] = [
    {
      category: t('sidebar.sections.general'),
      items: [
        {
          id: 'dashboard_group',
          label: t('sidebar.dashboard'),
          icon: LayoutDashboard,
          hasChildren: true,
          children: [
            { id: 'dashboard', label: t('sidebar.overview') },
            { id: 'reports', label: t('sidebar.reports') },
            { id: 'audit', label: t('sidebar.audit', 'Auditoría') },
          ]
        },
        {
          id: 'inventory_group',
          label: t('sidebar.inventory'),
          icon: Package,
          hasChildren: true,
          children: [
            { id: 'inventory', label: 'Catálogo' },
            { id: 'transfers', label: 'Traslados' },
          ]
        },
        { id: 'salary', label: t('sidebar.salary'), icon: DollarSign },
        {
          id: 'sales_group',
          label: t('sidebar.sales'),
          icon: ShoppingCart,
          hasChildren: true,
          children: [
            { id: 'sales', label: t('sidebar.pos') },
            { id: 'debts', label: t('sidebar.debts', 'Deudas') },
            { id: 'cash', label: t('sidebar.cash') },
          ]
        },
        { id: 'purchases', label: t('sidebar.purchases'), icon: Briefcase },
        { id: 'expenses', label: t('sidebar.expenses'), icon: Receipt },
        { id: 'returns', label: t('sidebar.returns', 'Devoluciones'), icon: RotateCcw },
        { id: 'deliveries', label: t('sidebar.deliveries', 'Despachos'), icon: Truck },
        { id: 'promotions', label: t('sidebar.promotions', 'Promociones'), icon: Tag },
        { id: 'recipes', label: t('sidebar.recipes', 'Producción'), icon: ChefHat },
        { id: 'treasury', label: t('sidebar.treasury', 'Tesorería'), icon: Landmark },
      ]
    },
    {
      category: t('sidebar.sections.contacts'),
      items: [
        { id: 'clients', label: t('sidebar.clients'), icon: Users },
        { id: 'suppliers', label: t('sidebar.suppliers'), icon: Truck },
      ]
    },
    {
      category: t('sidebar.sections.support'),
      items: [
        { id: 'settings', label: t('sidebar.settings'), icon: Settings },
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
    if (isCollapsed && !isSidebarOpen) return;
    setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavClick = (id: string) => {
    startTransition(() => {
      navigate(`/${id === 'dashboard' ? '' : id}`);
      setSidebarOpen(false);
    });
  };

  const handleLogout = () => {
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

        <div className={`${styles.brand} ${isCollapsed && !isSidebarOpen ? styles.brandCentered : ''}`}>
          {isCollapsed && !isSidebarOpen ? (
            <Logo variant="inline" size="sm" showText={false} className={styles.logoMini} />
          ) : (
            <Logo variant="inline" size="sm" className={styles.logoFull} />
          )}
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={styles.collapseToggle}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className={`${styles.profile} ${isCollapsed && !isSidebarOpen ? styles.profileCentered : ''}`}>
          <div className={styles.avatar}>
            {userInitials}
          </div>
          {showFull && (
            <div className={styles.profileInfo}>
              <span className={styles.profileRole}>{t('sidebar.admin_role')}</span>
              <span className={styles.profileName}>{user?.nombre || t('common.admin')}</span>
            </div>
          )}
        </div>

        <div className={`${styles.navScroll} ${showFull ? styles.navScrollFull : styles.navScrollCollapsed}`}>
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
                              className={`${styles.navIcon} ${isMainItemActive ? styles.navIconActive : ''}`}
                            />
                          )}
                          {showFull && (
                            <span className={`${styles.navLabel} ${isMainItemActive ? styles.navLabelActive : ''}`}>
                              {item.label}
                            </span>
                          )}
                        </div>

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
                            <div className={styles.trunk}></div>

                            {item.children?.map((child) => {
                              const isChildActive = activeModule === child.id;
                              return (
                                <div key={child.id} className={styles.submenuItem}>
                                  <div className={styles.branch}></div>
                                  <button
                                    onClick={() => handleNavClick(child.id)}
                                    onMouseEnter={() => handlePrefetch(child.id)}
                                    className={`${styles.submenuBtn} ${isChildActive ? styles.submenuBtnActive : ''}`}
                                  >
                                    <span className={`${styles.submenuLabel} ${isChildActive ? styles.submenuLabelActive : ''}`}>
                                      {child.label}
                                    </span>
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

        <div className={styles.footer}>
          <div className={`${styles.ctaCard} ${showFull ? styles.ctaCardFull : styles.ctaCardMini}`}>
            {showFull && (
              <>
                <h4 className={styles.ctaTitle}>{t('sidebar.cta_title')}</h4>
                <p className={styles.ctaDesc}>
                  {t('sidebar.cta_desc')}
                </p>
              </>
            )}
            <button
              onClick={() => navigate('/inventory')}
              className={`${styles.ctaBtn} ${showFull ? styles.ctaBtnFull : styles.ctaBtnMini}`}
            >
              <Plus size={showFull ? 16 : 20} strokeWidth={2.5} />
              {showFull && <span>{t('sidebar.cta_action')}</span>}
            </button>
          </div>

          {showFull && (
            <button onClick={handleLogout} className={styles.logoutBtn}>
              <LogOut size={16} className={styles.logoutIcon} />
              <span>{t('sidebar.logout')}</span>
            </button>
          )}
          {!showFull && (
            <button onClick={handleLogout} className={styles.logoutBtnMini} title={t('sidebar.logout')}>
              <LogOut size={18} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
});

export default Sidebar;