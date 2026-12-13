import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, Matchday } from '../../types';
import { MatchdaySelector } from '../../components/MatchdaySelector';
import { TeamLogo } from '../../components/TeamLogo';
import { LoadingSpinner } from '../../components/LoadingSpinner';

interface ScoreDraft {
  home: string;
  away: string;
  notes: string;
}

export const AdminResultsPage: React.FC = () => {
  const { t, tournament, showToast, refreshTournament } = useApp();
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [selectedMatchday, setSelectedMatchday] = useState<number>(1);
  const [matches, setMatches] = useState<Match[]>([]);
  const [drafts, setDrafts] = useState<Record<number, ScoreDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    if (!tournament) return;
    api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`).then((res) => {
      setMatchdays(res.data);
      const current = res.data.find((md) => md.is_current);
      if (current) setSelectedMatchday(current.number);
    });
  }, [tournament]);

  const fetchMatches = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.get<Match[]>(`/tournaments/${tournament.id}/matches?matchday=${selectedMatchday}`);
      setMatches(res.data);
      const nextDrafts: Record<number, ScoreDraft> = {};
      for (const m of res.data) {
        nextDrafts[m.id] = {
          home: m.home_score !== null ? String(m.home_score) : '',
          away: m.away_score !== null ? String(m.away_score) : '',
          notes: m.notes ?? '',
        };
      }
      setDrafts(nextDrafts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [tournament, selectedMatchday]);

  const handleSaveResult = async (matchId: number) => {
    const draft = drafts[matchId];
    if (!draft) return;
    if (draft.home === '' || draft.away === '') {
      showToast('Enter both home and away scores.', 'error');
      return;
    }
    const homeScore = Number(draft.home);
    const awayScore = Number(draft.away);
    if (!Number.isInteger(homeScore) || homeScore < 0 || !Number.isInteger(awayScore) || awayScore < 0) {
      showToast('Scores must be non-negative integers.', 'error');
      return;
    }

    setSavingId(matchId);
    try {
      await api.patch(`/admin/matches/${matchId}/result`, {
        home_score: homeScore,
        away_score: awayScore,
        notes: draft.notes,
      });
      showToast('Result saved and standings recalculated.', 'success');
      await Promise.all([fetchMatches(), refreshTournament()]);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to save result.';
      showToast(msg, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleResetResult = async (matchId: number) => {
    setSavingId(matchId);
    try {
      await api.delete(`/admin/matches/${matchId}/result`);
      showToast('Result reset to scheduled.', 'info');
      await Promise.all([fetchMatches(), refreshTournament()]);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.results}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Enter, update, or reset official matchday scores. Standings update automatically inside a database transaction.
        </p>
      </div>

      <MatchdaySelector
        matchdays={matchdays}
        selected={selectedMatchday}
        onChange={(v) => {
          if (typeof v === 'number') setSelectedMatchday(v);
        }}
      />

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const draft = drafts[m.id] ?? { home: '', away: '', notes: '' };
            return (
              <div
                key={m.id}
                className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{t.common.matchday} {m.matchday_number}</span>
                  <span className={m.status === 'completed' ? 'text-emerald-500 font-semibold' : 'text-slate-400'}>
                    {t.matches.statuses[m.status]}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] items-center gap-4">
                  <div className="flex items-center md:justify-end gap-2.5 min-w-0">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {m.home_team_name}
                    </span>
                    <TeamLogo src={m.home_logo} name={m.home_team_name} shortName={m.home_short_name} size="sm" />
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={draft.home}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [m.id]: { ...draft, home: e.target.value } }))
                      }
                      aria-label={`${m.home_team_name} score`}
                      className="w-16 h-11 text-center rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 font-display font-extrabold text-lg tabular-nums"
                    />
                    <span className="text-slate-400 font-bold">-</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={draft.away}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [m.id]: { ...draft, away: e.target.value } }))
                      }
                      aria-label={`${m.away_team_name} score`}
                      className="w-16 h-11 text-center rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 font-display font-extrabold text-lg tabular-nums"
                    />
                  </div>

                  <div className="flex items-center justify-start gap-2.5 min-w-0">
                    <TeamLogo src={m.away_logo} name={m.away_team_name} shortName={m.away_short_name} size="sm" />
                    <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {m.away_team_name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      disabled={savingId === m.id}
                      onClick={() => handleSaveResult(m.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{t.common.save}</span>
                    </button>
                    {m.status === 'completed' && (
                      <button
                        type="button"
                        disabled={savingId === m.id}
                        onClick={() => handleResetResult(m.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1727] text-slate-600 dark:text-slate-300 hover:text-red-500 text-xs font-semibold cursor-pointer"
                        title="Reset result to NULL"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.common.reset}</span>
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Optional match notes (e.g., disconnection resolved at 78')"
                  value={draft.notes}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [m.id]: { ...draft, notes: e.target.value } }))
                  }
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-200 dark:border-slate-700/70 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
