import React from 'react';
import styles from './Button.module.css';

/**
 * Reusable Button component for consistent styling.
 * @param {'primary' | 'secondary' | 'danger' | 'ghost'} variant - styling variant.
 * @param {'sm' | 'md' | 'lg'} size - button size.
 */
export const Button = React.memo(({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconClassName = '',
  isLoading = false,
  fullWidth = false,
  ...props
}) => {
  const variantStyles = {
    primary: styles.primary,
    secondary: styles.secondary,
    danger: styles.danger,
    ghost: styles.ghost
  };

  const sizeStyles = {
    sm: styles.sm,
    md: styles.md,
    lg: styles.lg
  };

  return (
    <button
      className={`${styles.base} ${variantStyles[variant]} ${sizeStyles[size]} ${className} ${isLoading ? styles.loading : ''} ${fullWidth ? styles.fullWidth : ''}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <span className={styles.spinner} />
      ) : Icon && (
        <Icon size={size === 'sm' ? 14 : 18} className={iconClassName} />
      )}
      {children}
    </button>
  );
});