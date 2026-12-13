import React from 'react';
import { Link } from 'react-router-dom';
import { TeamStanding } from '../types';
import { TeamLogo } from './TeamLogo';
import { useApp } from '../context/AppContext';

export const TeamCard: React.FC<{ team: TeamStanding }> = ({ team }) => {
  const { t } = useApp();

  return (
    <Link
      to={`/teams/${team.team_id}`}
      className="group block rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]/70 transition-colors p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <TeamLogo src={team.logo} name={team.name} shortName={team.short_name} size="lg" />
          <div className="min-w-0">
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white truncate group-hover:text-[#D4AF37] transition-colors">
              {team.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {team.gamer_name}
              {team.gaming_username ? ` · ${team.gaming_username}` : ''}
            </p>
          </div>
        </div>
        <div className="text-end shrink-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            #{team.position}
          </div>
          <div className="text-xl font-display font-extrabold text-[#b58f1a] dark:text-[#D4AF37] tabular-nums">
            {team.points} <span className="text-[11px] font-semibold">{t.common.pts}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums">
          <span>{t.teams.played}: <strong className="text-slate-900 dark:text-white">{team.played}</strong></span>
          <span aria-hidden="true">·</span>
          <span>{team.wins}G / {team.draws}N / {team.losses}P</span>
        </div>

        <div className="flex items-center gap-1" aria-label={t.teams.recentForm}>
          {team.form.length === 0 ? (
            <span className="text-slate-400">—</span>
          ) : (
            team.form.map((res, idx) => (
              <span
                key={idx}
                className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold ${
                  res === 'W'
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : res === 'D'
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    : 'bg-red-500/20 text-red-600 dark:text-red-400'
                }`}
              >
                {res}
              </span>
            ))
          )}
        </div>
      </div>
    </Link>
  );
};
