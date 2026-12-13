import React from 'react';
import { Match } from '../types';
import { TeamLogo } from './TeamLogo';
import { useApp } from '../context/AppContext';
import { formatMatchDate, formatMatchTime } from '../utils/formatters';

export const MatchCard: React.FC<{ match: Match }> = ({ match }) => {
  const { t, language } = useApp();
  const isCompleted = match.status === 'completed' && match.home_score !== null && match.away_score !== null;

  const statusColor =
    match.status === 'completed'
      ? 'text-emerald-600 dark:text-emerald-400'
      : match.status === 'in_progress'
      ? 'text-[#D4AF37]'
      : match.status === 'postponed'
      ? 'text-amber-600 dark:text-amber-400'
      : match.status === 'cancelled'
      ? 'text-red-600 dark:text-red-400'
      : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
        <span>
          {t.common.matchday} {match.matchday_number} · {formatMatchDate(match.match_datetime, language)} ·{' '}
          {formatMatchTime(match.match_datetime, language)}
        </span>
        <span className={`font-semibold ${statusColor}`}>
          {t.matches.statuses[match.status]}
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
        <div className="flex items-center justify-end gap-2.5 min-w-0">
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate text-end">
            {match.home_team_name}
          </span>
          <TeamLogo src={match.home_logo} name={match.home_team_name} shortName={match.home_short_name} size="md" />
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0B1727] border border-slate-200 dark:border-slate-700/70 min-w-[76px] text-center tabular-nums">
          {isCompleted ? (
            <span className="text-lg font-display font-extrabold text-slate-900 dark:text-white">
              {match.home_score} <span className="text-slate-400">-</span> {match.away_score}
            </span>
          ) : (
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{t.common.vs}</span>
          )}
        </div>

        <div className="flex items-center justify-start gap-2.5 min-w-0">
          <TeamLogo src={match.away_logo} name={match.away_team_name} shortName={match.away_short_name} size="md" />
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
            {match.away_team_name}
          </span>
        </div>
      </div>

      {match.notes && (
        <p className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          {match.notes}
        </p>
      )}
    </div>
  );
};
