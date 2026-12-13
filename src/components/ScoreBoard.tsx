import React from 'react';
import { Match } from '../types';
import { TeamLogo } from './TeamLogo';
import { useApp } from '../context/AppContext';
import { formatMatchDate } from '../utils/formatters';

export const ScoreBoard: React.FC<{ match: Match }> = ({ match }) => {
  const { t, language } = useApp();

  return (
    <div className="rounded-xl bg-gradient-to-br from-[#102A43] to-[#0B1727] border border-[#D4AF37]/30 p-5 text-white">
      <div className="flex items-center justify-between text-xs text-slate-300 mb-4">
        <span>{t.common.matchday} {match.matchday_number}</span>
        <span>{formatMatchDate(match.match_datetime, language)}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex flex-col items-center text-center gap-2">
          <TeamLogo src={match.home_logo} name={match.home_team_name} shortName={match.home_short_name} size="lg" />
          <span className="text-sm font-semibold leading-tight">{match.home_team_name}</span>
        </div>

        <div className="px-4 py-2 rounded-lg bg-[#0B1727]/90 border border-[#D4AF37]/40 text-center tabular-nums">
          <span className="text-2xl sm:text-3xl font-display font-extrabold text-[#D4AF37]">
            {match.home_score ?? '-'} : {match.away_score ?? '-'}
          </span>
        </div>

        <div className="flex flex-col items-center text-center gap-2">
          <TeamLogo src={match.away_logo} name={match.away_team_name} shortName={match.away_short_name} size="lg" />
          <span className="text-sm font-semibold leading-tight">{match.away_team_name}</span>
        </div>
      </div>
    </div>
  );
};
