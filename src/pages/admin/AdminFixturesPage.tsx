import React, { useState } from 'react';
import { Calendar, CheckCircle2, Wand2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TeamLogo } from '../../components/TeamLogo';

interface PreviewFixture {
  matchdayNumber: number;
  homeTeamId: number;
  awayTeamId: number;
  matchDatetime: string;
  homeTeam?: { id: number; name: string; short_name: string; logo: string };
  awayTeam?: { id: number; name: string; short_name: string; logo: string };
}

interface PreviewResponse {
  totalMatchdays: number;
  totalMatches: number;
  matchesPerMatchday: number;
  fixtures: PreviewFixture[];
}

export const AdminFixturesPage: React.FC = () => {
  const { t, tournament, showToast, refreshTournament } = useApp();
  const [format, setFormat] = useState<'single_round_robin' | 'double_round_robin'>(
    tournament?.format ?? 'single_round_robin'
  );
  const [startDate, setStartDate] = useState(tournament?.start_date ?? '2026-12-12');
  const [daysBetween, setDaysBetween] = useState(7);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [customDates, setCustomDates] = useState<Record<string, string>>({});
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePreview = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.post<PreviewResponse>('/admin/fixtures/preview', {
        tournament_id: tournament.id,
        format,
        start_date: startDate,
        days_between_matchdays: daysBetween,
      });
      setPreview(res.data);
      setCustomDates({});
      showToast(`Preview generated: ${res.data.totalMatches} matches across ${res.data.totalMatchdays} matchdays.`, 'info');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Preview failed.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSchedule = async () => {
    if (!tournament) return;
    setConfirmSaveOpen(false);
    setLoading(true);
    try {
      const res = await api.post<{ totalMatchdays: number; totalMatches: number }>('/admin/fixtures/generate', {
        tournament_id: tournament.id,
        format,
        start_date: startDate,
        days_between_matchdays: daysBetween,
        custom_match_datetimes: customDates,
      });
      showToast(`Generated ${res.data.totalMatches} matches across ${res.data.totalMatchdays} matchdays.`, 'success');
      setPreview(null);
      await refreshTournament();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Unable to save schedule. Existing completed results protect the schedule.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.fixtures}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Circle Method round-robin generator (15 matchdays / 120 matches single, or 30 matchdays / 240 matches home & away).
        </p>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'single_round_robin' | 'double_round_robin')}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            >
              <option value="single_round_robin">Single Round-Robin (15 Matchdays / 120 Matches)</option>
              <option value="double_round_robin">Double Round-Robin (30 Matchdays / 240 Matches)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Days Between Matchdays
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={daysBetween}
              onChange={(e) => setDaysBetween(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={handlePreview}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>Generate Tournament Schedule</span>
          </button>

          {preview && (
            <button
              type="button"
              disabled={loading}
              onClick={() => setConfirmSaveOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save {preview.totalMatches} Fixtures to Database</span>
            </button>
          )}
        </div>
      </div>

      {preview && (
        <div className="space-y-4">
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            Preview: {preview.totalMatchdays} Matchdays · {preview.matchesPerMatchday} Matches/Round · {preview.totalMatches} Total Matches
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {preview.fixtures.map((f) => {
              const key = `${f.matchdayNumber}-${f.homeTeamId}-${f.awayTeamId}`;
              const val = (customDates[key] ?? f.matchDatetime).slice(0, 16);
              return (
                <div
                  key={key}
                  className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-xs font-mono font-bold text-[#D4AF37] w-14 shrink-0">
                      MD {f.matchdayNumber}
                    </span>
                    <div className="flex items-center gap-2">
                      <TeamLogo src={f.homeTeam?.logo} name={f.homeTeam?.name ?? ''} shortName={f.homeTeam?.short_name} size="xs" />
                      <span className="font-semibold">{f.homeTeam?.name}</span>
                    </div>
                    <span className="text-xs text-slate-400">vs</span>
                    <div className="flex items-center gap-2">
                      <TeamLogo src={f.awayTeam?.logo} name={f.awayTeam?.name ?? ''} shortName={f.awayTeam?.short_name} size="xs" />
                      <span className="font-semibold">{f.awayTeam?.name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="datetime-local"
                      value={val}
                      onChange={(e) => setCustomDates((prev) => ({ ...prev, [key]: `${e.target.value}:00Z` }))}
                      className="rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSaveOpen}
        title="Confirm Schedule Generation"
        message="Saving this schedule will replace unplayed scheduled fixtures for this tournament. If completed results exist, regeneration is blocked automatically."
        onConfirm={handleSaveSchedule}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
};
