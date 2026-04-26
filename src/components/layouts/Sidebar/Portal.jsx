import { createPortal } from 'react-dom';

/**
 * Utility component to render children into document.body.
 * Essential for dropdowns, tooltips, and modals to avoid 'overflow: hidden' clipping.
 */
export const Portal = ({ children }) => {
  return createPortal(children, document.body);
};
