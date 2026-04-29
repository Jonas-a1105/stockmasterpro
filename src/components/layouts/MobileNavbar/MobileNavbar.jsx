import React, { useState, useEffect, useMemo } from 'react';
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
  Wallet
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
  const [width, setWidth] = useState(400); // Default width
  const [isTablet, setIsTablet] = useState(window.innerWidth >= 640);
  const wrapperRef = React.useRef(null);

  // Track actual width for perfect alignment with debounce
  useEffect(() => {
    if (!wrapperRef.current) return;

    let timeoutId = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          setWidth(entry.contentRect.width || wrapperRef.current.offsetWidth);
          setIsTablet(window.innerWidth >= 640);
        }, 100); // 100ms debounce
      }
    });

    observer.observe(wrapperRef.current);
    return () => {
      observer.disconnect();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  // Close menu on route change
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
    { id: 'movements', icon: ArrowLeftRight, label: t('sidebar.movements'), path: '/movements' },
    { id: 'settings', icon: Settings, label: t('sidebar.settings'), path: '/settings' },
    { id: 'help', icon: HelpCircle, label: t('sidebar.help'), path: '/help' },
  ], [t]);

  const handleTabClick = (tabId, path) => {
    setActiveModule(tabId);
    navigate(path);
    setIsMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsMenuOpen(false);
  };

  // --- PERFECT GEOMETRY (Balanced 15%-85% Grid) ---
  const activeIndex = tabs.findIndex(t => t.id === activeModule);
  // Using 15%, 32.5%, 50%, 67.5% for tabs; 85% for Toggle
  const getCenter = (i) => (0.15 + i * 0.175) * width;
  const cx = useMemo(() => activeIndex !== -1 ? getCenter(activeIndex) : getCenter(4), [activeIndex, width]);

  // --- UNIVERSAL SVG MORPHING GENERATOR ---
  const pathExpanded = useMemo(() => (currentCx, w, isTab) => {
    const bottomY = 380;
    const barY = 308;
    const humpW = 90;
    const startX = currentCx - humpW / 2;
    const yPeak = 285; // Even flatter wave height
    const baseR = isTab ? 24 : 0.01; // 0.01 to prevent SVG arc parsing errors on 0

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

  const pathOpen = useMemo(() => (currentCx, w, isTab) => {
    const bottomY = 380;
    const menuBottomY = bottomY - 20; // Floating off the bottom by 20px
    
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
    <nav className={`lg:hidden ${styles.navbarContainer}`}>
      {/* Background Overlay for Menu Open */}
      <div className={styles.navbarWrapper} ref={wrapperRef}>

        {/* Dynamic Glass Background using SVG ClipPath */}
        <div
          className={`${styles.glassBackground} ${isMenuOpen ? styles.glassBackgroundOpen : ''}`}
          style={{ clipPath: 'url(#navbar-clip)' }}
        />

        {/* SVG Defs and Path */}
        <svg 
          viewBox={`0 0 ${width} 380`} 
          className={styles.morphingSvg}
          style={{ 
            width: `${width}px`,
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

        {/* SVG Morphing Stroke/Shadow (Fill is handled by glassBackground) */}

        {/* Expanded Menu Grid (4 Columns as per Referente) */}
        <div className={`${styles.menuContainer} ${isMenuOpen ? styles.menuVisible : ''}`}>
          <div className={styles.menuGrid}>
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id, item.path)}
                className={styles.menuItem}
              >
                <div className={styles.menuIconWrapper}>
                  <item.icon size={20} />
                </div>
                <span className={styles.menuLabel}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
          <button
            className={styles.logoutButton}
            onClick={handleLogout}
          >
            <LogOut size={20} />
            <span>{t('sidebar.logout')}</span>
          </button>
        </div>

        {/* Main Tab Bar */}
        <div 
          className={`${styles.tabBar} ${isMenuOpen ? styles.tabBarHidden : styles.tabBarVisible}`}
          style={{ 
            opacity: isMenuOpen ? 0 : 1,
            pointerEvents: isMenuOpen ? 'none' : 'auto',
            transform: isMenuOpen ? 'translateY(10px)' : 'translateY(0)'
          }}
        >

          {tabs.map((tab, index) => {
            const isActive = activeModule === tab.id;
            const tabPos = (0.15 + index * 0.175) * 100; 

            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id, tab.path)}
                className={styles.tabButton}
                style={{ left: `${tabPos}%` }}
              >
                <tab.icon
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

      {/* Toggle Button Moved Outside Container to prevent clipping */}
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className={`${styles.toggleButton} ${isMenuOpen ? styles.toggleOpen : styles.toggleClosed}`}
        style={!isMenuOpen ? { left: '85%' } : {}}
      >
        <ChevronUp size={24} strokeWidth={2.5} className={`${styles.chevron} ${isMenuOpen ? styles.chevronRotated : ''}`} />
      </button>

    </nav>
  );
};

export default MobileNavbar;
