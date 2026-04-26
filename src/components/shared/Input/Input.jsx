import React from 'react';
import styles from './Input.module.css';

/**
 * Reusable Input component with consistent branding.
 */
export const Input = React.memo(React.forwardRef(({
  label,
  error,
  className = '',
  icon: Icon,
  action,
  helper,
  ...props
}, ref) => {
  return (
    <div className={`${styles.wrapper} ${className}`}>
      {label && <label className={styles.label}>{label}</label>}
      <div className={styles.inputWrapper}>
        {Icon && (
          <span className={styles.iconWrapper}>
            <Icon size={18} />
          </span>
        )}
        <input
          ref={ref}
          className={`${styles.input} ${Icon ? styles.hasIcon : ''} ${action ? styles.hasAction : ''} ${error ? styles.error : ''}`}
          {...props}
        />
        {action && <div className={styles.actionWrapper}>{action}</div>}
      </div>
      {error ? (
        <div className={styles.errorText}>{error}</div>
      ) : helper && (
        <div className={styles.helperText}>{helper}</div>
      )}
    </div>
  );
}));