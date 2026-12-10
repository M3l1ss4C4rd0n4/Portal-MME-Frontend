'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Theme = 'dark' | 'light';

/**
 * Clave nueva desde dic-2026: el portal arranca en modo claro para todos, sin
 * excepción. La preferencia guardada con la clave anterior ('theme', que podía
 * ser 'dark' o 'system') se ignora a propósito. La misma clave y el mismo valor
 * por defecto los usa el script anti-parpadeo de `app/layout.tsx`.
 */
export const CLAVE_TEMA = 'mme-tema';
const TEMA_POR_DEFECTO: Theme = 'light';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: Theme;
  toggleTheme: () => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function temaGuardado(): Theme {
  try {
    return localStorage.getItem(CLAVE_TEMA) === 'dark' ? 'dark' : TEMA_POR_DEFECTO;
  } catch {
    return TEMA_POR_DEFECTO;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(TEMA_POR_DEFECTO);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    setThemeState(temaGuardado());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    try {
      localStorage.setItem(CLAVE_TEMA, theme);
    } catch {
      /* almacenamiento bloqueado: el tema vale solo para esta visita */
    }
  }, [theme, mounted]);

  const setTheme = (nuevo: Theme) => setThemeState(nuevo);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme: theme, toggleTheme, mounted }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
