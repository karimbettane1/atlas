import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, TeamStanding } from '../../types';
import { TeamLogo } from '../../components/TeamLogo';
import { StatisticsCard } from '../../components/StatisticsCard';
import { MatchCard } from '../../components/MatchCard';
import { LoadingSpinner } from '../../components/LoadingSpinner';

interface TeamDetailResponse {
  team: {
    id: number;
    name: string;
    short_name: string;
    logo: string;
    gamer_name: string;
    gaming_username: string | null;
  };
  standing: TeamStanding;
  previous_results: Match[];
  upcoming_matches: Match[];
}

export const TeamDetailsPage: React.FC = () => {
  const { id } = useParams();
  const { t } = useApp();
  const [data, setData] = useState<TeamDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    api
      .get<TeamDetailResponse>(`/teams/${id}`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <LoadingSpinner rows={6} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 text-center text-sm text-slate-500">
        {t.common.noData}
      </div>
    );
  }

  const { team, standing, previous_results, upcoming_matches } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Link
        to="/teams"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#D4AF37] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.teams.backToTeams}</span>
      </Link>

      {/* Club Profile Header */}
      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <TeamLogo src={team.logo} name={team.name} shortName={team.short_name} size="xl" />
          <div>
            <div className="text-xs font-medium text-[#b58f1a] dark:text-[#D4AF37]">
              #{standing.position} · {team.short_name}
            </div>
            <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white mt-0.5">{team.name}</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.teams.gamer}: <strong>{team.gamer_name}</strong>
              {team.gaming_username ? ` · ${t.teams.psnId}: ${team.gaming_username}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.teams.lastFive}</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {standing.form.length === 0 ? (
                <span className="text-xs text-slate-400">—</span>
              ) : (
                standing.form.map((res, idx) => (
                  <span
                    key={idx}
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold ${
                      res === 'W'
                        ? 'bg-emerald-500 text-white'
                        : res === 'D'
                        ? 'bg-slate-400 dark:bg-slate-600 text-white'
                        : 'bg-red-500 text-white'
                    }`}
                  >
                    {res}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="text-end">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.common.points}</div>
            <div className="text-4xl font-display font-extrabold text-[#b58f1a] dark:text-[#D4AF37] tabular-nums">
              {standing.points}
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatisticsCard label={t.teams.played} value={standing.played} />
        <StatisticsCard label={t.teams.wins} value={standing.wins} />
        <StatisticsCard label={t.teams.goalsFor} value={standing.goals_for} />
        <StatisticsCard label={t.teams.goalsAgainst} value={standing.goals_against} />
        <StatisticsCard
          label={t.teams.goalDiff}
          value={standing.goal_difference > 0 ? `+${standing.goal_difference}` : standing.goal_difference}
        />
        <StatisticsCard label={t.teams.winRate} value={`${standing.win_percentage}%`} accent />
      </div>

      {/* Performance Chart */}
      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-4">
          {t.teams.performanceChart}
        </h2>
        {standing.history.length === 0 ? (
          <p className="text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={standing.history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                <XAxis dataKey="matchday" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1727',
                    borderColor: '#D4AF37',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cumulative_points"
                  name={t.common.points}
                  stroke="#D4AF37"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#D4AF37' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Previous & Upcoming Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">{t.teams.previousResults}</h2>
          {previous_results.length === 0 ? (
            <p className="text-sm text-slate-500">{t.common.noData}</p>
          ) : (
            <div className="space-y-3">
              {previous_results.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">{t.teams.upcomingFixtures}</h2>
          {upcoming_matches.length === 0 ? (
            <p className="text-sm text-slate-500">{t.common.noData}</p>
          ) : (
            <div className="space-y-3">
              {upcoming_matches.slice(0, 6).map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
