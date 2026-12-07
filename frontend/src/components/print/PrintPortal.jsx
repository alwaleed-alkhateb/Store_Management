import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/** Renders children into #print-root; while mounted, only this content is printed. */
export default function PrintPortal({ children }) {
  useEffect(() => {
    document.body.classList.add('has-print-portal');
    return () => document.body.classList.remove('has-print-portal');
  }, []);
  return createPortal(children, document.getElementById('print-root'));
}
