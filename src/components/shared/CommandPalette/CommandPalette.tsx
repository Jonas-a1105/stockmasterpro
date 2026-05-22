import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Compass, BarChart3, ClipboardList, PackagePlus, SunMoon,
  Search, ArrowRight, Loader2, X, Terminal,
  Boxes, Users, ShoppingCart, Settings, FileText,
  DollarSign, Truck, Receipt
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Portal } from '@/components/shared/Portal/Portal';
import { useStore } from '@/store/useStore';
import styles from './CommandPalette.module.css';

interface Command {
  id: string;
  label: string;
  icon: React.ReactNode;
  iconColor: string;
  shortcut?: string;
  section: 'quick' | 'nav' | 'module';
  action: () => void;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<Props> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const openModal = useStore(state => (state as any).openModal);

  // Build commands list
  const buildCommands = useCallback((): Command[] => {
    const nav = (path: string) => { navigate(path); onClose(); };

    const quickCommands: Command[] = [
      {
        id: 'vista-general',
        label: 'Ir a Vista General',
        icon: <Compass size={16} />,
        iconColor: '#F59E0B',
        shortcut: 'G',
        section: 'quick',
        action: () => nav('/'),
      },
      {
        id: 'vista-reportes',
        label: 'Ir a Analíticas y Reportes',
        icon: <BarChart3 size={16} />,
        iconColor: '#6366F1',
        shortcut: 'R',
        section: 'quick',
        action: () => nav('/reports'),
      },
      {
        id: 'vista-auditoria',
        label: 'Ir a Auditoría',
        icon: <ClipboardList size={16} />,
        iconColor: '#10B981',
        shortcut: 'A',
        section: 'quick',
        action: () => nav('/audit'),
      },
      {
        id: 'nuevo-producto',
        label: 'Abastecer Nuevo Producto',
        icon: <PackagePlus size={16} />,
        iconColor: '#F59E0B',
        shortcut: 'P',
        section: 'quick',
        action: () => {
          onClose();
          if (openModal) {
            openModal('form', null, 'create');
          } else {
            navigate('/inventory');
          }
        },
      },
      {
        id: 'toggle-dark',
        label: 'Alternar Modo Oscuro',
        icon: <SunMoon size={16} />,
        iconColor: '#F59E0B',
        shortcut: 'D',
        section: 'quick',
        action: () => {
          onClose();
          const currentTheme = useStore.getState().systemSettings?.theme || 'light';
          const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
          const updateSettingsFn = useStore.getState().updateSettings as any;
          if (updateSettingsFn) updateSettingsFn({ theme: nextTheme });
        },
      },
    ];

    const navCommands: Command[] = [
      { id: 'nav-inventory', label: 'Inventario General', icon: <Boxes size={16} />, iconColor: '#F59E0B', section: 'nav', action: () => nav('/inventory') },
      { id: 'nav-clients', label: 'Gestionar Clientes', icon: <Users size={16} />, iconColor: '#6366F1', section: 'nav', action: () => nav('/clients') },
      { id: 'nav-sales', label: 'Ventas y POS', icon: <ShoppingCart size={16} />, iconColor: '#10B981', section: 'nav', action: () => nav('/sales') },
      { id: 'nav-purchases', label: 'Compras', icon: <Truck size={16} />, iconColor: '#8B5CF6', section: 'nav', action: () => nav('/purchases') },
      { id: 'nav-expenses', label: 'Gastos', icon: <Receipt size={16} />, iconColor: '#EF4444', section: 'nav', action: () => nav('/expenses') },
      { id: 'nav-salary', label: 'Salarios y Nómina', icon: <DollarSign size={16} />, iconColor: '#10B981', section: 'nav', action: () => nav('/salary') },
      { id: 'nav-settings', label: 'Ajustes del Sistema', icon: <Settings size={16} />, iconColor: '#6B7280', section: 'nav', action: () => nav('/settings') },
      { id: 'nav-reports', label: 'Reporte de Rentabilidad', icon: <FileText size={16} />, iconColor: '#F59E0B', section: 'nav', action: () => nav('/reports') },
    ];

    return [...quickCommands, ...navCommands];
  }, [navigate, onClose, openModal]);

  const allCommands = buildCommands();

  const filteredCommands = query.length === 0
    ? allCommands
    : allCommands.filter(cmd =>
        cmd.label.toLowerCase().includes(query.toLowerCase())
      );

  const quickCommands = filteredCommands.filter(c => c.section === 'quick');
  const otherCommands = filteredCommands.filter(c => c.section !== 'quick');

  // Reset on open/close
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
      return;
    }
    setTimeout(() => inputRef.current?.focus(), 80);
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(s => Math.min(s + 1, filteredCommands.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(s => Math.max(s - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filteredCommands[selectedIndex]?.action();
    } else if (e.key === 'Escape') {
      onClose();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && document.activeElement === inputRef.current) {
      // Let the input handle normal typing
    }
  };

  // Single-letter shortcuts when palette is open but input is NOT focused
  useEffect(() => {
    if (!isOpen) return;

    const handleSingleKey = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;

      const key = e.key.toLowerCase();
      const shortcutMap: Record<string, string> = {
        'g': 'vista-general',
        'r': 'vista-reportes',
        'a': 'vista-auditoria',
        'p': 'nuevo-producto',
        'd': 'toggle-dark',
      };

      const targetId = shortcutMap[key];
      if (targetId) {
        e.preventDefault();
        const cmd = allCommands.find(c => c.id === targetId);
        if (cmd) {
          cmd.action();
        }
      }
    };

    window.addEventListener('keydown', handleSingleKey);
    return () => window.removeEventListener('keydown', handleSingleKey);
  }, [isOpen, allCommands]);

  // Scroll selected into view
  useEffect(() => {
    const item = listRef.current?.children[selectedIndex] as HTMLElement;
    item?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedIndex]);

  // Find global index for the filtered list
  const getGlobalIndex = (cmd: Command): number => {
    return filteredCommands.findIndex(c => c.id === cmd.id);
  };

  if (!isOpen) return null;

  const renderCommandItem = (cmd: Command) => {
    const idx = getGlobalIndex(cmd);
    const isSelected = idx === selectedIndex;

    return (
      <button
        key={cmd.id}
        className={`${styles.commandItem} ${isSelected ? styles.commandItemSelected : ''}`}
        onClick={cmd.action}
        onMouseEnter={() => setSelectedIndex(idx)}
      >
        <div className={styles.commandIcon} style={{ color: cmd.iconColor }}>
          {cmd.icon}
        </div>
        <span className={styles.commandLabel}>{cmd.label}</span>
        <div className={styles.commandMeta}>
          {cmd.shortcut && (
            <kbd className={styles.shortcut}>{cmd.shortcut}</kbd>
          )}
          <ArrowRight size={14} className={styles.chevron} />
        </div>
      </button>
    );
  };

  return (
    <Portal>
      <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
        <div className={styles.palette}>
          {/* Header con buscador */}
          <div className={styles.searchHeader}>
            <Terminal size={16} className={styles.terminalIcon} />
            <input
              ref={inputRef}
              className={styles.searchInput}
              type="text"
              placeholder="Escribe un comando o busca un módulo..."
              value={query}
              onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
              onKeyDown={handleKeyDown}
            />
          </div>

          {/* Lista de comandos */}
          <div className={styles.commandList} ref={listRef}>
            {filteredCommands.length === 0 && (
              <div className={styles.emptyState}>
                <Search size={24} />
                <span>No se encontraron resultados para "{query}"</span>
              </div>
            )}

            {/* Sección Comandos Rápidos */}
            {quickCommands.length > 0 && (
              <div className={styles.section}>
                <p className={styles.sectionLabel}>Comandos Rápidos</p>
                {quickCommands.map(renderCommandItem)}
              </div>
            )}

            {/* Sección Navegación */}
            {otherCommands.length > 0 && (
              <div className={styles.section}>
                <p className={styles.sectionLabel}>Navegación y Módulos</p>
                {otherCommands.map(renderCommandItem)}
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
