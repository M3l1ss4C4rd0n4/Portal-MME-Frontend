'use client';

import { useTheme } from '@/providers/ThemeProvider';
import { motion, AnimatePresence } from 'framer-motion';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { MoonIcon as MoonSolid } from '@heroicons/react/24/solid';

/**
 * Un solo botón con la luna: activa o desactiva el modo oscuro.
 * El portal arranca en modo claro (ver ThemeProvider).
 */
export default function ThemeToggle() {
  const { resolvedTheme, toggleTheme, mounted } = useTheme();
  const oscuro = mounted && resolvedTheme === 'dark';

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.92 }}
      onClick={toggleTheme}
      disabled={!mounted}
      role="switch"
      aria-checked={oscuro}
      aria-label="Modo oscuro"
      title={oscuro ? 'Desactivar modo oscuro' : 'Activar modo oscuro'}
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${
        oscuro
          ? 'border-gold bg-gold text-white shadow-lg shadow-gold/30'
          : 'border-theme-primary bg-theme-secondary text-theme-muted hover:border-gold hover:text-gold'
      }`}
    >
      <motion.span
        key={oscuro ? 'on' : 'off'}
        initial={{ rotate: -40, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="inline-flex"
      >
        {oscuro ? <MoonSolid className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
      </motion.span>
    </motion.button>
  );
}

// Simple toggle version
export function SimpleThemeToggle() {
  const { resolvedTheme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <div className="p-2.5 rounded-full">
        <MoonIcon className="w-5 h-5 text-gray-400" />
      </div>
    );
  }

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleTheme}
      className="relative p-2.5 text-theme-muted hover:text-gold transition-all duration-300 rounded-full hover:bg-theme-hover"
      title={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      <AnimatePresence mode="wait">
        {resolvedTheme === 'dark' ? (
          <motion.div
            key="moon"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <MoonIcon className="w-5 h-5" />
          </motion.div>
        ) : (
          <motion.div
            key="sun"
            initial={{ rotate: 90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: -90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <SunIcon className="w-5 h-5" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
