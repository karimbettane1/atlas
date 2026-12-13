import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { TeamStanding } from '../../types';
import { TeamCard } from '../../components/TeamCard';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const TeamsPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [teams, setTeams] = useState<TeamStanding[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<TeamStanding[]>(`/tournaments/${tournament.id}/teams`)
      .then((res) => {
        if (active) setTeams(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.gamer_name.toLowerCase().includes(q) ||
        item.short_name.toLowerCase().includes(q)
    );
  }, [teams, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.teams.title}</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.teams.subtitle}</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.teams.searchPlaceholder}
            className="w-full rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 ps-9 pe-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          {t.common.noData}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((team) => (
            <TeamCard key={team.team_id} team={team} />
          ))}
        </div>
      )}
    </div>
  );
};
