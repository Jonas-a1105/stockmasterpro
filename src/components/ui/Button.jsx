import React from 'react';

/**
 * Reusable Button component for consistent styling.
 * @param {'primary' | 'secondary' | 'danger'} variant - styling variant.
 * @param {'sm' | 'md' | 'lg'} size - button size.
 */
export const Button = React.memo(({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconClassName = '',
  isLoading = false, // Destructure to filter out
  ...props
}) => {
  const variants = {
    primary: 'bg-[#00c07f] hover:bg-[#00a86f] text-white shadow-sm',
    secondary: 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm',
    danger: 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 shadow-sm',
    ghost: 'hover:bg-slate-100 text-slate-500'
  };

  const sizes = {
    sm: `${children ? 'px-3' : 'p-1.5'} py-1.5 text-xs`,
    md: `${children ? 'px-5' : 'p-2.5'} py-2.5 text-sm`,
    lg: `${children ? 'px-6' : 'p-3.5'} py-3 text-base`
  };

  const baseStyles = 'font-semibold transition-all flex items-center justify-center gap-2 active:scale-95';
  const customStyles = {
    fontFamily: 'var(--font-display)',
    borderRadius: 'var(--radius-system-button)'
  };

  return (
    <button
      style={customStyles}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className} ${isLoading ? 'opacity-70 cursor-wait' : ''}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : Icon && (
        <Icon size={size === 'sm' ? 14 : 18} className={iconClassName} />
      )}
      {children}
    </button>
  );
});
