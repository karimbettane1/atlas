import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { en, TranslationDict } from '../locales/en';
import { fr } from '../locales/fr';
import { ar } from '../locales/ar';
import { AdminUser, Language, Theme, Tournament } from '../types';
import { api } from '../services/api';
import { auth, logOut } from '../lib/firebase';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDict;
  isRtl: boolean;
  theme: Theme;
  toggleTheme: () => void;
  tournament: Tournament | null;
  refreshTournament: () => Promise<void>;
  adminUser: AdminUser | null;
  authReady: boolean;
  setAdminSession: (user: AdminUser | null) => void;
  logoutAdmin: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const DICTIONARIES: Record<Language, TranslationDict> = { en, fr, ar };

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('atlas_language');
    return saved === 'fr' || saved === 'ar' || saved === 'en' ? saved : 'en';
  });

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('atlas_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isRtl = language === 'ar';

  useEffect(() => {
    localStorage.setItem('atlas_language', language);
    document.documentElement.lang = language;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [language, isRtl]);

  useEffect(() => {
    localStorage.setItem('atlas_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAdminUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const res = await api.get<{ user: AdminUser }>('/user');
        setAdminUser(res.data.user);
      } catch {
        setAdminUser(null);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const refreshTournament = useCallback(async () => {
    try {
      const listRes = await api.get<Tournament[]>('/tournaments');
      if (listRes.data.length > 0) {
        const detailRes = await api.get<Tournament>(`/tournaments/${listRes.data[0].id}`);
        setTournament(detailRes.data);
      }
    } catch {
      // Handled gracefully when offline or server restarting
    }
  }, []);

  useEffect(() => {
    refreshTournament();
  }, [refreshTournament]);

  const setAdminSession = useCallback((user: AdminUser | null) => {
    setAdminUser(user);
  }, []);

  const logoutAdmin = useCallback(async () => {
    try {
      await logOut();
    } catch {
      // Ignore network errors on logout
    } finally {
      setAdminUser(null);
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t: DICTIONARIES[language],
        isRtl,
        theme,
        toggleTheme,
        tournament,
        refreshTournament,
        adminUser,
        authReady,
        setAdminSession,
        logoutAdmin,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
