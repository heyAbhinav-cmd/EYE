import { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

export function Portal({ children }: { children: React.ReactNode }) {
  const el = useRef(document.createElement('div'));

  useEffect(() => {
    const portalRoot = document.body;
    portalRoot.appendChild(el.current);
    return () => {
      portalRoot.removeChild(el.current);
    };
  }, []);

  return ReactDOM.createPortal(children, el.current);
}
