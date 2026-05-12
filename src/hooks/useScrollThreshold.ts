import { useState, useCallback, useRef, useEffect } from 'react';

export const useScrollThreshold = (threshold: number = 100): [boolean, (node: HTMLElement | null) => void] => {
  const [isPassed, setIsPassed] = useState(false);
  const elementRef = useRef<HTMLElement | null>(null);

  const checkScroll = useCallback(() => {
    let currentScroll = 0;

    if (elementRef.current) {
      currentScroll = elementRef.current.scrollTop;

      if (currentScroll === 0) {
        currentScroll = window.scrollY;
      }
    } else {
      currentScroll = window.scrollY;
    }

    setIsPassed(currentScroll > threshold);
  }, [threshold]);

  const setRef = useCallback(
    (node: HTMLElement | null) => {
      if (elementRef.current) {
        elementRef.current.removeEventListener('scroll', checkScroll);
      }

      elementRef.current = node;

      if (node) {
        node.addEventListener('scroll', checkScroll, { passive: true });
        checkScroll();
      }
    },
    [checkScroll]
  );

  useEffect(() => {
    window.addEventListener('scroll', checkScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', checkScroll);
      if (elementRef.current) {
        elementRef.current.removeEventListener('scroll', checkScroll);
      }
    };
  }, [checkScroll]);

  return [isPassed, setRef];
};
