import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ThemeSwitcher: React.FC = () => {
  const { theme, toggleTheme, t } = useApp();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-200/80 dark:bg-[#102A43] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/70 hover:border-[#D4AF37]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {theme === 'dark' ? (
        <>
          <Sun className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
          <span>{t.common.lightMode}</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[#102A43]" aria-hidden="true" />
          <span>{t.common.darkMode}</span>
        </>
      )}
    </button>
  );
};
