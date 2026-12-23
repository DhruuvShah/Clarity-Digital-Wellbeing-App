import { Lens } from './Lens'
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../lib/utils';

const LIGHT_TITLEBAR = { color: '#ffffff', symbolColor: '#0f172a' };
const DARK_TITLEBAR = { color: '#1e1e20', symbolColor: '#e3e3e3' };

export function ThemeToggle({ className, showLabel }: { className?: string; showLabel?: boolean }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
    window.clarityWindow?.setTitleBarOverlay(isDarkMode ? DARK_TITLEBAR : LIGHT_TITLEBAR);
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;

    if (isDark) {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
      window.clarityWindow?.setTitleBarOverlay(LIGHT_TITLEBAR);
    } else {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
      window.clarityWindow?.setTitleBarOverlay(DARK_TITLEBAR);
    }
  };

  return (
    <button
      onClick={toggleTheme}
      aria-label="Dark mode" role="switch" aria-checked={isDark}
      className={cn(
        'flex items-center justify-center transition-all duration-200 text-text-muted hover:text-text-main hover:bg-surface-hover cursor-pointer border border-border select-none',
        className || 'w-9 h-9 rounded-xl',
      )}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-google-yellow shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-google-blue shrink-0" />
      )}
      {showLabel && (
        <span className="text-xs font-semibold text-text-main">
          Dark mode
        </span>
      )}
      {showLabel && <span className="theme-track" aria-hidden="true">
        <span className="theme-handle"><Lens strength={9}/></span>
      </span>}
    </button>
  );
}
