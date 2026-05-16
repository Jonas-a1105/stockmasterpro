import React from 'react';
import { X, Keyboard } from 'lucide-react';
import { Portal } from '@/components/shared/Portal/Portal';
import { SHORTCUTS_LIST } from '../../../hooks/useKeyboardShortcuts';
import styles from './KeyboardShortcutsPanel.module.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsPanel: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <Portal>
      <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
        <div className={styles.panel}>
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <Keyboard size={18} />
              <h3>Atajos de Teclado</h3>
            </div>
            <button className={styles.closeBtn} onClick={onClose}><X size={16} /></button>
          </div>
          <div className={styles.list}>
            {SHORTCUTS_LIST.map((s, i) => (
              <div key={i} className={styles.item}>
                <kbd className={styles.key}>{s.key}</kbd>
                <span className={styles.desc}>{s.description}</span>
              </div>
            ))}
          </div>
          <div className={styles.footer}>
            <span>Presiona <kbd>?</kbd> en cualquier momento para ver esta pantalla</span>
          </div>
        </div>
      </div>
    </Portal>
  );
};
