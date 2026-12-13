import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarRange,
  Wand2,
  Swords,
  ClipboardCheck,
  Trophy,
  Image,
  Megaphone,
  Settings,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';

export const Sidebar: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const { t, logoutAdmin, adminUser } = useApp();

  const items = [
    { to: '/admin', label: t.admin.nav.overview, icon: LayoutDashboard, end: true },
    { to: '/admin/teams', label: t.admin.nav.teams, icon: Users },
    { to: '/admin/matchdays', label: t.admin.nav.matchdays, icon: CalendarRange },
    { to: '/admin/fixtures', label: t.admin.nav.fixtures, icon: Wand2 },
    { to: '/admin/matches', label: t.admin.nav.matches, icon: Swords },
    { to: '/admin/results', label: t.admin.nav.results, icon: ClipboardCheck },
    { to: '/admin/standings', label: t.admin.nav.standings, icon: Trophy },
    { to: '/admin/posters', label: t.admin.nav.posters, icon: Image },
    { to: '/admin/announcements', label: t.admin.nav.announcements, icon: Megaphone },
    { to: '/admin/settings', label: t.admin.nav.settings, icon: Settings },
  ];

  return (
    <aside className="w-64 shrink-0 bg-white dark:bg-[#08121E] border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800">
        <Link to="/admin" onClick={onNavigate} className="block text-base font-display font-extrabold text-slate-900 dark:text-white">
          ATLAS LEAGUE
        </Link>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
          {adminUser?.email ?? t.admin.portal}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D4AF37]/15 text-[#b58f1a] dark:text-[#D4AF37] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#102A43]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap gap-2">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#102A43] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.common.backToSite}</span>
          </Link>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
