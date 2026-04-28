import React, { useState, useEffect, useTransition } from 'react';
import {
  LayoutDashboard, Package, Users, BarChart3, Settings,
  HelpCircle, LogOut, ChevronRight, ChevronLeft, ChevronDown,
  X, Menu, Plus, ShoppingCart, ArrowLeftRight, Truck, Briefcase,
  DollarSign
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.js';
import { useNotify } from '@/hooks/useNotify.js';
import { useQueryClient } from '@tanstack/react-query';
import styles from './Sidebar.module.css';
import { Logo } from '@/components/shared/Logo/Logo.jsx';

export const Sidebar = React.memo(() => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const {
    user,
    logout,
    isSidebarOpen,
    setSidebarOpen,
    isSidebarCollapsed,
    setSidebarCollapsed,
  } = useStore();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const isCollapsed = isSidebarCollapsed;
  const setIsCollapsed = setSidebarCollapsed;
  const [openMenus, setOpenMenus] = useState({});

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isSidebarOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isSidebarOpen]);

  // Derive active module from URL
  const currentPath = location.pathname.substring(1) || 'dashboard';
  const activeModule = currentPath.split('/')[0] || 'dashboard';

  // Navigation structure with categories and optional children
  const navSections = [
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
          ]
        },
        { id: 'inventory', label: t('sidebar.inventory'), icon: Package },

        { id: 'salary', label: t('sidebar.salary'), icon: DollarSign },
        { id: 'sales', label: t('sidebar.sales'), icon: ShoppingCart },
        { id: 'purchases', label: t('sidebar.purchases'), icon: Briefcase },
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

  // Auto-open the parent menu when active child is detected
  useEffect(() => {
    navSections.forEach(section => {
      section.items.forEach(item => {
        if (item.children?.some(c => c.id === activeModule)) {
          setOpenMenus(prev => ({ ...prev, [item.id]: true }));
        }
      });
    });
  }, [activeModule]);

  const toggleSubmenu = (id) => {
    if (isCollapsed && !isSidebarOpen) return;
    setOpenMenus(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavClick = (id) => {
    startTransition(() => {
      navigate(`/${id === 'dashboard' ? '' : id}`);
      setSidebarOpen(false);
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePrefetch = (id) => {
    if (activeModule === id) return;
    const prefetchMap = {
      'inventory': ['products', {}],
      'sales': ['sales', {}],
      'purchases': ['purchases', {}],

      'reports': ['reports', undefined],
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
      {/* Mobile backdrop */}
      {isSidebarOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`${styles.root} ${isSidebarOpen ? styles.mobileOpen : ''} ${isCollapsed ? styles.collapsed : ''}`}>
        
        {/* Top bar: mobile close only */}
        <div className={`${styles.topbar} ${isCollapsed && !isSidebarOpen ? styles.topbarCentered : ''}`}>
          <button
            onClick={() => setSidebarOpen(false)}
            className={styles.mobileClose}
          >
            <X size={18} />
          </button>
        </div>

        {/* Brand Logo */}
        <div className={`${styles.brand} ${isCollapsed && !isSidebarOpen ? styles.brandCentered : ''}`}>
          {isCollapsed && !isSidebarOpen ? (
            <Logo variant="inline" size="sm" showText={false} className={styles.logoMini} />
          ) : (
            <Logo variant="inline" size="sm" className={styles.logoFull} />
          )}
        </div>

        {/* Collapse toggle (desktop only) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={styles.collapseToggle}
          style={{ 
            position: 'absolute', 
            left: '100%', 
            top: '72px',
            transform: 'translateX(-50%)',
            zIndex: 200,
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: '#352b28',
            border: '3px solid #333333',
            color: '#efefef',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* User profile */}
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

        {/* Navigation */}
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

                      {/* Submenu with tree lines (expanded) */}
                      {item.hasChildren && showFull && (
                        <div className={`${styles.submenu} ${isMenuOpen ? styles.submenuOpen : ''}`}>
                          <div className={styles.submenuInner}>
                            {/* Unified vertical trunk */}
                            <div className={styles.trunk}></div>

                            {item.children.map((child) => {
                              const isChildActive = activeModule === child.id;
                              return (
                                <div key={child.id} className={styles.submenuItem}>
                                  {/* Curved branch */}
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

                      {/* Floating popover (collapsed desktop) */}
                      {item.hasChildren && isCollapsed && !isSidebarOpen && (
                        <div className={styles.popover}>
                          <div className={styles.popoverInner}>
                            {item.children.map((child) => {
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

        {/* Bottom CTA card */}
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

          {/* Logout */}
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
