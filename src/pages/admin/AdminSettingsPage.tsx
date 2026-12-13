import React, { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Language, TournamentStatus } from '../../types';
import { TeamLogo } from '../../components/TeamLogo';

interface AuditLogRow {
  id: number;
  user_email: string | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  created_at: string;
}

export const AdminSettingsPage: React.FC = () => {
  const { t, tournament, refreshTournament, showToast } = useApp();

  const [name, setName] = useState('');
  const [logo, setLogo] = useState('/icon.svg');
  const [season, setSeason] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [format, setFormat] = useState<'single_round_robin' | 'double_round_robin'>('single_round_robin');
  const [maxTeams, setMaxTeams] = useState(16);
  const [pointsWin, setPointsWin] = useState(3);
  const [pointsDraw, setPointsDraw] = useState(1);
  const [pointsLoss, setPointsLoss] = useState(0);
  const [tieBreakH2H, setTieBreakH2H] = useState(true);
  const [status, setStatus] = useState<TournamentStatus>('in_progress');
  const [defaultLang, setDefaultLang] = useState<Language>('en');
  const [timezone, setTimezone] = useState('Africa/Casablanca');
  const [rules, setRules] = useState<Record<string, string>>({});
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});

  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  useEffect(() => {
    if (!tournament) return;
    setName(tournament.name);
    setLogo(tournament.logo || '/icon.svg');
    setSeason(tournament.season);
    setStartDate(tournament.start_date ?? '');
    setEndDate(tournament.end_date ?? '');
    setFormat(tournament.format);
    setMaxTeams(tournament.max_teams);
    setPointsWin(tournament.points_win);
    setPointsDraw(tournament.points_draw);
    setPointsLoss(tournament.points_loss);
    setTieBreakH2H(Boolean(tournament.tie_break_head_to_head));
    setStatus(tournament.status);
    setDefaultLang(tournament.default_language);
    setTimezone(tournament.timezone);
    setRules(tournament.rules || {});
    setSocialLinks(tournament.social_links || {});
  }, [tournament]);

  useEffect(() => {
    api.get<AuditLogRow[]>('/admin/audit-logs').then((res) => setAuditLogs(res.data));
  }, []);

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.post<{ url: string }>('/admin/upload', {
          filename: file.name,
          dataUrl: String(reader.result),
        });
        setLogo(res.data.url);
        showToast('Tournament logo uploaded.', 'success');
      } catch {
        showToast('Logo upload failed.', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    try {
      await api.put('/admin/settings', {
        tournament_id: tournament.id,
        name,
        logo,
        season,
        start_date: startDate || null,
        end_date: endDate || null,
        format,
        max_teams: maxTeams,
        points_win: pointsWin,
        points_draw: pointsDraw,
        points_loss: pointsLoss,
        tie_break_head_to_head: tieBreakH2H,
        status,
        default_language: defaultLang,
        timezone,
        rules,
        social_links: socialLinks,
      });
      await refreshTournament();
      showToast('Tournament settings and regulations saved.', 'success');
    } catch {
      showToast('Failed to save settings.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.settings}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure competition parameters, scoring, official regulations, and administrator security.
        </p>
      </div>

      <form
        onSubmit={handleSaveSettings}
        className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6 space-y-6"
      >
        <div className="flex items-center gap-4">
          <TeamLogo src={logo} name={name || 'ATLAS LEAGUE'} shortName="ATL" size="lg" />
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
            <Upload className="w-4 h-4 text-[#D4AF37]" />
            <span>Upload Tournament Logo</span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleUploadLogo} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Tournament Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{t.common.season}</label>
            <input
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TournamentStatus)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            >
              <option value="draft">{t.tournamentStatuses.draft}</option>
              <option value="upcoming">{t.tournamentStatuses.upcoming}</option>
              <option value="in_progress">{t.tournamentStatuses.in_progress}</option>
              <option value="completed">{t.tournamentStatuses.completed}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Timezone</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Max Teams</label>
            <input
              type="number"
              min={2}
              max={32}
              value={maxTeams}
              onChange={(e) => setMaxTeams(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Points Win</label>
            <input
              type="number"
              value={pointsWin}
              onChange={(e) => setPointsWin(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Points Draw</label>
            <input
              type="number"
              value={pointsDraw}
              onChange={(e) => setPointsDraw(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Points Loss</label>
            <input
              type="number"
              value={pointsLoss}
              onChange={(e) => setPointsLoss(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={tieBreakH2H}
                onChange={(e) => setTieBreakH2H(e.target.checked)}
                className="rounded border-slate-400"
              />
              <span>Head-to-Head Tiebreaker</span>
            </label>
          </div>
        </div>

        {/* Official Rules Editor */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-display font-bold">{t.rules.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(t.rules.sections).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium mb-1">{label}</label>
                <textarea
                  rows={3}
                  value={rules[key] ?? ''}
                  onChange={(e) => setRules((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Settings & Rules</span>
        </button>
      </form>

      {/* Audit Logs */}
      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-base font-display font-bold mb-3">Recent Administrator Audit Log</h2>
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold text-[#D4AF37]">{log.action}</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {' '}
                  · {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                </span>
              </div>
              <span className="text-slate-400 tabular-nums shrink-0">{log.created_at}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
