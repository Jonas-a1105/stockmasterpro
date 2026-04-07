import React from 'react';

/**
 * Reusable Input component with consistent branding.
 */
export const Input = React.memo(({
  label,
  error,
  className = '',
  icon: Icon,
  ...props
}) => {
  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {label && (
        <label className="matte-label text-slate-500 ml-1">
          {label}
        </label>
      )}
      <div className="relative group">
        {Icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand group-hover:text-slate-500 transition-colors duration-200">
            <Icon size={18} />
          </div>
        )}
        <input
          className={`
            w-full bg-slate-50 border border-slate-200 rounded-system-input p-2.5 px-3.5 outline-none transition-all duration-200 text-slate-800 text-sm 
            hover:border-brand/40 hover:bg-white ring-brand/0 focus:ring-2 focus:ring-brand/20 focus:bg-white focus:border-brand
            ${Icon ? 'pl-11' : ''}
            ${error ? 'border-red-300 bg-red-50 focus:ring-red-100' : ''}
          `}
          {...props}
        />
      </div>
      {error && (
        <p className="text-[10px] text-red-500 font-medium ml-1 flex items-center gap-1">
          {error}
        </p>
      )}
    </div>
  );
});
