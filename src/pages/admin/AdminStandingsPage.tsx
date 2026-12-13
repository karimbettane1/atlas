import React, { useEffect, useState } from 'react';
import { Download, Plus, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { PointAdjustment, TeamStanding } from '../../types';
import { StandingsTable } from '../../components/StandingsTable';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { exportRowsToCsv, formatMatchDate } from '../../utils/formatters';

export const AdminStandingsPage: React.FC = () => {
  const { t, tournament, language, showToast } = useApp();
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [adjustments, setAdjustments] = useState<PointAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamId, setTeamId] = useState<number>(0);
  const [points, setPoints] = useState<number>(-3);
  const [reason, setReason] = useState('');

  const fetchStandings = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.get<{ standings: TeamStanding[]; adjustments: PointAdjustment[] }>(
        `/tournaments/${tournament.id}/standings`
      );
      setStandings(res.data.standings);
      setAdjustments(res.data.adjustments);
      if (res.data.standings.length > 0 && teamId === 0) {
        setTeamId(res.data.standings[0].team_id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStandings();
  }, [tournament]);

  const handleRecalculate = async () => {
    if (!tournament) return;
    const res = await api.post<{ standings: TeamStanding[] }>('/admin/standings/recalculate', {
      tournament_id: tournament.id,
    });
    setStandings(res.data.standings);
    showToast('Standings recalculated from validated match results.', 'success');
  };

  const handleAddAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    try {
      const res = await api.post<{ standings: TeamStanding[] }>('/admin/point-adjustments', {
        tournament_id: tournament.id,
        team_id: teamId,
        points,
        reason,
      });
      setStandings(res.data.standings);
      setReason('');
      showToast('Point adjustment recorded.', 'success');
      await fetchStandings();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to apply adjustment.';
      showToast(msg, 'error');
    }
  };

  const handleExport = () => {
    exportRowsToCsv(
      'atlas-league-standings.csv',
      ['Pos', 'Club', 'MJ', 'G', 'N', 'P', 'BP', 'BC', 'DB', 'Adj', 'PTS'],
      standings.map((s) => [
        s.position,
        s.name,
        s.played,
        s.wins,
        s.draws,
        s.losses,
        s.goals_for,
        s.goals_against,
        s.goal_difference,
        s.adjustment_points,
        s.points,
      ])
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.standings}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Standings are computed exclusively from completed matches and logged point adjustments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRecalculate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Recalculate</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.common.exportCsv}</span>
          </button>
        </div>
      </div>

      {loading ? <LoadingSpinner rows={8} /> : <StandingsTable standings={standings} />}

      {/* Point Penalty / Bonus Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddAdjustment}
          className="lg:col-span-5 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <h2 className="text-base font-display font-bold">Add Point Penalty or Bonus</h2>
          <div>
            <label className="block text-xs font-medium mb-1">Club</label>
            <select
              value={teamId}
              onChange={(e) => setTeamId(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            >
              {standings.map((s) => (
                <option key={s.team_id} value={s.team_id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Points (+ bonus / - penalty)</label>
            <input
              type="number"
              required
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Mandatory Reason</label>
            <input
              type="text"
              required
              placeholder="e.g., Fair play violation or administrative bonus"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Apply Adjustment</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-base font-display font-bold mb-3">{t.standings.adjustmentsTitle}</h2>
          {adjustments.length === 0 ? (
            <p className="text-sm text-slate-500">{t.common.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {adjustments.map((adj) => (
                <div key={adj.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold">{adj.team_name}</span>
                    <span className="text-slate-500 dark:text-slate-400"> · {adj.reason}</span>
                  </div>
                  <div className="shrink-0 tabular-nums font-bold">
                    <span className={adj.points > 0 ? 'text-emerald-500' : 'text-red-500'}>
                      {adj.points > 0 ? `+${adj.points}` : adj.points} {t.common.pts}
                    </span>
                    <span className="ms-2 text-xs font-normal text-slate-400">
                      {formatMatchDate(adj.created_at, language)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
