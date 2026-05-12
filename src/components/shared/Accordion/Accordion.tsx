import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import styles from './Accordion.module.css';

interface AccordionProps {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  children: React.ReactNode;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  hasError?: boolean;
}

export const Accordion = React.memo(
  ({ id, label, icon: Icon, children, isExpanded, onToggle, hasError }: AccordionProps) => {
    const { t } = useTranslation('common');
    return (
      <div className={`${styles.accordionContainer} ${hasError ? styles.hasError : ''} ${isExpanded ? styles.isExpanded : styles.isCollapsed}`}>
        <button
          type="button"
          onClick={() => onToggle(id)}
          className={`${styles.accordionButton} ${isExpanded ? styles.isExpanded : ''}`}
        >
          <div className={styles.accordionHeaderLeft}>
            <div className={`${styles.accordionIconWrapper} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default}`}>
              <Icon size={18} />
            </div>
            <span className={`${styles.accordionLabel} ${hasError ? styles.error : isExpanded ? styles.expanded : styles.default}`}>
              {label}
              {hasError && <span className={styles.errorBadge}>{t('modals.generic.error')}</span>}
            </span>
          </div>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${styles.accordionChevron} ${isExpanded ? styles.accordionChevronExpanded : ''}`}>
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.1, ease: "ease" }}
            >
              <div className={styles.accordionContent}>
                {children}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

export default Accordion;