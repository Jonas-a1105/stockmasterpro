import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import styles from './Modal.module.css';
import { useTheme } from '@/hooks/useTheme';

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  children?: React.ReactNode;
  className?: string;
  maxWidth?: string;
  zIndex?: string | number;
  theme?: string;
}

interface ModalHeaderProps {
  title?: string;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  onClose?: () => void;
  isSubmitting?: boolean;
  className?: string;
  children?: React.ReactNode;
  theme?: string;
}

interface ModalBodyProps {
  children?: React.ReactNode;
  className?: string;
}

interface ModalFooterProps {
  children?: React.ReactNode;
  className?: string;
}

const maxWidthClasses: Record<string, string> = {
  'max-w-sm': styles.maxW,
  'max-w-md': styles.maxWMd,
  'max-w-lg': styles.maxWLg,
  'max-w-xl': styles.maxWXl,
  'max-w-2xl': styles.maxW2xl,
  'max-w-3xl': styles.maxW3xl,
  'max-w-4xl': styles.maxW4xl,
  'max-w-5xl': styles.maxW5xl,
  'max-w-6xl': styles.maxW6xl,
  'maxW350': styles.maxW350,
  'maxW600': styles.maxW600,
};

const ANIMATION_DURATION = 0.15;

export const Modal: React.FC<ModalProps> & {
  Header: React.FC<ModalHeaderProps>;
  Body: React.FC<ModalBodyProps>;
  Footer: React.FC<ModalFooterProps>;
} = ({
  isOpen,
  onClose,
  children,
  className = '',
  maxWidth = 'max-w-md',
  zIndex = 'z-50',
}) => {
  const maxWidthClass = maxWidthClasses[maxWidth] || maxWidth;
  const { theme: systemTheme } = useTheme();
  const activeTheme = systemTheme;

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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: ANIMATION_DURATION, ease: "easeOut" }}
          className={styles.backdrop}
          style={{ '--z-index': typeof zIndex === 'number' ? zIndex : zIndex.startsWith('z-') ? undefined : zIndex } as any}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{
              duration: 0.15,
              ease: [0.23, 1, 0.32, 1]
            }}
            className={`${styles.content} ${maxWidthClass} ${className}`}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {React.Children.map(children, child => {
              if (React.isValidElement(child)) {
                return React.cloneElement(child as React.ReactElement<{ theme?: string }>, { theme: activeTheme });
              }
              return child;
            })}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

const ModalHeader: React.FC<ModalHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  onClose,
  isSubmitting = false,
  className = '',
  children,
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

const ModalBody: React.FC<ModalBodyProps> = ({ children, className = '' }) => {
  return (
    <div className={`${styles.body} ${className}`}>
      {children}
    </div>
  );
};

const ModalFooter: React.FC<ModalFooterProps> = ({ children, className = '' }) => {
  return (
    <div className={`${styles.footer} ${className}`}>
      {children}
    </div>
  );
};

Modal.Header = ModalHeader;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;

export default Modal;