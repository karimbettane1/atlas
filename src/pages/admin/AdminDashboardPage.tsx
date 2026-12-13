import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ClipboardCheck, Download, Megaphone, Plus, Swords, Trophy, Users, Wand2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, Matchday, TeamStanding, TournamentStatistics } from '../../types';
import { StatisticsCard } from '../../components/StatisticsCard';
import { MatchCard } from '../../components/MatchCard';
import { TeamLogo } from '../../components/TeamLogo';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { exportRowsToCsv } from '../../utils/formatters';

interface AdminDashboardPayload {
  stats: TournamentStatistics;
  leader: TeamStanding | null;
  standings: TeamStanding[];
  current_matchday: Matchday | null;
  recent_results: Match[];
}

export const AdminDashboardPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<AdminDashboardPayload>(`/admin/dashboard?tournament_id=${tournament.id}`)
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

  const handleExportResults = async () => {
    if (!tournament) return;
    const res = await api.get<Match[]>(`/tournaments/${tournament.id}/results`);
    exportRowsToCsv(
      'atlas-league-results.csv',
      ['Matchday', 'Date', 'Home', 'Home Score', 'Away Score', 'Away'],
      res.data.map((m) => [
        m.matchday_number,
        m.match_datetime || '',
        m.home_team_name,
        m.home_score ?? '',
        m.away_score ?? '',
        m.away_team_name,
      ])
    );
  };

  if (loading || !data) {
    return <LoadingSpinner rows={6} />;
  }

  const { stats, leader, current_matchday, recent_results } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white">
            {t.admin.nav.overview}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {tournament?.name} · {tournament?.season}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/teams"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]"
          >
            <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.admin.quickActions.addTeam}</span>
          </Link>
          <Link
            to="/admin/matches"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]"
          >
            <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.admin.quickActions.createMatch}</span>
          </Link>
          <Link
            to="/admin/results"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#D4AF37] text-[#0B1727]"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>{t.admin.quickActions.enterResult}</span>
          </Link>
          <Link
            to="/admin/fixtures"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.admin.quickActions.generateFixtures}</span>
          </Link>
          <button
            type="button"
            onClick={handleExportResults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.admin.quickActions.exportResults}</span>
          </button>
          <Link
            to="/admin/announcements"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37]"
          >
            <Megaphone className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.admin.quickActions.publishAnnouncement}</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatisticsCard label={t.home.teamsCount} value={stats.total_teams} />
        <StatisticsCard label={t.home.totalMatches} value={stats.total_matches} />
        <StatisticsCard label={t.home.completedMatches} value={stats.completed_matches} />
        <StatisticsCard label={t.home.remainingMatches} value={stats.remaining_matches} />
        <StatisticsCard label={t.matches.statuses.postponed} value={stats.postponed_matches} />
        <StatisticsCard label={t.home.totalGoals} value={stats.total_goals} accent />
        <StatisticsCard label={t.home.currentMatchday} value={current_matchday ? `#${current_matchday.number}` : '—'} />
        <StatisticsCard label={t.home.progress} value={`${stats.completion_percentage}%`} accent />
      </div>

      {/* Leader + Performance Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#b58f1a] dark:text-[#D4AF37]">
              <Trophy className="w-4 h-4" />
              <span>League Leader</span>
            </div>
            {leader ? (
              <div className="mt-5 flex items-center gap-4">
                <TeamLogo src={leader.logo} name={leader.name} shortName={leader.short_name} size="xl" />
                <div>
                  <h2 className="text-xl font-display font-extrabold text-slate-900 dark:text-white">{leader.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{leader.gamer_name}</p>
                  <div className="mt-2 text-2xl font-display font-extrabold text-[#D4AF37] tabular-nums">
                    {leader.points} {t.common.pts}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">{t.common.noData}</p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{leader ? `${leader.wins}G · ${leader.draws}N · ${leader.losses}P` : '—'}</span>
            <span>{leader ? `DB ${leader.goal_difference >= 0 ? `+${leader.goal_difference}` : leader.goal_difference}` : ''}</span>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-white mb-4">
            {t.statistics.goalsByMatchday}
          </h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.goals_by_matchday}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                <XAxis dataKey="matchday" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1727', borderColor: '#D4AF37', borderRadius: '8px', color: '#FFF' }} />
                <Bar dataKey="goals" fill="#D4AF37" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Results */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-[#D4AF37]" />
            <span>{t.home.latestResults}</span>
          </h2>
          <Link to="/admin/results" className="text-xs font-semibold text-[#D4AF37] hover:underline">
            {t.admin.nav.results}
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recent_results.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      </div>
    </div>
  );
};
