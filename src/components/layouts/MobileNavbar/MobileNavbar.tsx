import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home,
  ShoppingCart,
  Package,
  Users,
  Plus,
  X,
  Search,
  Bell,
  LogOut,
  Briefcase,
  Receipt,
  RotateCcw,
  Truck,
  Wallet,
  DollarSign,
  Landmark,
  Tag,
  ChefHat,
  BarChart3,
  Shield,
  Settings,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import styles from './MobileNavbar.module.css';

/* ─── Section colors for category dots ─── */
const SECTION_COLORS = {
  operations: '#3b82f6',
  finance: '#10b981',
  tools: '#8b5cf6',
  contacts: '#f59e0b',
  system: '#64748b',
} as const;

const MobileNavbar = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const activeModule = useStore(state => state.activeModule);
  const setActiveModule = useStore(state => state.setActiveModule);
  const logout = useStore(state => state.logout);
  const user = useStore(state => state.user);
  const notifications = useStore(state => state.notifications);
  const setNotificationModalOpen = useStore(state => state.setNotificationModalOpen);
  const systemSettings = useStore(state => state.systemSettings);

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const exchangeRate = systemSettings?.exchangeRateMode === 'auto'
    ? systemSettings?.automaticExchangeRate
    : systemSettings?.manualExchangeRate;
  const currentBcv = exchangeRate ? exchangeRate.toFixed(2) : '0.00';

  const bcvHistory = systemSettings?.exchangeRateHistory;
  const isUp = useMemo(() => {
    if (Array.isArray(bcvHistory) && bcvHistory.length >= 2) {
      return bcvHistory[bcvHistory.length - 1] >= bcvHistory[bcvHistory.length - 2];
    }
    return true;
  }, [bcvHistory]);

  /* Close panel on route change */
  useEffect(() => {
    setIsPanelOpen(false);
  }, [location.pathname]);

  /* Lock body scroll when panel open */
  useEffect(() => {
    if (isPanelOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isPanelOpen]);

  /* ─── Primary Tabs (bottom bar) ─── */
  const primaryTabs = useMemo(() => [
    { id: 'dashboard', label: 'Inicio', icon: Home, path: '/dashboard' },
    { id: 'inventory', label: 'Inventario', icon: Package, path: '/inventory' },
    { id: 'sales', label: 'Ventas', icon: ShoppingCart, path: '/sales' },
    { id: 'clients', label: 'Clientes', icon: Users, path: '/clients' },
  ], []);

  /* ─── Navigation Sections (panel) ─── */
  const navSections = useMemo(() => [
    {
      key: 'operations',
      title: 'Operaciones',
      color: SECTION_COLORS.operations,
      items: [
        { id: 'purchases', icon: Briefcase, label: t('sidebar.purchases'), path: '/purchases' },
        { id: 'expenses', icon: Receipt, label: t('sidebar.expenses'), path: '/expenses' },
        { id: 'returns', icon: RotateCcw, label: t('sidebar.returns', 'Devoluciones'), path: '/returns' },
        { id: 'deliveries', icon: Truck, label: t('sidebar.deliveries', 'Despachos'), path: '/deliveries' },
      ],
    },
    {
      key: 'finance',
      title: 'Finanzas',
      color: SECTION_COLORS.finance,
      items: [
        { id: 'cash', icon: DollarSign, label: t('sidebar.cash'), path: '/cash' },
        { id: 'salary', icon: Wallet, label: t('sidebar.salary'), path: '/salary' },
        { id: 'debts', icon: ShoppingBag, label: t('sidebar.debts', 'Deudas'), path: '/debts' },
        { id: 'treasury', icon: Landmark, label: t('sidebar.treasury', 'Tesorería'), path: '/treasury' },
      ],
    },
    {
      key: 'tools',
      title: 'Herramientas',
      color: SECTION_COLORS.tools,
      items: [
        { id: 'promotions', icon: Tag, label: t('sidebar.promotions', 'Promociones'), path: '/promotions' },
        { id: 'recipes', icon: ChefHat, label: t('sidebar.recipes', 'Producción'), path: '/recipes' },
        { id: 'reports', icon: BarChart3, label: t('sidebar.reports'), path: '/reports' },
        { id: 'audit', icon: Shield, label: t('sidebar.audit', 'Auditoría'), path: '/audit' },
      ],
    },
    {
      key: 'contacts',
      title: 'Contactos',
      color: SECTION_COLORS.contacts,
      items: [
        { id: 'suppliers', icon: Truck, label: t('sidebar.suppliers'), path: '/suppliers' },
        { id: 'transfers', icon: ArrowLeftRight, label: 'Traslados', path: '/transfers' },
      ],
    },
    {
      key: 'system',
      title: 'Sistema',
      color: SECTION_COLORS.system,
      items: [
        { id: 'settings', icon: Settings, label: t('sidebar.settings'), path: '/settings' },
      ],
    },
  ], [t]);

  /* ─── Handlers ─── */
  const handleNavigate = useCallback((id: string, path: string) => {
    setActiveModule(id);
    navigate(path);
    setIsPanelOpen(false);
  }, [navigate, setActiveModule]);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
    setIsPanelOpen(false);
  }, [logout, navigate]);

  const handleQuickSearch = useCallback(() => {
    setIsPanelOpen(false);
    /* Trigger command palette via keyboard event */
    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true });
    document.dispatchEvent(event);
  }, []);

  const handleQuickNotification = useCallback(() => {
    setIsPanelOpen(false);
    setNotificationModalOpen(true);
  }, [setNotificationModalOpen]);

  const userInitials = user?.nombre?.substring(0, 2).toUpperCase() || 'AD';

  /* ─── Stagger class helper ─── */
  const getStagger = (idx: number) => {
    const classes: Record<number, string> = {
      0: styles.stagger1,
      1: styles.stagger2,
      2: styles.stagger3,
      3: styles.stagger4,
      4: styles.stagger5,
      5: styles.stagger6,
      6: styles.stagger7,
      7: styles.stagger8,
    };
    return classes[idx] || '';
  };

  return (
    <>
      {/* ─── Backdrop ─── */}
      <div
        className={`${styles.backdrop} ${isPanelOpen ? styles.backdropVisible : ''}`}
        onClick={() => setIsPanelOpen(false)}
      />

      {/* ─── Slide-Up Panel ─── */}
      <div className={`${styles.panel} ${isPanelOpen ? styles.panelOpen : ''}`}>
        {/* Drag Handle */}
        <div className={styles.dragHandle}>
          <div className={styles.dragBar} />
        </div>

        <div className={styles.panelScroll}>
          {/* ── Profile Header ── */}
          <div className={`${styles.profileSection} ${isPanelOpen ? styles.profileVisible : ''}`}>
            <div className={styles.profileAvatar}>{userInitials}</div>
            <div className={styles.profileInfo}>
              <span className={styles.profileName}>{user?.nombre || 'Administrador'}</span>
              <span className={styles.profileRole}>{t('sidebar.admin_role')}</span>
            </div>
            <button
              className={styles.profileCloseBtn}
              onClick={() => setIsPanelOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          {/* ── Quick Actions ── */}
          <div className={`${styles.quickActions} ${isPanelOpen ? styles.quickActionsVisible : ''}`}>
            <button
              className={styles.quickActionBtn}
              onClick={() => handleNavigate('sales', '/sales')}
            >
              <div className={`${styles.quickActionIcon} ${styles.quickActionSale}`}>
                <ShoppingCart size={18} />
              </div>
              <span className={styles.quickActionLabel}>Nueva Venta</span>
            </button>

            <button
              className={styles.quickActionBtn}
              onClick={() => handleNavigate('inventory', '/inventory')}
            >
              <div className={`${styles.quickActionIcon} ${styles.quickActionProduct}`}>
                <Plus size={18} />
              </div>
              <span className={styles.quickActionLabel}>Producto</span>
            </button>

            <button
              className={styles.quickActionBtn}
              onClick={handleQuickSearch}
            >
              <div className={`${styles.quickActionIcon} ${styles.quickActionSearch}`}>
                <Search size={18} />
              </div>
              <span className={styles.quickActionLabel}>Buscar</span>
            </button>

            <button
              className={styles.quickActionBtn}
              onClick={handleQuickNotification}
            >
              <div className={`${styles.quickActionIcon} ${styles.quickActionNotif}`}>
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className={styles.quickActionBadge}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className={styles.quickActionLabel}>Alertas</span>
            </button>
          </div>

          {/* ── BCV Widget ── */}
          <div className={`${styles.bcvWidget} ${isPanelOpen ? styles.bcvWidgetVisible : ''}`}>
            <div className={styles.bcvWidgetIcon}>
              <DollarSign size={18} />
            </div>
            <div className={styles.bcvWidgetInfo}>
              <span className={styles.bcvWidgetLabel}>Tasa BCV</span>
              <div>
                <span className={styles.bcvWidgetValue}>{currentBcv}</span>
                <span className={styles.bcvWidgetUnit}>Bs./USD</span>
              </div>
            </div>
            <div className={`${styles.bcvWidgetTrend} ${isUp ? styles.bcvTrendUp : styles.bcvTrendDown}`}>
              {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <span>{isUp ? 'Alza' : 'Baja'}</span>
            </div>
          </div>

          {/* ── Navigation Sections ── */}
          {navSections.map((section, sIdx) => (
            <div
              key={section.key}
              className={`${styles.navSection} ${isPanelOpen ? styles.navSectionVisible : ''} ${getStagger(sIdx + 2)}`}
            >
              <div className={styles.navSectionHeader}>
                <div
                  className={styles.navSectionDot}
                  style={{ background: section.color }}
                />
                <span className={styles.navSectionTitle}>{section.title}</span>
              </div>

              <div className={styles.navGrid}>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                      onClick={() => handleNavigate(item.id, item.path)}
                    >
                      <div className={styles.navItemIcon}>
                        <Icon size={18} />
                      </div>
                      <span className={styles.navItemLabel}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* ── Logout ── */}
          <div className={`${styles.logoutSection} ${isPanelOpen ? styles.logoutVisible : ''} ${styles.stagger8}`}>
            <button className={styles.logoutBtn} onClick={handleLogout}>
              <LogOut size={18} />
              <span>{t('sidebar.logout')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Fixed Bottom Tab Bar ─── */}
      <nav className={styles.bottomBar}>
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              className={styles.tabBtn}
              onClick={() => handleNavigate(tab.id, tab.path)}
            >
              <div className={`${styles.activeIndicator} ${isActive ? styles.activeIndicatorVisible : ''}`} />
              <Icon
                size={22}
                className={`${styles.tabIcon} ${isActive ? styles.tabIconActive : ''}`}
              />
              <span className={`${styles.tabLabel} ${isActive ? styles.tabLabelActive : ''}`}>
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Menu toggle (5th tab) */}
        <button
          className={styles.menuToggleBtn}
          onClick={() => setIsPanelOpen(prev => !prev)}
        >
          <div className={`${styles.menuToggleIcon} ${isPanelOpen ? styles.menuToggleIconOpen : ''}`}>
            <Plus size={18} strokeWidth={2.5} />
          </div>
          <span className={`${styles.menuToggleLabel} ${isPanelOpen ? styles.menuToggleLabelOpen : ''}`}>
            {isPanelOpen ? 'Cerrar' : 'Más'}
          </span>
        </button>
      </nav>
    </>
  );
};

export default MobileNavbar;