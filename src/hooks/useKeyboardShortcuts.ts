import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface KeyboardShortcutsOptions {
  onOpenCommandPalette?: () => void;
  onOpenShortcutsPanel?: () => void;
  onCloseModal?: () => void;
  onNewSale?: () => void;
  onOpenCash?: () => void;
  onRefresh?: () => void;
}

const ROUTES: Record<string, string> = {
  F2: '/sales',
  F9: '/reports',
};

export function useKeyboardShortcuts(options: KeyboardShortcutsOptions = {}) {
  const navigate = useNavigate();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Skip if user is typing in input/textarea/select
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      // Ctrl+K → Command Palette (always)
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        options.onOpenCommandPalette?.();
        return;
      }

      // ? → Shortcuts panel (only outside inputs)
      if (!isInput && e.key === '?' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        options.onOpenShortcutsPanel?.();
        return;
      }

      // Escape → close modal
      if (e.key === 'Escape') {
        options.onCloseModal?.();
        return;
      }

      if (isInput) return; // Don't fire F-key shortcuts while typing

      // F2 → Nueva Venta
      if (e.key === 'F2') {
        e.preventDefault();
        options.onNewSale?.();
        navigate('/sales');
        return;
      }

      // F3 → focus search (trigger click on search input)
      if (e.key === 'F3') {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[placeholder*="Buscar"], input[placeholder*="buscar"], input[type="search"]'
        );
        searchInput?.focus();
        return;
      }

      // F4 → Open/Close Caja
      if (e.key === 'F4') {
        e.preventDefault();
        options.onOpenCash?.();
        return;
      }

      // F5 → Refresh
      if (e.key === 'F5') {
        e.preventDefault();
        options.onRefresh?.();
        return;
      }

      // F9 → Reports
      if (e.key === 'F9') {
        e.preventDefault();
        navigate('/reports');
        return;
      }
    },
    [navigate, options]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export const SHORTCUTS_LIST = [
  { key: 'Ctrl+K', description: 'Abrir buscador global (Command Palette)' },
  { key: 'F2', description: 'Ir a Nueva Venta' },
  { key: 'F3', description: 'Enfocar buscador del módulo actual' },
  { key: 'F4', description: 'Abrir/cerrar control de Caja' },
  { key: 'F5', description: 'Refrescar datos del módulo actual' },
  { key: 'F9', description: 'Ir a Reportes' },
  { key: '?', description: 'Ver todos los atajos de teclado' },
  { key: 'Esc', description: 'Cerrar modal o diálogo activo' },
];
