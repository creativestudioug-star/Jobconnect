import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'icon' | 'button' | 'menu-row';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'icon',
  className = '',
}) => {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  if (variant === 'menu-row') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg type-nav text-slate-700 hover:bg-[#F3F6F8] dark:text-slate-200 dark:hover:bg-[#12263B] transition-colors ${className}`}
      >
        <span className="inline-flex items-center gap-2.5 font-semibold">
          {isDark ? (
            <Sun className="w-4 h-4 text-[#00E879]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[#00182D]" aria-hidden="true" />
          )}
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </span>
        <span
          className={`inline-flex items-center w-10 h-5 rounded-full p-0.5 transition-colors ${
            isDark ? 'bg-[#00E879] justify-end' : 'bg-slate-300 justify-start'
          }`}
          aria-hidden="true"
        >
          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
        </span>
      </button>
    );
  }

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#00182D] dark:border-[#28425E] dark:bg-[#0D1E30] dark:hover:bg-[#12263B] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${className}`}
      >
        {isDark ? (
          <Sun className="w-4 h-4 text-[#00E879]" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-[#00182D]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
      className={`min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-[#00182D] hover:bg-[#EAF0F4] dark:border-[#28425E] dark:bg-[#0D1E30] dark:text-[#00E879] dark:hover:bg-[#12263B] transition-colors shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
};
