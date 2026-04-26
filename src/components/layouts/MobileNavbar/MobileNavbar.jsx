import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Plus,
  Truck,
  History,
  BarChart3,
  Wallet,
  Settings,
  ArrowLeftRight,
  HelpCircle,
  LogOut
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import styles from './MobileNavbar.module.css';

const MobileNavbar = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeModule, setActiveModule, logout } = useStore();
  const [isExpanded, setIsExpanded] = useState(false);

  // Close expansion on route change
  useEffect(() => {
    setIsExpanded(false);
  }, [location.pathname]);

  const mainTabs = [
    { id: 'dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard'), path: '/dashboard' },
    { id: 'inventory', icon: Package, label: t('sidebar.inventory'), path: '/inventory' },
    { id: 'sales', icon: ShoppingCart, label: t('sidebar.sales'), path: '/sales' },
    { id: 'clients', icon: Users, label: t('sidebar.clients'), path: '/clients' },
  ];

  const menuItems = [
    { id: 'purchases', icon: History, label: t('sidebar.purchases'), path: '/purchases' },
    { id: 'suppliers', icon: Truck, label: t('sidebar.suppliers'), path: '/suppliers' },
    { id: 'reports', icon: BarChart3, label: t('sidebar.reports'), path: '/reports' },
    { id: 'salary', icon: Wallet, label: t('sidebar.salary'), path: '/salary' },
    { id: 'movements', icon: ArrowLeftRight, label: t('sidebar.movements'), path: '/movements' },
    { id: 'settings', icon: Settings, label: t('sidebar.settings'), path: '/settings' },
    { id: 'help', icon: HelpCircle, label: t('sidebar.help'), path: '/help' },
  ];

  const handleTabClick = (tab) => {
    setActiveModule(tab.id);
    navigate(tab.path);
    setIsExpanded(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsExpanded(false);
  };


  return (
    <nav className={`lg:hidden ${styles.navbarContainer}`}>
      <div className={styles.navbarWrapper}>
        {/* Expanded Grid Menu */}
        <div 
          className={styles.expandedMenu}
          style={{ 
            gridTemplateRows: isExpanded ? '1fr' : '0fr',
            opacity: isExpanded ? 1 : 0,
            visibility: isExpanded ? 'visible' : 'hidden'
          }}
        >
          <div className={styles.menuGridOverflow}>
            <div className={styles.menuGrid}>
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item)}
                  className={`${styles.menuItem} ${activeModule === item.id ? styles.activeItem : ''}`}
                >
                  <div className={styles.iconWrapper}>
                    <item.icon size={20} />
                  </div>
                  <span className={styles.itemLabel}>{item.label}</span>
                </button>
              ))}
              
              {/* Special Logout Item */}
              <button
                onClick={handleLogout}
                className={`${styles.menuItem} ${styles.logoutItem}`}
              >
                <div className={styles.iconWrapper}>
                  <LogOut size={20} />
                </div>
                <span className={styles.itemLabel}>{t('sidebar.logout')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Tab Bar */}
        <div className={styles.tabBar}>
          {mainTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab)}
              className={`${styles.tabButton} ${activeModule === tab.id ? styles.activeTab : ''}`}
            >
              <tab.icon size={22} />
              <span className={styles.tabLabel}>{tab.label}</span>
            </button>
          ))}
          
          <button 
            onClick={() => setIsExpanded(!isExpanded)} 
            className={`${styles.tabButton} ${isExpanded ? styles.activeExpand : ''}`}
          >
            <div className={`${styles.expandIcon} ${isExpanded ? styles.rotated : ''}`}>
              <Plus size={24} />
            </div>
            <span className={styles.tabLabel}>{t('sidebar.sections.support') === 'SOPORTE' ? 'Más' : 'More'}</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default MobileNavbar;
