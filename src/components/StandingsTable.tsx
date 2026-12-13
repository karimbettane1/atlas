import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { TeamStanding } from '../types';
import { TeamLogo } from './TeamLogo';
import { useApp } from '../context/AppContext';

interface StandingsTableProps {
  standings: TeamStanding[];
  compact?: boolean;
}

export const StandingsTable: React.FC<StandingsTableProps> = ({ standings, compact = false }) => {
  const { t } = useApp();

  return (
    <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-start border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0B1727]/70 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <th className="py-3.5 px-3 text-center w-12">{t.standings.columns.pos}</th>
              <th className="py-3.5 px-3 text-start">{t.standings.columns.team}</th>
              <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.mj}</th>
              <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.g}</th>
              <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.n}</th>
              <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.p}</th>
              {!compact && (
                <>
                  <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.bp}</th>
                  <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.bc}</th>
                </>
              )}
              <th className="py-3.5 px-2.5 text-center tabular-nums">{t.standings.columns.db}</th>
              <th className="py-3.5 px-3 text-center tabular-nums text-[#b58f1a] dark:text-[#D4AF37]">{t.standings.columns.pts}</th>
              {!compact && <th className="py-3.5 px-3 text-end">{t.standings.columns.form}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {standings.map((row) => {
              const isLeader = row.position === 1;
              return (
                <tr
                  key={row.team_id}
                  className={`transition-colors hover:bg-slate-50 dark:hover:bg-[#0B1727]/40 ${
                    isLeader ? 'bg-[#D4AF37]/5 dark:bg-[#D4AF37]/10' : ''
                  }`}
                >
                  <td className="py-3 px-3 text-center font-mono font-bold tabular-nums">
                    {isLeader ? (
                      <span className="inline-flex items-center justify-center gap-1 text-[#b58f1a] dark:text-[#D4AF37]">
                        <Trophy className="w-4 h-4" aria-hidden="true" />
                        <span>1</span>
                      </span>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-300">{row.position}</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <Link to={`/teams/${row.team_id}`} className="flex items-center gap-2.5 min-w-0 group">
                      <TeamLogo src={row.logo} name={row.name} shortName={row.short_name} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-[#D4AF37] transition-colors">
                          {row.name}
                        </div>
                        {!compact && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{row.gamer_name}</div>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="py-3 px-2.5 text-center tabular-nums text-slate-700 dark:text-slate-200">{row.played}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">{row.wins}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums text-slate-500 dark:text-slate-300">{row.draws}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums text-red-600 dark:text-red-400">{row.losses}</td>
                  {!compact && (
                    <>
                      <td className="py-3 px-2.5 text-center tabular-nums text-slate-700 dark:text-slate-300">{row.goals_for}</td>
                      <td className="py-3 px-2.5 text-center tabular-nums text-slate-700 dark:text-slate-300">{row.goals_against}</td>
                    </>
                  )}
                  <td
                    className={`py-3 px-2.5 text-center tabular-nums font-semibold ${
                      row.goal_difference > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : row.goal_difference < 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {row.goal_difference > 0 ? `+${row.goal_difference}` : row.goal_difference}
                  </td>
                  <td className="py-3 px-3 text-center font-display font-extrabold text-base tabular-nums text-slate-950 dark:text-white">
                    {row.points}
                  </td>
                  {!compact && (
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1">
                        {row.form.length === 0 ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          row.form.map((res, idx) => (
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
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
