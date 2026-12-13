import React from 'react';
import { Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Language } from '../types';

const LANG_OPTIONS: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'AR' },
];

export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useApp();

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/80 dark:bg-[#102A43] border border-slate-300 dark:border-slate-700/70" role="group" aria-label="Language selector">
      <Languages className="w-3.5 h-3.5 mx-1.5 text-slate-500 dark:text-[#D4AF37] shrink-0" aria-hidden="true" />
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLanguage(opt.code)}
          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            language === opt.code
              ? 'bg-[#D4AF37] text-[#0B1727]'
              : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
