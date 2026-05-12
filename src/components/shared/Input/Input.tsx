import React from 'react';
import styles from './Input.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  className?: string;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  action?: React.ReactNode;
  helper?: React.ReactNode;
}

export const Input = React.memo(React.forwardRef(({
  label,
  error,
  className = '',
  icon: Icon,
  action,
  helper,
  ...props
}: InputProps, ref) => {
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
          ref={ref as React.Ref<HTMLInputElement>}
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

export default Input;