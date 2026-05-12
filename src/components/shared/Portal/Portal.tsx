import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface PortalProps {
  children: React.ReactNode;
  selector?: string;
  activeClass?: string;
}

export const Portal = ({ children, selector = 'body', activeClass = 'active' }: PortalProps) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = document.querySelector(selector);
    if (element && activeClass) {
      element.classList.add(activeClass);
    }
    return () => {
      if (element && activeClass) {
        element.classList.remove(activeClass);
      }
    };
  }, [selector, activeClass]);

  if (typeof document === 'undefined') return null;
  const target = document.querySelector(selector);
  if (!target) return null;
  
  return createPortal(children, target);
};

export default Portal;