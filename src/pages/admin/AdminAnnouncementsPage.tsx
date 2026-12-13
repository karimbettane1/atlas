import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Announcement, AnnouncementPriority } from '../../types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { formatMatchDate } from '../../utils/formatters';

interface AnnouncementForm {
  id?: number;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  status: 'draft' | 'published';
  published_at: string;
}

const EMPTY: AnnouncementForm = {
  title: '',
  content: '',
  priority: 'normal',
  status: 'published',
  published_at: new Date().toISOString().slice(0, 16),
};

export const AdminAnnouncementsPage: React.FC = () => {
  const { t, tournament, language, showToast } = useApp();
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AnnouncementForm>(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const fetchItems = async () => {
    if (!tournament) return;
    setLoading(true);
    try {
      const res = await api.get<Announcement[]>(`/admin/announcements?tournament_id=${tournament.id}`);
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [tournament]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tournament) return;
    try {
      const payload = {
        ...form,
        tournament_id: tournament.id,
        published_at: form.published_at.endsWith('Z') ? form.published_at : `${form.published_at}:00Z`,
      };
      if (form.id) {
        await api.put(`/admin/announcements/${form.id}`, payload);
        showToast('Announcement updated.', 'success');
      } else {
        await api.post('/admin/announcements', payload);
        showToast('Announcement published.', 'success');
      }
      setModalOpen(false);
      await fetchItems();
    } catch {
      showToast('Unable to save announcement.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/admin/announcements/${deleteTarget.id}`);
    showToast('Announcement deleted.', 'success');
    setDeleteTarget(null);
    await fetchItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">
            {t.admin.nav.announcements}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Publish official tournament bulletins and schedule updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm(EMPTY);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.admin.quickActions.publishAnnouncement}</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner rows={4} />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5 flex items-start justify-between gap-4"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.announcements.priorities[item.priority]} · {item.status} · {formatMatchDate(item.published_at, language)}
                </div>
                <h2 className="mt-1 text-base font-display font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{item.content}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: item.id,
                      title: item.title,
                      content: item.content,
                      priority: item.priority,
                      status: item.status,
                      published_at: item.published_at.slice(0, 16),
                    });
                    setModalOpen(true);
                  }}
                  className="p-2 text-slate-400 hover:text-[#D4AF37] cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="p-2 text-slate-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <h2 className="text-lg font-display font-bold">{form.id ? t.common.edit : t.admin.quickActions.publishAnnouncement}</h2>

            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Content</label>
              <textarea
                required
                rows={4}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as AnnouncementPriority })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Publish Date</label>
                <input
                  type="datetime-local"
                  value={form.published_at}
                  onChange={(e) => setForm({ ...form, published_at: e.target.value })}
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-2 py-2 text-xs"
                />
              </div>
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
        title="Delete Announcement"
        message={`Delete "${deleteTarget?.title}" permanently?`}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
