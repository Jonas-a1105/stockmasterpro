import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Hook to detect if a component or the window has been scrolled past a threshold.
 * Uses a callback ref to handle elements that appear/disappear.
 * 
 * @param {number} threshold - Scroll pixels to trigger the state change
 * @returns {[boolean, function]} - [isPassed, setRef]
 */
export const useScrollThreshold = (threshold = 100) => {
  const [isPassed, setIsPassed] = useState(false);
  const elementRef = useRef(null);

  const checkScroll = useCallback(() => {
    let currentScroll = 0;
    
    if (elementRef.current) {
      // 1. Try local scroll (for desktop or non-overridden mobile)
      currentScroll = elementRef.current.scrollTop;
      
      // 2. If local scroll is 0, check if the parent window is scrolling 
      // (Common in this project's mobile layout where overflow is forced to visible)
      if (currentScroll === 0) {
        currentScroll = window.scrollY;
      }
    } else {
      // Fallback to window scroll if no ref is attached yet
      currentScroll = window.scrollY;
    }

    setIsPassed(currentScroll > threshold);
  }, [threshold]);

  const setRef = useCallback(node => {
    if (elementRef.current) {
      elementRef.current.removeEventListener('scroll', checkScroll);
    }
    
    elementRef.current = node;
    
    if (node) {
      node.addEventListener('scroll', checkScroll, { passive: true });
      checkScroll();
    }
  }, [checkScroll]);

  useEffect(() => {
    // Always listen to window scroll as a fallback/primary on mobile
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
