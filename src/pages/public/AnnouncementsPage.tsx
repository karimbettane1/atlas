import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Announcement } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatMatchDate } from '../../utils/formatters';

export const AnnouncementsPage: React.FC = () => {
  const { t, tournament, language } = useApp();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<Announcement[]>(`/tournaments/${tournament.id}/announcements`)
      .then((res) => {
        if (active) setAnnouncements(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">
          {t.announcements.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.announcements.subtitle}</p>
      </div>

      {loading ? (
        <LoadingSpinner rows={4} />
      ) : announcements.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          {t.common.noData}
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => {
            const priorityColor =
              ann.priority === 'urgent'
                ? 'text-red-500'
                : ann.priority === 'high'
                ? 'text-[#D4AF37]'
                : 'text-slate-500 dark:text-slate-400';

            return (
              <article
                key={ann.id}
                className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6"
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className={`font-bold ${priorityColor}`}>{t.announcements.priorities[ann.priority]}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatMatchDate(ann.published_at, language)}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-display font-bold text-slate-900 dark:text-white">{ann.title}</h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {ann.content}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
