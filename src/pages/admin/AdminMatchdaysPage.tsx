import React, { useEffect, useState } from 'react';
import { Check, Plus, Star } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Matchday } from '../../types';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const AdminMatchdaysPage: React.FC = () => {
  const { t, tournament, refreshTournament, showToast } = useApp();
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNumber, setNewNumber] = useState(16);
  const [newDate, setNewDate] = useState('2027-04-04');

  const fetchMatchdays = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`);
      setMatchdays(res.data);
      const maxNum = res.data.reduce((m, item) => Math.max(m, item.number), 0);
      setNewNumber(maxNum + 1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatchdays();
  }, [tournament]);

  const handleSetCurrent = async (md: Matchday) => {
    await api.put(`/admin/matchdays/${md.id}`, { is_current: 1 });
    showToast(`Matchday ${md.number} set as current.`, 'success');
    await Promise.all([fetchMatchdays(), refreshTournament()]);
  };

  const handleCloseMatchday = async (md: Matchday) => {
    await api.put(`/admin/matchdays/${md.id}`, { status: 'completed' });
    showToast(`Matchday ${md.number} closed.`, 'success');
    await fetchMatchdays();
  };

  const handleUpdateDates = async (md: Matchday, startDate: string, endDate: string) => {
    await api.put(`/admin/matchdays/${md.id}`, { start_date: startDate, end_date: endDate });
    showToast(`Matchday ${md.number} dates updated.`, 'success');
    await fetchMatchdays();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    try {
      await api.post('/admin/matchdays', {
        tournament_id: tournament.id,
        number: newNumber,
        start_date: newDate,
        end_date: newDate,
      });
      showToast(`Matchday ${newNumber} created.`, 'success');
      await fetchMatchdays();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Unable to create matchday.';
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.matchdays}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Select active matchday, adjust dates, and close completed rounds.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min={1}
            value={newNumber}
            onChange={(e) => setNewNumber(Number(e.target.value))}
            className="w-20 rounded-lg bg-white dark:bg-[#102A43] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
          />
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="rounded-lg bg-white dark:bg-[#102A43] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Matchday</span>
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matchdays.map((md) => (
            <div
              key={md.id}
              className={`rounded-xl bg-white dark:bg-[#102A43] border p-5 space-y-4 ${
                md.is_current ? 'border-[#D4AF37]' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    {t.common.matchday} {md.number}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {md.completed_matches ?? 0} / {md.total_matches ?? 0} {t.home.completedMatches} · {md.status}
                  </p>
                </div>

                {md.is_current ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>Current</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetCurrent(md)}
                    className="text-xs font-semibold text-slate-500 hover:text-[#D4AF37] cursor-pointer"
                  >
                    Set Current
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  defaultValue={md.start_date ?? ''}
                  onBlur={(e) => handleUpdateDates(md, e.target.value, md.end_date ?? e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="date"
                  defaultValue={md.end_date ?? ''}
                  onBlur={(e) => handleUpdateDates(md, md.start_date ?? e.target.value, e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                />
              </div>

              {md.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => handleCloseMatchday(md)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1727] hover:bg-emerald-500/15 hover:text-emerald-500 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Close Matchday</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
