import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Compass, Boxes, Plus, ShoppingCart, BarChart3,
  X
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import styles from './MobileNavbar.module.css';

const MobileNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const activeModule = useStore(state => state.activeModule);
  const setActiveModule = useStore(state => state.setActiveModule);
  const openModal = useStore(state => (state as any).openModal);

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  /* Close panel on route change */
  useEffect(() => {
    setIsPanelOpen(false);
  }, [location.pathname]);

  /* Lock body scroll when panel open */
  useEffect(() => {
    document.body.style.overflow = isPanelOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isPanelOpen]);

  const handleNavigate = useCallback((id: string, path: string) => {
    setActiveModule(id);
    navigate(path);
    setIsPanelOpen(false);
  }, [navigate, setActiveModule]);

  const handleNewProduct = useCallback(() => {
    setIsPanelOpen(false);
    (window as any).playFeedback?.('success');
    if (openModal) {
      openModal('form', null, 'create');
    } else {
      navigate('/inventory');
    }
  }, [navigate, openModal]);

  const currentPath = location.pathname.substring(1) || 'dashboard';
  const currentModule = currentPath.split('/')[0] || 'dashboard';

  const navItems = [
    { id: 'dashboard', label: 'Inicio', icon: Compass, path: '/' },
    { id: 'inventory', label: 'Inventario', icon: Boxes, path: '/inventory' },
    { id: 'sales', label: 'Ventas', icon: ShoppingCart, path: '/sales' },
    { id: 'reports', label: 'Reportes', icon: BarChart3, path: '/reports' },
  ];

  return (
    <>
      {/* ─── Backdrop ─── */}
      {isPanelOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setIsPanelOpen(false)}
        />
      )}

      {/* ─── Slide-Up Panel (Más) ─── */}
      <div className={`${styles.panel} ${isPanelOpen ? styles.panelOpen : ''}`}>
        <div className={styles.dragHandle}>
          <div className={styles.dragBar} />
        </div>

        <div className={styles.panelHeader}>
          <h3 className={styles.panelTitle}>Más módulos</h3>
          <button
            className={styles.panelClose}
            onClick={() => setIsPanelOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.panelGrid}>
          {[
            { id: 'clients', label: 'Clientes', icon: '👥', path: '/clients' },
            { id: 'purchases', label: 'Compras', icon: '🚚', path: '/purchases' },
            { id: 'expenses', label: 'Gastos', icon: '🧾', path: '/expenses' },
            { id: 'audit', label: 'Auditoría', icon: '🛡️', path: '/audit' },
            { id: 'suppliers', label: 'Proveedores', icon: '🏭', path: '/suppliers' },
            { id: 'cash', label: 'Caja', icon: '💵', path: '/cash' },
            { id: 'salary', label: 'Salarios', icon: '💰', path: '/salary' },
            { id: 'debts', label: 'Deudas', icon: '🛍️', path: '/debts' },
            { id: 'settings', label: 'Ajustes', icon: '⚙️', path: '/settings' },
          ].map((item) => {
            const isActive = currentModule === item.id;
            return (
              <button
                key={item.id}
                className={`${styles.panelItem} ${isActive ? styles.panelItemActive : ''}`}
                onClick={() => handleNavigate(item.id, item.path)}
              >
                <span className={styles.panelItemEmoji}>{item.icon}</span>
                <span className={styles.panelItemLabel}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── Fixed Bottom Navigation Bar ─── */}
      <nav className={styles.bottomBar}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentModule === item.id;
          return (
            <button
              key={item.id}
              className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
              onClick={() => {
                (window as any).playFeedback?.('click');
                handleNavigate(item.id, item.path);
              }}
            >
              <div className={`${styles.navIconWrap} ${isActive ? styles.navIconWrapActive : ''}`}>
                <Icon size={20} />
              </div>
              <span className={styles.navLabel}>{item.label}</span>
            </button>
          );
        })}

        {/* Central FAB - Nuevo Producto */}
        <button
          className={styles.fabBtn}
          onClick={() => {
            (window as any).playFeedback?.('success');
            handleNewProduct();
          }}
        >
          <div className={styles.fabInner}>
            <Plus size={24} strokeWidth={2.5} />
          </div>
          <span className={styles.fabLabel}>Crear</span>
        </button>
      </nav>
    </>
  );
};

export default MobileNavbar;
