import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home,
  ShoppingCart,
  Search,
  User,
  ChevronUp,
  Settings,
  Truck,
  Users,
  Package,
  ShoppingBag,
  Banknote,
  BarChart3,
  History,
  LogOut,
  HelpCircle,
  ArrowLeftRight,
  Wallet,
  Landmark
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import styles from './MobileNavbar.module.css';

const MobileNavbar = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const activeModule = useStore(state => state.activeModule);
  const setActiveModule = useStore(state => state.setActiveModule);
  const logout = useStore(state => state.logout);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [width, setWidth] = useState(400);
  const [isTablet, setIsTablet] = useState(window.innerWidth >= 640);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapperRef.current) return;

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          setWidth(entry.contentRect.width || wrapperRef.current?.offsetWidth || 400);
          setIsTablet(window.innerWidth >= 640);
        }, 100);
      }
    });

    observer.observe(wrapperRef.current);
    return () => {
      observer.disconnect();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const tabs = useMemo(() => [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/dashboard' },
    { id: 'inventory', label: 'Inventario', icon: Search, path: '/inventory' },
    { id: 'sales', label: 'Ventas', icon: ShoppingCart, path: '/sales' },
    { id: 'clients', label: 'Clientes', icon: User, path: '/clients' },
  ], []);

  const menuItems = useMemo(() => [
    { id: 'purchases', icon: History, label: t('sidebar.purchases'), path: '/purchases' },
    { id: 'suppliers', icon: Truck, label: t('sidebar.suppliers'), path: '/suppliers' },
    { id: 'reports', icon: BarChart3, label: t('sidebar.reports'), path: '/reports' },
    { id: 'salary', icon: Wallet, label: t('sidebar.salary'), path: '/salary' },
    { id: 'treasury', icon: Landmark, label: t('sidebar.treasury', 'Tesorería'), path: '/treasury' },
    { id: 'movements', icon: ArrowLeftRight, label: t('sidebar.movements'), path: '/movements' },
    { id: 'settings', icon: Settings, label: t('sidebar.settings'), path: '/settings' },
    { id: 'help', icon: HelpCircle, label: t('sidebar.help'), path: '/help' },
  ], [t]);

  const handleTabClick = (tabId: string, path: string) => {
    setActiveModule(tabId);
    navigate(path);
    setIsMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsMenuOpen(false);
  };

  const activeIndex = tabs.findIndex(tab => tab.id === activeModule);
  const getCenter = (i: number) => (0.15 + i * 0.175) * width;
  const cx = useMemo(() => activeIndex !== -1 ? getCenter(activeIndex) : getCenter(4), [activeIndex, width]);

  const pathExpanded = useMemo(() => (currentCx: number, w: number, isTab: boolean) => {
    const bottomY = 380;
    const barY = 308;
    const humpW = 90;
    const startX = currentCx - humpW / 2;
    const yPeak = 285;
    const baseR = isTab ? 24 : 0.01;

    return `
      M ${baseR} ${bottomY}
      A ${baseR} ${baseR} 0 0 1 0 ${bottomY - baseR}
      L 0 ${barY + baseR}
      A ${baseR} ${baseR} 0 0 1 ${baseR} ${barY}
      L ${startX} ${barY}
      L ${startX} ${barY}
      C ${startX + humpW * 0.15} ${barY}, ${startX + humpW * 0.2} ${yPeak}, ${startX + humpW * 0.5} ${yPeak}
      L ${startX + humpW * 0.5} ${yPeak}
      C ${startX + humpW * 0.8} ${yPeak}, ${startX + humpW * 0.85} ${barY}, ${startX + humpW} ${barY}
      L ${startX + humpW} ${barY}
      L ${w - baseR} ${barY}
      A ${baseR} ${baseR} 0 0 1 ${w} ${barY + baseR}
      L ${w} ${bottomY - baseR}
      A ${baseR} ${baseR} 0 0 1 ${w - baseR} ${bottomY}
      L ${baseR} ${bottomY}
      Z
    `.replace(/\s+/g, ' ').trim();
  }, []);

  const pathOpen = useMemo(() => (currentCx: number, w: number, isTab: boolean) => {
    const bottomY = 380;
    const menuBottomY = bottomY - 20;

    const menuMaxWidth = 360;
    const menuW = isTab ? w : Math.min(menuMaxWidth, w - 16);
    const menuLeft = (w - menuW) / 2;
    const menuRight = menuLeft + menuW;
    const menuTop = 20;
    const menuR = 24;

    return `
      M ${menuLeft + menuR} ${menuBottomY}
      A ${menuR} ${menuR} 0 0 1 ${menuLeft} ${menuBottomY - menuR}
      L ${menuLeft} ${menuTop + menuR}
      A ${menuR} ${menuR} 0 0 1 ${menuLeft + menuR} ${menuTop}
      
      L ${menuLeft + menuW * 0.4} ${menuTop}
      L ${menuLeft + menuW * 0.45} ${menuTop}
      C ${menuLeft + menuW * 0.48} ${menuTop}, ${menuLeft + menuW * 0.5} ${menuTop}, ${menuLeft + menuW * 0.5} ${menuTop}
      L ${menuLeft + menuW * 0.5} ${menuTop}
      C ${menuLeft + menuW * 0.5} ${menuTop}, ${menuLeft + menuW * 0.52} ${menuTop}, ${menuLeft + menuW * 0.55} ${menuTop}
      L ${menuLeft + menuW * 0.6} ${menuTop}

      L ${menuRight - menuR} ${menuTop}
      A ${menuR} ${menuR} 0 0 1 ${menuRight} ${menuTop + menuR}
      L ${menuRight} ${menuBottomY - menuR}
      A ${menuR} ${menuR} 0 0 1 ${menuRight - menuR} ${menuBottomY}
      L ${menuLeft + menuR} ${menuBottomY}
      Z
    `.replace(/\s+/g, ' ').trim();
  }, []);

  const currentPath = useMemo(() =>
    isMenuOpen ? pathOpen(cx, width, isTablet) : pathExpanded(cx, width, isTablet),
    [isMenuOpen, cx, width, isTablet, pathOpen, pathExpanded]
  );

  return (
    <nav
      className={`lg:hidden ${styles.navbarContainer}`}
      style={{ '--navbar-width': `${width}px` }}
    >
      <div className={styles.navbarWrapper} ref={wrapperRef}>

        <div
          className={`${styles.glassBackground} ${isMenuOpen ? styles.glassBackgroundOpen : ''}`}
          style={{ clipPath: 'url(#navbar-clip)' }}
        />

        <svg
          viewBox={`0 0 ${width} 380`}
          className={styles.morphingSvg}
          style={{
            width: 'var(--navbar-width)',
            left: '0',
            position: 'absolute'
          }}
        >
          <defs>
            <clipPath id="navbar-clip" clipPathUnits="userSpaceOnUse">
              <path d={currentPath} />
            </clipPath>
          </defs>
          <path
            d={currentPath}
            fill="transparent"
            className={styles.morphingPath}
          />
        </svg>

        <div className={`${styles.menuContainer} ${isMenuOpen ? styles.menuVisible : ''}`}>
          <div className={styles.menuGrid}>
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id, item.path)}
                  className={styles.menuItem}
                >
                  <div className={styles.menuIconWrapper}>
                    <IconComponent size={20} />
                  </div>
                  <span className={styles.menuLabel}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            <LogOut size={20} />
            <span>{t('sidebar.logout')}</span>
          </button>
        </div>

        <div
          className={`${styles.tabBar} ${isMenuOpen ? styles.tabBarHidden : styles.tabBarVisible}`}
        >

          {tabs.map((tab, index) => {
            const isActive = activeModule === tab.id;
            const tabPos = (0.15 + index * 0.175) * 100;
            const IconComponent = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id, tab.path)}
                className={styles.tabButton}
                style={{ left: `${tabPos}%` }}
              >
                <IconComponent
                  size={24}
                  className={`${styles.tabIcon} ${isActive ? styles.tabIconActive : styles.tabIconInactive}`}
                />
                <span className={`${styles.tabLabel} ${isActive ? styles.tabLabelActive : styles.tabLabelInactive}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className={`${styles.toggleButton} ${isMenuOpen ? styles.toggleOpen : styles.toggleClosed}`}
      >
        <ChevronUp size={24} strokeWidth={2.5} className={`${styles.chevron} ${isMenuOpen ? styles.chevronRotated : ''}`} />
      </button>

    </nav>
  );
};

export default MobileNavbar;