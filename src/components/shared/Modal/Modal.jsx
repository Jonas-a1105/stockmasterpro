import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import styles from './Modal.module.css';
import { useTheme } from '@/hooks/useTheme.js';

const maxWidthClasses = {
  'max-w-sm': styles.maxW,
  'max-w-md': styles.maxWMd,
  'max-w-lg': styles.maxWLg,
  'max-w-xl': styles.maxWXl,
  'max-w-2xl': styles.maxW2xl,
  'max-w-3xl': styles.maxW3xl,
  'max-w-6xl': styles.maxW6xl,
  'maxW350': styles.maxW350,
  'maxW600': styles.maxW600,
};

const ANIMATION_DURATION = 0.1; // Snappy system-wide duration


export const Modal = ({
  isOpen,
  onClose,
  children,
  className = '',
  maxWidth = 'max-w-md',
  zIndex = 'z-50',
  theme
}) => {
  const maxWidthClass = maxWidthClasses[maxWidth] || maxWidth;
  const { theme: systemTheme } = useTheme();
  const activeTheme = theme || systemTheme;

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1 }}
          transition={{ duration: ANIMATION_DURATION, ease: "easeOut" }}
          className={`${styles.backdrop} ${className}`}
          style={{ zIndex: typeof zIndex === 'number' ? zIndex : (zIndex.startsWith('z-') ? undefined : zIndex) }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 1, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 1, scale: 0.95, y: 10 }}
            transition={{
              type: "tween",
              duration: ANIMATION_DURATION,
              ease: [0.16, 1, 0.3, 1]
            }}
            className={`${styles.content} ${maxWidthClass} ${className}`}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >

            {React.Children.map(children, child => {
              if (React.isValidElement(child)) {
                return React.cloneElement(child, { theme: activeTheme });
              }
              return child;
            })}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ModalHeader = ({
  title,
  subtitle,
  icon: Icon,
  onClose,
  isSubmitting = false,
  className = '',
  children,
  theme
}) => {
  return (
    <div className={`${styles.header} ${className}`}>
      <div className={styles.headerContent}>
        {Icon && (
          <div className={`${styles.headerIcon} ${isSubmitting ? styles.iconSubmitting : styles.iconBrand}`}>
            {isSubmitting ? <Loader2 className={styles.spinner} size={22} /> : <Icon size={22} />}
          </div>
        )}
        <div>
          <h3 className={styles.title}>{title}</h3>
          {subtitle && (
            typeof subtitle === 'string'
              ? <p className={styles.subtitle}>{subtitle}</p>
              : <div className={styles.subtitle}>{subtitle}</div>
          )}
        </div>
      </div>
      <div className={styles.headerActions}>
        {children}
        {onClose && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className={styles.closeButton}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export const ModalBody = ({ children, className = '' }) => {
  return (
    <div className={`${styles.body} ${className}`}>
      {children}
    </div>
  );
};

export const ModalFooter = ({ children, className = '' }) => {
  return (
    <div className={`${styles.footer} ${className}`}>
      {children}
    </div>
  );
};

Modal.Header = ModalHeader;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;