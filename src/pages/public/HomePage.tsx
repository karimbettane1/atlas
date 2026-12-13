import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, ShieldCheck, Swords, Trophy } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Announcement, Match, TeamStanding, TournamentStatistics } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { MatchCard } from '../../components/MatchCard';
import { StandingsTable } from '../../components/StandingsTable';
import { TeamLogo } from '../../components/TeamLogo';
import { formatMatchDate } from '../../utils/formatters';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { PWAInstallButton } from '../../components/PWAInstallButton';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(targetIso?: string | null): CountdownParts | null {
  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export const HomePage: React.FC = () => {
  const { t, tournament, language } = useApp();
  const [stats, setStats] = useState<TournamentStatistics | null>(null);
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [latestResults, setLatestResults] = useState<Match[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState<CountdownParts | null>(null);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    Promise.all([
      api.get<TournamentStatistics>(`/tournaments/${tournament.id}/statistics`),
      api.get<{ standings: TeamStanding[] }>(`/tournaments/${tournament.id}/standings`),
      api.get<Match[]>(`/tournaments/${tournament.id}/results`),
      api.get<Match[]>(`/tournaments/${tournament.id}/matches?status=scheduled`),
      api.get<Announcement[]>(`/tournaments/${tournament.id}/announcements`),
    ])
      .then(([statsRes, stdRes, resRes, upRes, annRes]) => {
        if (!active) return;
        setStats(statsRes.data);
        setStandings(stdRes.data.standings);
        setLatestResults(resRes.data.slice(0, 4));
        setUpcomingMatches(upRes.data.slice(0, 4));
        setAnnouncements(annRes.data.slice(0, 3));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  useEffect(() => {
    const targetIso = tournament?.next_match?.match_datetime;
    setCountdown(computeCountdown(targetIso));
    const timer = setInterval(() => {
      setCountdown(computeCountdown(targetIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [tournament?.next_match?.match_datetime]);

  if (!tournament || loading || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <LoadingSpinner rows={6} />
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0B1727] text-white border-b border-slate-800">
        <img
          src="/src/assets/images/hero_stadium_night_1797168174766.jpg"
          alt="ATLAS LEAGUE Stadium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1727] via-[#0B1727]/80 to-[#0B1727]/45" />
        <div className="absolute inset-0 zellige-bg opacity-45 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch"
          >
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#D4AF37]">
                  <span>{tournament.season}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.home.currentMatchday} {tournament.current_matchday?.number ?? 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t.tournamentStatuses[tournament.status]}</span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <TeamLogo src={tournament.logo} name={tournament.name} shortName="ATL" size="lg" />
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight text-balance">
                    {tournament.name}
                  </h1>
                </div>

                <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                  {t.home.heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/standings"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#D4AF37] text-[#0B1727] text-sm font-bold hover:bg-[#e1be4c] transition-colors"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{t.nav.standings}</span>
                </Link>
                <Link
                  to="/results"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#102A43]/90 text-white border border-slate-700 hover:border-[#D4AF37] text-sm font-semibold transition-colors"
                >
                  <span>{t.nav.results}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <div className="hidden sm:flex items-center gap-2 ms-auto">
                  <PWAInstallButton />
                  <LanguageSwitcher />
                  <ThemeSwitcher />
                </div>
              </div>
            </div>

            {/* Next Scheduled Match Countdown Card */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-[#102A43]/85 backdrop-blur-md border border-[#D4AF37]/35 p-6">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-[#D4AF37]">{t.home.nextKickoff}</span>
                  {tournament.next_match && (
                    <span>
                      {t.common.matchday} {tournament.next_match.matchday_number} ·{' '}
                      {formatMatchDate(tournament.next_match.match_datetime, language)}
                    </span>
                  )}
                </div>

                {tournament.next_match ? (
                  <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        src={tournament.next_match.home_logo}
                        name={tournament.next_match.home_team_name}
                        shortName={tournament.next_match.home_short_name}
                        size="lg"
                      />
                      <span className="text-sm font-bold leading-tight">{tournament.next_match.home_team_name}</span>
                    </div>
                    <span className="text-xs font-extrabold text-[#D4AF37] px-2.5 py-1 rounded bg-[#0B1727]">
                      {t.common.vs}
                    </span>
                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        src={tournament.next_match.away_logo}
                        name={tournament.next_match.away_team_name}
                        shortName={tournament.next_match.away_short_name}
                        size="lg"
                      />
                      <span className="text-sm font-bold leading-tight">{tournament.next_match.away_team_name}</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-slate-300">{t.common.noData}</p>
                )}
              </div>

              {countdown && (
                <div className="mt-6 pt-5 border-t border-slate-700/80 grid grid-cols-4 gap-2 text-center tabular-nums">
                  {[
                    { val: countdown.days, unit: 'D' },
                    { val: countdown.hours, unit: 'H' },
                    { val: countdown.minutes, unit: 'M' },
                    { val: countdown.seconds, unit: 'S' },
                  ].map((item) => (
                    <div key={item.unit} className="rounded-lg bg-[#0B1727]/85 py-2.5 border border-slate-800">
                      <div className="text-xl font-display font-extrabold text-[#D4AF37]">
                        {String(item.val).padStart(2, '0')}
                      </div>
                      <div className="text-[11px] text-slate-400">{item.unit}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* KPI Strip + Season Progress Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: t.home.teamsCount, value: stats.total_teams },
            { label: t.home.totalMatches, value: stats.total_matches },
            { label: t.home.completedMatches, value: stats.completed_matches },
            { label: t.home.remainingMatches, value: stats.remaining_matches },
            { label: t.home.totalGoals, value: stats.total_goals, accent: true },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4 shadow-sm"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
              <div
                className={`mt-1 text-2xl font-display font-extrabold tabular-nums ${
                  kpi.accent ? 'text-[#b58f1a] dark:text-[#D4AF37]' : 'text-slate-900 dark:text-white'
                }`}
              >
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        {/* Tournament Progress Bar */}
        <div className="mt-5 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
            <span className="text-slate-700 dark:text-slate-200">{t.home.progress}</span>
            <span className="text-[#b58f1a] dark:text-[#D4AF37] tabular-nums">
              {stats.completed_matches} / {stats.total_matches} ({stats.completion_percentage}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#0B1727] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#D4AF37] to-emerald-500 transition-all duration-500"
              style={{ width: `${stats.completion_percentage}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Latest Results & Upcoming Fixtures */}
        <div className="lg:col-span-7 space-y-10">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {t.home.latestResults}
              </h2>
              <Link to="/results" className="text-xs font-semibold text-[#b58f1a] dark:text-[#D4AF37] hover:underline">
                {t.home.viewAll}
              </Link>
            </div>
            <div className="space-y-3">
              {latestResults.length === 0 ? (
                <p className="text-sm text-slate-500">{t.common.noData}</p>
              ) : (
                latestResults.map((m) => <MatchCard key={m.id} match={m} />)
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                <span>{t.home.upcomingMatches}</span>
              </h2>
              <Link to="/matches" className="text-xs font-semibold text-[#b58f1a] dark:text-[#D4AF37] hover:underline">
                {t.home.viewAll}
              </Link>
            </div>
            <div className="space-y-3">
              {upcomingMatches.length === 0 ? (
                <p className="text-sm text-slate-500">{t.common.noData}</p>
              ) : (
                upcomingMatches.map((m) => <MatchCard key={m.id} match={m} />)
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Top 5, Best Attack/Defense, Announcements */}
        <div className="lg:col-span-5 space-y-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {t.home.topFive}
              </h2>
              <Link to="/standings" className="text-xs font-semibold text-[#b58f1a] dark:text-[#D4AF37] hover:underline">
                {t.home.viewAll}
              </Link>
            </div>
            <StandingsTable standings={standings.slice(0, 5)} compact />
          </div>

          {/* Best Attack & Best Defense */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {stats.most_attacking_team && (
              <Link
                to={`/teams/${stats.most_attacking_team.team_id}`}
                className="flex items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]/60 p-4 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TeamLogo
                    src={stats.most_attacking_team.logo}
                    name={stats.most_attacking_team.name}
                    shortName={stats.most_attacking_team.short_name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>{t.home.bestAttack}</span>
                    </div>
                    <div className="font-display font-bold text-slate-900 dark:text-white truncate">
                      {stats.most_attacking_team.name}
                    </div>
                  </div>
                </div>
                <div className="text-end shrink-0 tabular-nums">
                  <div className="text-2xl font-display font-extrabold text-emerald-600 dark:text-emerald-400">
                    {stats.most_attacking_team.goals_for}
                  </div>
                  <div className="text-[11px] text-slate-500">{t.home.goalsScoredLabel}</div>
                </div>
              </Link>
            )}

            {stats.best_defensive_team && (
              <Link
                to={`/teams/${stats.best_defensive_team.team_id}`}
                className="flex items-center justify-between gap-4 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]/60 p-4 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TeamLogo
                    src={stats.best_defensive_team.logo}
                    name={stats.best_defensive_team.name}
                    shortName={stats.best_defensive_team.short_name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>{t.home.bestDefense}</span>
                    </div>
                    <div className="font-display font-bold text-slate-900 dark:text-white truncate">
                      {stats.best_defensive_team.name}
                    </div>
                  </div>
                </div>
                <div className="text-end shrink-0 tabular-nums">
                  <div className="text-2xl font-display font-extrabold text-[#b58f1a] dark:text-[#D4AF37]">
                    {stats.best_defensive_team.goals_against}
                  </div>
                  <div className="text-[11px] text-slate-500">{t.home.goalsConcededLabel}</div>
                </div>
              </Link>
            )}
          </div>

          {/* Latest Announcements */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {t.home.latestAnnouncements}
              </h2>
              <Link to="/announcements" className="text-xs font-semibold text-[#b58f1a] dark:text-[#D4AF37] hover:underline">
                {t.home.viewAll}
              </Link>
            </div>
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.announcements.priorities[ann.priority]} · {formatMatchDate(ann.published_at, language)}
                  </div>
                  <h3 className="mt-1 text-sm font-display font-bold text-slate-900 dark:text-white">{ann.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {ann.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
