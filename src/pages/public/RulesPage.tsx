import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';

interface RulesResponse {
  id: number;
  name: string;
  format: string;
  max_teams: number;
  points_win: number;
  points_draw: number;
  points_loss: number;
  tie_break_head_to_head: number;
  rules: Record<string, string>;
}

export const RulesPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [data, setData] = useState<RulesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<RulesResponse>(`/tournaments/${tournament.id}/rules`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  if (loading || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <LoadingSpinner rows={6} />
      </div>
    );
  }

  const sectionOrder: Array<{ key: keyof typeof t.rules.sections; title: string }> = [
    { key: 'format', title: t.rules.sections.format },
    { key: 'points', title: t.rules.sections.points },
    { key: 'ranking', title: t.rules.sections.ranking },
    { key: 'organization', title: t.rules.sections.organization },
    { key: 'absence', title: t.rules.sections.absence },
    { key: 'disconnection', title: t.rules.sections.disconnection },
    { key: 'fairPlay', title: t.rules.sections.fairPlay },
    { key: 'validation', title: t.rules.sections.validation },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.rules.title}</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.rules.subtitle}</p>
      </div>

      {/* Live Scoring Summary Strip */}
      <div className="grid grid-cols-3 gap-4 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5 text-center tabular-nums">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.teams.wins}</div>
          <div className="mt-1 text-2xl font-display font-extrabold text-emerald-500">+{data.points_win}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.teams.draws}</div>
          <div className="mt-1 text-2xl font-display font-extrabold text-[#D4AF37]">+{data.points_draw}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.teams.losses}</div>
          <div className="mt-1 text-2xl font-display font-extrabold text-slate-400">{data.points_loss}</div>
        </div>
      </div>

      <div className="space-y-4">
        {sectionOrder.map((sec, idx) => (
          <section
            key={sec.key}
            className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6"
          >
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
              {String(idx + 1).padStart(2, '0')}. {sec.title}
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {data.rules?.[sec.key] || '—'}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
};
