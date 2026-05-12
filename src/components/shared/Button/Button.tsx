import React from 'react';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'warning' | 'dark' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  isLoading?: boolean;
  fullWidth?: boolean;
}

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
}: ButtonProps) => {
  const variantStyles: Record<ButtonVariant, string> = {
    primary: styles.primary,
    secondary: styles.secondary,
    danger: styles.danger,
    ghost: styles.ghost,
    warning: styles.warning || styles.secondary,
    dark: styles.dark || styles.secondary,
    outline: styles.outline || styles.secondary,
  };

  const sizeStyles: Record<ButtonSize, string> = {
    sm: styles.sm,
    md: styles.md,
    lg: styles.lg,
    icon: styles.icon || styles.sm,
  };

  return (
    <button
      className={`${styles.base} ${variantStyles[variant] || styles.primary} ${sizeStyles[size] || styles.md} ${className} ${isLoading ? styles.loading : ''} ${fullWidth ? styles.fullWidth : ''}`}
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

export default Button;