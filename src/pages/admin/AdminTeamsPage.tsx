import React, { useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { TeamStanding } from '../../types';
import { TeamLogo } from '../../components/TeamLogo';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';

interface TeamFormState {
  id?: number;
  name: string;
  short_name: string;
  gamer_name: string;
  gaming_username: string;
  logo: string;
  status: 'active' | 'inactive';
}

const EMPTY_FORM: TeamFormState = {
  name: '',
  short_name: '',
  gamer_name: '',
  gaming_username: '',
  logo: '',
  status: 'active',
};

export const AdminTeamsPage: React.FC = () => {
  const { t, tournament, showToast } = useApp();
  const [teams, setTeams] = useState<TeamStanding[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeamStanding | null>(null);

  const fetchTeams = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.get<TeamStanding[]>(`/tournaments/${tournament.id}/teams`);
      setTeams(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [tournament]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.gamer_name.toLowerCase().includes(q) ||
        item.short_name.toLowerCase().includes(q)
      );
    });
  }, [teams, search, statusFilter]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (team: TeamStanding) => {
    setForm({
      id: team.team_id,
      name: team.name,
      short_name: team.short_name,
      gamer_name: team.gamer_name,
      gaming_username: team.gaming_username ?? '',
      logo: team.logo,
      status: team.status,
    });
    setModalOpen(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = String(reader.result);
          const res = await api.post<{ url: string }>('/admin/upload', { filename: file.name, dataUrl });
          setForm((prev) => ({ ...prev, logo: res.data.url }));
          showToast('Club crest uploaded.', 'success');
        } catch (err: unknown) {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Upload failed.';
          showToast(msg, 'error');
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    try {
      if (form.id) {
        await api.put(`/admin/teams/${form.id}`, form);
        showToast('Team updated.', 'success');
      } else {
        await api.post('/admin/teams', { ...form, tournament_id: tournament.id });
        showToast('Team created.', 'success');
      }
      setModalOpen(false);
      await fetchTeams();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Unable to save team.';
      showToast(msg, 'error');
    }
  };

  const handleToggleStatus = async (team: TeamStanding) => {
    const nextStatus = team.status === 'active' ? 'inactive' : 'active';
    await api.put(`/admin/teams/${team.team_id}`, { status: nextStatus });
    showToast(`Team marked ${nextStatus}.`, 'info');
    await fetchTeams();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/teams/${deleteTarget.team_id}`);
      showToast('Team deleted.', 'success');
      setDeleteTarget(null);
      await fetchTeams();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Cannot delete team.';
      showToast(msg, 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.admin.nav.teams}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {teams.length} / {tournament?.max_teams ?? 16} clubs registered
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={teams.length >= (tournament?.max_teams ?? 16)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.admin.quickActions.addTeam}</span>
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.teams.searchPlaceholder}
            className="w-full rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 ps-9 pe-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="rounded-lg bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
        >
          <option value="all">{t.common.all}</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner rows={6} />
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1727]/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-start">{t.standings.columns.team}</th>
                  <th className="py-3 px-4 text-start">{t.teams.gamer}</th>
                  <th className="py-3 px-4 text-start">{t.teams.psnId}</th>
                  <th className="py-3 px-4 text-center">{t.matches.filterStatus}</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((team) => (
                  <tr key={team.team_id} className="hover:bg-slate-50 dark:hover:bg-[#0B1727]/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <TeamLogo src={team.logo} name={team.name} shortName={team.short_name} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{team.name}</div>
                          <div className="text-xs text-slate-500">{team.short_name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{team.gamer_name}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{team.gaming_username || '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(team)}
                        className={`text-xs font-semibold cursor-pointer ${
                          team.status === 'active' ? 'text-emerald-500' : 'text-slate-400'
                        }`}
                      >
                        {team.status === 'active' ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(team)}
                          className="p-2 rounded-lg text-slate-500 hover:text-[#D4AF37] hover:bg-slate-100 dark:hover:bg-[#0B1727] cursor-pointer"
                          aria-label={t.common.edit}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(team)}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-[#0B1727] cursor-pointer"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
              {form.id ? t.common.edit : t.admin.quickActions.addTeam}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Team Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Short (3-5)</label>
                <input
                  required
                  maxLength={5}
                  value={form.short_name}
                  onChange={(e) => setForm({ ...form, short_name: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">{t.teams.gamer}</label>
                <input
                  required
                  value={form.gamer_name}
                  onChange={(e) => setForm({ ...form, gamer_name: e.target.value })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">{t.teams.psnId}</label>
                <input
                  value={form.gaming_username}
                  onChange={(e) => setForm({ ...form, gaming_username: e.target.value })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <TeamLogo src={form.logo} name={form.name || 'Club'} shortName={form.short_name || 'CLB'} size="lg" />
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:border-[#D4AF37]">
                <Upload className="w-4 h-4 text-[#D4AF37]" />
                <span>{uploading ? t.common.loading : 'Upload Club Crest'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-[#0B1727] cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm font-bold bg-[#D4AF37] text-[#0B1727] cursor-pointer"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Club"
        message={`Are you sure you want to delete ${deleteTarget?.name}? Clubs with match records cannot be deleted.`}
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
