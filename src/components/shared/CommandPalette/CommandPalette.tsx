import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Package, Users, BarChart2, ShoppingCart, Settings, ArrowRight, Loader2, Hash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Portal } from '@/components/shared/Portal/Portal';
import styles from './CommandPalette.module.css';

interface Action {
  type: 'nav' | 'product' | 'client';
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  action: () => void;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ACTIONS = [
  { label: 'Nueva Venta', icon: <ShoppingCart size={16} />, path: '/sales' },
  { label: 'Inventario', icon: <Package size={16} />, path: '/inventory' },
  { label: 'Clientes', icon: <Users size={16} />, path: '/clients' },
  { label: 'Reportes', icon: <BarChart2 size={16} />, path: '/reports' },
  { label: 'Configuración', icon: <Settings size={16} />, path: '/settings' },
];

export const CommandPalette: React.FC<Props> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [actions, setActions] = useState<Action[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Build nav actions always
  const buildActions = useCallback(async (q: string) => {
    const nav: Action[] = NAV_ACTIONS
      .filter(a => !q || a.label.toLowerCase().includes(q.toLowerCase()))
      .map(a => ({
        type: 'nav' as const,
        label: a.label,
        icon: a.icon,
        action: () => { navigate(a.path); onClose(); },
      }));

    if (!q || q.length < 2) return [...nav];

    setLoading(true);
    try {
      const [prodRes, clientRes] = await Promise.all([
        fetch(`/api/products?search=${encodeURIComponent(q)}&limit=5`),
        fetch(`/api/clients?search=${encodeURIComponent(q)}&limit=5`),
      ]);
      const prodData = await prodRes.json();
      const clientData = await clientRes.json();

      const products: Action[] = (prodData.data || []).map((p: any) => ({
        type: 'product' as const,
        label: p.nombre,
        sublabel: `SKU: ${p.sku} | $${Number(p.precio).toFixed(2)} | Stock: ${p.stock}`,
        icon: <Package size={16} />,
        action: () => { navigate('/inventory'); onClose(); },
      }));

      const clients: Action[] = (clientData.data || clientData || []).map((c: any) => ({
        type: 'client' as const,
        label: c.nombre,
        sublabel: `RIF: ${c.rif} | ${c.email || c.telefono || ''}`,
        icon: <Users size={16} />,
        action: () => { navigate('/clients'); onClose(); },
      }));

      return [...nav, ...products, ...clients];
    } catch {
      return [...nav];
    } finally {
      setLoading(false);
    }
  }, [navigate, onClose]);

  useEffect(() => {
    if (!isOpen) { setQuery(''); setSelected(0); return; }
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const result = await buildActions(query);
      setActions(result);
      setSelected(0);
    }, 150);
    return () => clearTimeout(timer);
  }, [query, buildActions]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected(s => Math.min(s + 1, actions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected(s => Math.max(s - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      actions[selected]?.action();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Scroll selected item into view
  useEffect(() => {
    const item = listRef.current?.children[selected] as HTMLElement;
    item?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  if (!isOpen) return null;

  const typeLabel: Record<string, string> = { nav: 'Navegar', product: 'Producto', client: 'Cliente' };
  const typeColor: Record<string, string> = { nav: '#818cf8', product: '#34d399', client: '#fb923c' };

  return (
    <Portal>
      <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
        <div className={styles.palette}>
          {/* Search Input */}
          <div className={styles.searchBar}>
            {loading ? <Loader2 size={18} className={styles.spin} /> : <Search size={18} />}
            <input
              ref={inputRef}
              className={styles.input}
              type="text"
              placeholder="Buscar módulos, productos, clientes..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <kbd className={styles.kbd}>ESC</kbd>
          </div>

          {/* Results */}
          <div className={styles.list} ref={listRef}>
            {actions.length === 0 && !loading && (
              <div className={styles.empty}>
                <Hash size={28} />
                <span>Sin resultados para "{query}"</span>
              </div>
            )}
            {actions.map((action, idx) => (
              <div
                key={idx}
                className={`${styles.item} ${idx === selected ? styles.selected : ''}`}
                onClick={action.action}
                onMouseEnter={() => setSelected(idx)}
              >
                <div className={styles.itemIcon} style={{ color: typeColor[action.type] }}>
                  {action.icon}
                </div>
                <div className={styles.itemContent}>
                  <span className={styles.itemLabel}>{action.label}</span>
                  {action.sublabel && <span className={styles.itemSub}>{action.sublabel}</span>}
                </div>
                <div className={styles.itemMeta}>
                  <span className={styles.itemType} style={{ color: typeColor[action.type] }}>
                    {typeLabel[action.type]}
                  </span>
                  <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>

          {/* Footer hints */}
          <div className={styles.footer}>
            <span><kbd>↑↓</kbd> navegar</span>
            <span><kbd>↵</kbd> seleccionar</span>
            <span><kbd>Esc</kbd> cerrar</span>
          </div>
        </div>
      </div>
    </Portal>
  );
};
