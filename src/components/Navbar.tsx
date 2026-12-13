import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

export const Navbar: React.FC = () => {
  const { t, tournament } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryLinks = [
    { to: '/', label: t.nav.home },
    { to: '/standings', label: t.nav.standings },
    { to: '/matches', label: t.nav.matches },
    { to: '/teams', label: t.nav.teams },
    { to: '/statistics', label: t.nav.statistics },
  ];

  const allMobileLinks = [
    ...primaryLinks,
    { to: '/results', label: t.nav.results },
    { to: '/rules', label: t.nav.rules },
    { to: '/announcements', label: t.nav.announcements },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B1727]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="text-lg font-display font-extrabold tracking-tight text-slate-900 dark:text-white hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
        >
          {tournament?.name || t.appName}
        </Link>

        {/* Zone 2: 5 single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          {primaryLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#D4AF37] text-slate-950 dark:text-white font-semibold'
                    : 'border-transparent hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/admin"
            className="hidden lg:inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold bg-[#D4AF37] text-[#0B1727] hover:bg-[#e1be4c] transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.admin}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#102A43] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1727] px-4 py-4 space-y-4">
          <nav className="grid grid-cols-2 gap-2">
            {allMobileLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#D4AF37]/15 text-[#D4AF37] font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#102A43]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <LanguageSwitcher />
            <ThemeSwitcher />
            <PWAInstallButton />
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#D4AF37] text-[#0B1727]"
            >
              {t.nav.admin}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
