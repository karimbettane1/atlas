import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

export const Footer: React.FC = () => {
  const { t, tournament } = useApp();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#08121E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div>
            <Link to="/" className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
              {tournament?.name || t.appName}
            </Link>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t.home.heroSubtitle} · {t.common.season} {tournament?.season ?? '2026–2027'}
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <Link to="/results" className="hover:text-[#D4AF37] transition-colors">{t.nav.results}</Link>
            <Link to="/standings" className="hover:text-[#D4AF37] transition-colors">{t.nav.standings}</Link>
            <Link to="/rules" className="hover:text-[#D4AF37] transition-colors">{t.nav.rules}</Link>
            <Link to="/announcements" className="hover:text-[#D4AF37] transition-colors">{t.nav.announcements}</Link>
            <Link to="/admin" className="hover:text-[#D4AF37] transition-colors">{t.nav.admin}</Link>
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © 2026 {tournament?.name || 'ATLAS LEAGUE'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton />
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </footer>
  );
};
