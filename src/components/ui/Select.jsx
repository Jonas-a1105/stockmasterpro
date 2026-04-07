import React, { useState, useRef, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside.js';

/**
 * Premium Dropdown Select Component.
 * Replaces native browser select with a minimalist, highly-polished UI.
 * Supports keyboard accessibility and click-outside closure.
 */
export const Select = React.memo(({ 
  label, 
  error, 
  className = '', 
  icon: Icon,
  options = [],
  value,
  onChange,
  name,
  placeholder = 'Seleccionar...',
  ...props 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [direction, setDirection] = useState('down');
  const containerRef = useRef(null);

  // Close dropdown when clicking outside
  useClickOutside(containerRef, () => setIsOpen(false));

  const toggleDropdown = useCallback(() => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      // Use a larger threshold (300px) to favor drop-up in modal contexts
      setDirection(spaceBelow < 300 ? 'up' : 'down');
    }
    setIsOpen(!isOpen);
  }, [isOpen]);

  const handleSelect = useCallback((optionValue) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: optionValue
        }
      });
    }
    setIsOpen(false);
  }, [onChange, name]);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className={`w-full space-y-1.5 relative ${isOpen ? 'z-[110]' : 'z-10'} ${className}`} ref={containerRef}>
      {label && (
        <label className="matte-label text-slate-500 ml-1 block">
          {label}
        </label>
      )}
      
      <div className="relative">
        <button
          type="button"
          onClick={toggleDropdown}
          className={`
            w-full flex items-center justify-between border rounded-system-input p-3 px-4 outline-none transition-all text-sm group
            ${isOpen ? 'border-brand bg-white ring-2 ring-brand/10 shadow-sm' : 'border-slate-200 hover:border-brand/40 hover:bg-white bg-slate-50'}
            ${error ? 'border-red-300 bg-red-50' : ''}
          `}
        >
          <div className="flex items-center gap-3 truncate">
            {Icon && (
              <div className={`${isOpen ? 'text-brand' : 'text-slate-400 group-hover:text-brand/70'} transition-colors duration-200`}>
                <Icon size={18} />
              </div>
            )}
            <span className={`transition-colors duration-200 ${selectedOption ? 'text-slate-800 font-medium group-hover:text-slate-900' : 'text-slate-400 group-hover:text-slate-500'}`}>
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </div>
          <ChevronDown 
            size={16} 
            className={`text-slate-300 transition-all duration-300 ${isOpen ? 'rotate-180 text-brand' : 'group-hover:text-slate-400'}`} 
          />
        </button>

        {/* Dropdown Menu - Ultra Minimalist with Smart Flip */}
        {isOpen && (
          <div className={`
            absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-system-card z-[100] shadow-lg overflow-hidden animate-dropdown-in
            ${direction === 'up' ? 'bottom-full mb-2 top-auto' : 'top-full mt-1'}
          `}>
            <ul className="max-h-60 overflow-y-auto custom-scrollbar py-1">
              {options.length === 0 ? (
                <li className="px-4 py-3 text-xs text-slate-400 italic text-center">
                  No hay opciones
                </li>
              ) : (
                options.map((opt) => (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className={`
                        w-full flex items-center justify-between px-4 py-2.5 text-sm transition-all duration-200
                        ${value === opt.value ? 'bg-brand/5 text-brand font-bold' : 'text-slate-600 hover:bg-brand/5 hover:text-brand'}
                      `}
                    >
                      <span>{opt.label}</span>
                      {value === opt.value && <Check size={14} className="animate-in zoom-in-50" />}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <p className="text-[10px] text-red-500 font-medium ml-1">
          {error}
        </p>
      )}
    </div>
  );
});
