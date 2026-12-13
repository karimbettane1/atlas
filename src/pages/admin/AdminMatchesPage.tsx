import React, { useEffect, useState } from 'react';
import { CalendarClock, Edit2, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, MatchStatus, Matchday, TeamStanding } from '../../types';
import { TeamLogo } from '../../components/TeamLogo';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatMatchDate, formatMatchTime } from '../../utils/formatters';

interface MatchFormState {
  id?: number;
  matchday_id: number;
  home_team_id: number;
  away_team_id: number;
  match_datetime: string;
  status: MatchStatus;
  notes: string;
}

export const AdminMatchesPage: React.FC = () => {
  const { t, tournament, language, showToast } = useApp();
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [teams, setTeams] = useState<TeamStanding[]>([]);
  const [filterMd, setFilterMd] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MatchFormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Match | null>(null);

  const fetchAll = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const [mRes, mdRes, tRes] = await Promise.all([
        api.get<Match[]>(`/tournaments/${tournament.id}/matches${filterMd !== 'all' ? `?matchday=${filterMd}` : ''}`),
        api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`),
        api.get<TeamStanding[]>(`/tournaments/${tournament.id}/teams`),
      ]);
      setMatches(mRes.data);
      setMatchdays(mdRes.data);
      setTeams(tRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [tournament, filterMd]);

  const openCreate = () => {
    if (matchdays.length === 0 || teams.length < 2) return;
    setForm({
      matchday_id: matchdays[0].id,
      home_team_id: teams[0].team_id,
      away_team_id: teams[1].team_id,
      match_datetime: '2026-12-19T18:00',
      status: 'scheduled',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: Match) => {
    setForm({
      id: m.id,
      matchday_id: m.matchday_id,
      home_team_id: m.home_team_id,
      away_team_id: m.away_team_id,
      match_datetime: m.match_datetime ? m.match_datetime.slice(0, 16) : '2026-12-19T18:00',
      status: m.status,
      notes: m.notes ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !tournament) return;
    if (form.home_team_id === form.away_team_id) {
      showToast('Home team and away team must be different.', 'error');
      return;
    }

    try {
      const payload = {
        ...form,
        tournament_id: tournament.id,
        match_datetime: form.match_datetime.endsWith('Z') ? form.match_datetime : `${form.match_datetime}:00Z`,
      };
      if (form.id) {
        await api.put(`/admin/matches/${form.id}`, payload);
        showToast('Match updated.', 'success');
      } else {
        await api.post('/admin/matches', payload);
        showToast('Match created.', 'success');
      }
      setModalOpen(false);
      await fetchAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Unable to save match.';
      showToast(msg, 'error');
    }
  };

  const handleQuickStatus = async (m: Match, status: MatchStatus) => {
    await api.put(`/admin/matches/${m.id}`, { status });
    showToast(`Match marked as ${status}.`, 'info');
    await fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/matches/${deleteTarget.id}`);
      showToast('Match deleted.', 'success');
      setDeleteTarget(null);
      await fetchAll();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Cannot delete match.';
      showToast(msg, 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.matches}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create, reschedule, postpone, or cancel individual fixtures.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={filterMd}
            onChange={(e) => setFilterMd(e.target.value)}
            className="rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm"
          >
            <option value="all">{t.matches.allMatchdays}</option>
            {matchdays.map((md) => (
              <option key={md.id} value={md.number}>
                {t.common.matchday} {md.number}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.admin.quickActions.createMatch}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : (
        <div className="space-y-2.5">
          {matches.map((m) => (
            <div
              key={m.id}
              className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono font-bold text-[#D4AF37] w-12 shrink-0">MD {m.matchday_number}</span>
                <div className="flex items-center gap-2 min-w-0">
                  <TeamLogo src={m.home_logo} name={m.home_team_name} shortName={m.home_short_name} size="xs" />
                  <span className="font-semibold text-sm truncate">{m.home_team_name}</span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-400 px-1.5">
                  {m.home_score !== null && m.away_score !== null ? `${m.home_score}-${m.away_score}` : 'vs'}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <TeamLogo src={m.away_logo} name={m.away_team_name} shortName={m.away_short_name} size="xs" />
                  <span className="font-semibold text-sm truncate">{m.away_team_name}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {formatMatchDate(m.match_datetime, language)} · {formatMatchTime(m.match_datetime, language)}
                </span>
                <span className="font-semibold text-[#D4AF37]">{t.matches.statuses[m.status]}</span>
                {m.status !== 'completed' && m.status !== 'postponed' && (
                  <button
                    type="button"
                    onClick={() => handleQuickStatus(m, 'postponed')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Postpone</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className="p-1.5 rounded text-slate-400 hover:text-[#D4AF37] cursor-pointer"
                  aria-label={t.common.edit}
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(m)}
                  className="p-1.5 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="text-lg font-display font-bold">{form.id ? t.common.edit : t.admin.quickActions.createMatch}</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">{t.common.matchday}</label>
                <select
                  value={form.matchday_id}
                  onChange={(e) => setForm({ ...form, matchday_id: Number(e.target.value) })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  {matchdays.map((md) => (
                    <option key={md.id} value={md.id}>
                      {t.common.matchday} {md.number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{t.matches.filterStatus}</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as MatchStatus })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="scheduled">{t.matches.statuses.scheduled}</option>
                  <option value="in_progress">{t.matches.statuses.in_progress}</option>
                  <option value="postponed">{t.matches.statuses.postponed}</option>
                  <option value="cancelled">{t.matches.statuses.cancelled}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Home Club</label>
                <select
                  value={form.home_team_id}
                  onChange={(e) => setForm({ ...form, home_team_id: Number(e.target.value) })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  {teams.map((tm) => (
                    <option key={tm.team_id} value={tm.team_id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Away Club</label>
                <select
                  value={form.away_team_id}
                  onChange={(e) => setForm({ ...form, away_team_id: Number(e.target.value) })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  {teams.map((tm) => (
                    <option key={tm.team_id} value={tm.team_id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Kickoff Date & Time</label>
              <input
                type="datetime-local"
                value={form.match_datetime}
                onChange={(e) => setForm({ ...form, match_datetime: e.target.value })}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg text-sm bg-slate-100 dark:bg-[#0B1727] cursor-pointer">
                {t.common.cancel}
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-bold bg-[#D4AF37] text-[#0B1727] cursor-pointer">
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Match"
        message="Are you sure you want to delete this scheduled fixture?"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
