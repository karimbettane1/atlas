import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { useApp } from '../context/AppContext';

export const AdminLayout: React.FC = () => {
  const { t } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1727] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-screen sticky top-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10 h-full">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </div>
          <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-white/95 dark:bg-[#08121E]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <span className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
            ATLAS LEAGUE · {t.admin.portal}
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200"
            aria-label="Toggle admin menu"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
