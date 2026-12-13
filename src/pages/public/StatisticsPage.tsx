import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { TournamentStatistics } from '../../types';
import { StatisticsCard } from '../../components/StatisticsCard';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const PIE_COLORS = ['#22C55E', '#D4AF37'];

export const StatisticsPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [stats, setStats] = useState<TournamentStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<TournamentStatistics>(`/tournaments/${tournament.id}/statistics`)
      .then((res) => {
        if (active) setStats(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  if (loading || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <LoadingSpinner rows={6} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.statistics.title}</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.statistics.subtitle}</p>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticsCard label={t.home.totalGoals} value={stats.total_goals} accent />
        <StatisticsCard label={t.statistics.avgGoals} value={stats.avg_goals_per_match} />
        <StatisticsCard label={t.statistics.totalVictories} value={stats.total_victories} />
        <StatisticsCard label={t.statistics.totalDraws} value={stats.total_draws} />
      </div>

      {/* Team & Match Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatisticsCard
          label={t.statistics.mostAttacking}
          value={stats.most_attacking_team ? `${stats.most_attacking_team.name}` : '—'}
          subtext={stats.most_attacking_team ? `${stats.most_attacking_team.goals_for} ${t.home.goalsScoredLabel}` : undefined}
        />
        <StatisticsCard
          label={t.statistics.bestDefense}
          value={stats.best_defensive_team ? `${stats.best_defensive_team.name}` : '—'}
          subtext={stats.best_defensive_team ? `${stats.best_defensive_team.goals_against} ${t.home.goalsConcededLabel}` : undefined}
        />
        <StatisticsCard
          label={t.statistics.mostWins}
          value={stats.most_victories_team ? stats.most_victories_team.name : '—'}
          subtext={stats.most_victories_team ? `${stats.most_victories_team.wins} ${t.teams.wins}` : undefined}
        />
        <StatisticsCard
          label={t.statistics.mostLosses}
          value={stats.most_defeats_team ? stats.most_defeats_team.name : '—'}
          subtext={stats.most_defeats_team ? `${stats.most_defeats_team.losses} ${t.teams.losses}` : undefined}
        />
        <StatisticsCard
          label={t.statistics.highestScoring}
          value={
            stats.highest_scoring_match
              ? `${stats.highest_scoring_match.home_short_name} ${stats.highest_scoring_match.home_score}-${stats.highest_scoring_match.away_score} ${stats.highest_scoring_match.away_short_name}`
              : '—'
          }
          subtext={
            stats.highest_scoring_match
              ? `${stats.highest_scoring_match.total_goals} ${t.home.totalGoals}`
              : undefined
          }
        />
        <StatisticsCard
          label={t.statistics.longestStreak}
          value={stats.longest_winning_streak ? stats.longest_winning_streak.name : '—'}
          subtext={
            stats.longest_winning_streak
              ? `${stats.longest_winning_streak.streak} consecutive wins`
              : undefined
          }
          accent
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Goals by Matchday Bar Chart */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-white mb-4">
            {t.statistics.goalsByMatchday}
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.goals_by_matchday}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                <XAxis dataKey="matchday" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1727', borderColor: '#D4AF37', borderRadius: '8px', color: '#FFF' }}
                />
                <Bar dataKey="goals" name={t.home.totalGoals} fill="#D4AF37" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Outcomes Pie Chart */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-white mb-4">
            {t.statistics.outcomeSplit}
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.outcome_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={4}
                >
                  {stats.outcome_distribution.map((_entry, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1727', borderColor: '#D4AF37', borderRadius: '8px', color: '#FFF' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Team Comparison Bar/Line Chart */}
        <div className="lg:col-span-12 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-white mb-4">
            {t.statistics.teamComparison}
          </h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.team_comparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1727', borderColor: '#D4AF37', borderRadius: '8px', color: '#FFF' }}
                />
                <Legend />
                <Line type="monotone" dataKey="points" name={t.common.points} stroke="#D4AF37" strokeWidth={3} />
                <Line type="monotone" dataKey="goals_for" name={t.teams.goalsFor} stroke="#22C55E" strokeWidth={2} />
                <Line type="monotone" dataKey="goals_against" name={t.teams.goalsAgainst} stroke="#EF4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
