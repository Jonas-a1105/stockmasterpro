import { useEffect } from 'react';

/**
 * Hook to execute a callback when a click is detected outside of a specific ref.
 * Optimized for dropdowns and popups.
 */
export const useClickOutside = (ref, onOutside) => {
  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onOutside();
      }
    };

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [ref, onOutside]);
};
