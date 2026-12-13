import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { signInWithGoogle, logOut } from '../../lib/firebase';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { AdminUser } from '../../types';

export const AdminLoginPage: React.FC = () => {
  const { t, setAdminSession, showToast, adminUser, authReady } = useApp();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && adminUser) {
      navigate('/admin', { replace: true });
    }
  }, [authReady, adminUser, navigate]);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      const res = await api.get<{ user: AdminUser }>('/user');
      setAdminSession(res.data.user);
      showToast('Signed in successfully.', 'success');
      navigate('/admin', { replace: true });
    } catch (err: unknown) {
      await logOut().catch(() => {});
      const msg =
        (err as { response?: { data?: { error?: string } }; message?: string })?.response?.data?.error ||
        (err as { message?: string })?.message ||
        'Authentication failed. Please verify your administrator Google account.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1727] p-6">
        <div className="w-full max-w-md">
          <LoadingSpinner rows={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1727] zellige-bg px-4 py-12">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700/80 p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="w-11 h-11 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
            <Shield className="w-5 h-5" />
          </div>
          <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-[#D4AF37] transition-colors">
            {t.common.backToSite}
          </Link>
        </div>

        <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
          {t.admin.loginTitle}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          ATLAS LEAGUE · {t.admin.portal}
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/40 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg bg-[#D4AF37] text-[#0B1727] text-sm font-bold hover:bg-[#e1be4c] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1H12.18V13.83H18.69C18.36 17.64 15.19 19.27 12.19 19.27C8.36 19.27 5 16.25 5 12C5 7.9 8.2 4.73 12.2 4.73C15.29 4.73 17.1 6.7 17.1 6.7L19 4.72C19 4.72 16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12C2.03 17.05 6.16 22 12.25 22C17.6 22 21.5 18.33 21.5 12.91C21.5 11.76 21.35 11.1 21.35 11.1Z"
              />
            </svg>
            <span>{submitting ? t.common.loading : 'Sign in with Google'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
