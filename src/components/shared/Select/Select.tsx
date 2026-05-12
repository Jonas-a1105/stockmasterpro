import React, { useState, useRef, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useClickOutside } from '@/hooks/useClickOutside';
import styles from './Select.module.css';

interface Option {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  error?: string;
  className?: string;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  options?: Option[];
  value?: string;
  onChange?: (e: { target: { name?: string; value: string } }) => void;
  name?: string;
  placeholder?: string;
}

export const Select = React.memo(React.forwardRef(({
  label,
  error,
  className = '',
  icon: Icon,
  options = [],
  value,
  onChange,
  name,
  placeholder = 'Seleccionar...',
}: SelectProps, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [direction, setDirection] = useState('down');
  const containerRef = useRef<HTMLDivElement>(null);

  useClickOutside(containerRef, () => setIsOpen(false));

  const toggleDropdown = useCallback(() => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setDirection(spaceBelow < 300 ? 'up' : 'down');
    }
    setIsOpen(!isOpen);
  }, [isOpen]);

  const handleSelect = useCallback((optionValue: string) => {
    if (onChange) {
      onChange({ target: { name, value: optionValue } });
    }
    setIsOpen(false);
  }, [onChange, name]);

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div
      className={`${styles.wrapper} ${isOpen ? styles.open : ''} ${className}`}
      ref={(node) => {
        (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }}
    >
      {label && <label className={styles.label}>{label}</label>}

      <div className={styles.triggerWrapper}>
        <button
          type="button"
          onClick={toggleDropdown}
          className={`${styles.trigger} ${isOpen ? styles.triggerOpen : ''} ${error ? styles.error : ''}`}
        >
          <div className={styles.triggerContent}>
            {Icon && (
              <span className={`${styles.icon} ${isOpen ? styles.iconOpen : ''}`}>
                <Icon size={18} />
              </span>
            )}
            <span className={selectedOption ? styles.selectedText : styles.placeholderText}>
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
          />
        </button>

        {isOpen && (
          <div className={`${styles.dropdown} ${direction === 'up' ? styles.dropdownUp : ''}`}>
            <ul className={styles.dropdownList}>
              {options.length === 0 ? (
                <li className={styles.noOptions}>No hay opciones</li>
              ) : (
                options.map((opt) => (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className={`${styles.option} ${value === opt.value ? styles.optionSelected : ''}`}
                    >
                      <span>{opt.label}</span>
                      {value === opt.value && <Check size={14} className={styles.checkIcon} />}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      {error && <p className={styles.errorText}>{error}</p>}
    </div>
  );
}));

export default Select;