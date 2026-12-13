import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, Matchday, TeamStanding } from '../../types';
import { MatchCard } from '../../components/MatchCard';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const MatchesPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [teams, setTeams] = useState<TeamStanding[]>([]);
  const [matchdayFilter, setMatchdayFilter] = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    Promise.all([
      api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`),
      api.get<TeamStanding[]>(`/tournaments/${tournament.id}/teams`),
    ]).then(([mdRes, tRes]) => {
      setMatchdays(mdRes.data);
      setTeams(tRes.data);
    });
  }, [tournament]);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (matchdayFilter !== 'all') params.set('matchday', matchdayFilter);
    if (teamFilter !== 'all') params.set('team', teamFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (dateFilter) params.set('date', dateFilter);

    api
      .get<Match[]>(`/tournaments/${tournament.id}/matches?${params.toString()}`)
      .then((res) => {
        if (active) setMatches(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament, matchdayFilter, teamFilter, statusFilter, dateFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.matches.title}</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.matches.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.matches.filterMatchday}
          </label>
          <select
            value={matchdayFilter}
            onChange={(e) => setMatchdayFilter(e.target.value)}
            className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value="all">{t.matches.allMatchdays}</option>
            {matchdays.map((md) => (
              <option key={md.id} value={md.number}>
                {t.common.matchday} {md.number}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.matches.filterTeam}
          </label>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value="all">{t.matches.allTeams}</option>
            {teams.map((team) => (
              <option key={team.team_id} value={team.team_id}>
                {team.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.matches.filterStatus}
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value="all">{t.matches.allStatuses}</option>
            <option value="scheduled">{t.matches.statuses.scheduled}</option>
            <option value="in_progress">{t.matches.statuses.in_progress}</option>
            <option value="completed">{t.matches.statuses.completed}</option>
            <option value="postponed">{t.matches.statuses.postponed}</option>
            <option value="cancelled">{t.matches.statuses.cancelled}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.matches.filterDate}
          </label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : matches.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          {t.common.noData}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
};
