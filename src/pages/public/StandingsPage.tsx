import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { PointAdjustment, TeamStanding } from '../../types';
import { StandingsTable } from '../../components/StandingsTable';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { exportRowsToCsv, formatMatchDate } from '../../utils/formatters';

export const StandingsPage: React.FC = () => {
  const { t, tournament, language } = useApp();
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [adjustments, setAdjustments] = useState<PointAdjustment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<{ standings: TeamStanding[]; adjustments: PointAdjustment[] }>(`/tournaments/${tournament.id}/standings`)
      .then((res) => {
        if (!active) return;
        setStandings(res.data.standings);
        setAdjustments(res.data.adjustments);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament]);

  const handleExportCsv = () => {
    exportRowsToCsv(
      'atlas-league-standings.csv',
      ['Pos', 'Club', 'Player', 'MJ', 'G', 'N', 'P', 'BP', 'BC', 'DB', 'PTS'],
      standings.map((s) => [
        s.position,
        s.name,
        s.gamer_name,
        s.played,
        s.wins,
        s.draws,
        s.losses,
        s.goals_for,
        s.goals_against,
        s.goal_difference,
        s.points,
      ])
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.standings.title}</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.standings.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[#D4AF37]" />
          <span>{t.common.exportCsv}</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner rows={8} />
      ) : (
        <>
          <StandingsTable standings={standings} />
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.standings.legend}</p>

          {adjustments.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                {t.standings.adjustmentsTitle}
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {adjustments.map((adj) => (
                  <div key={adj.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{adj.team_name}</span>
                      <span className="text-slate-500 dark:text-slate-400"> · {adj.reason}</span>
                    </div>
                    <div className="shrink-0 tabular-nums font-bold">
                      <span className={adj.points > 0 ? 'text-emerald-500' : 'text-red-500'}>
                        {adj.points > 0 ? `+${adj.points}` : adj.points} {t.common.pts}
                      </span>
                      <span className="ms-3 text-xs font-normal text-slate-400">
                        {formatMatchDate(adj.created_at, language)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
