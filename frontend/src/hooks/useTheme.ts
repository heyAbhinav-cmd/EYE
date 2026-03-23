import { useState, useEffect } from 'react';

type Theme = 'dark' | 'light';

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('eye_theme') as Theme | null;
    return stored === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem('eye_theme', theme);
  }, [theme]);

  function toggle() {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }

  return { theme, toggle };
}

/** Call once at app init to apply stored theme before first render. */
export function initTheme() {
  const stored = localStorage.getItem('eye_theme') as Theme | null;
  applyTheme(stored === 'light' ? 'light' : 'dark');
}
