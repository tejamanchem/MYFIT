import React, { useEffect, useState } from 'react';
import { Plus, FileText, Video, BookOpen, CheckSquare, Link2, Eye, Trash2, Compass } from 'lucide-react';
import { api } from '../../lib/api';
import { ResourceItem } from '../../lib/types';
import { Badge, Button, Field, SearchInput, inputCls } from '../../components/UI';
import { Modal } from '../../components/Modal';

const TYPE_ICON: Record<string, any> = {
  PDF: FileText,
  Video: Video,
  Guide: BookOpen,
  Checklist: CheckSquare,
  Link: Link2,
};

export function ResourcesPage({ toast }: { toast: (msg: string) => void }) {
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    title: '', type: 'PDF' as ResourceItem['type'], category: 'Nutrition',
    description: '', url_or_meta: '', size_label: '1.5 MB', duration_label: '', tags: 'Guide', in_explore: true,
  });

  const load = () => api.get<ResourceItem[]>('/resources').then(setItems);
  useEffect(() => { load(); }, []);

  const filtered = items.filter((r) => {
    if (catFilter !== 'All' && r.category !== catFilter) return false;
    return `${r.title} ${r.description} ${r.category}`.toLowerCase().includes(search.toLowerCase());
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/resources', {
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      in_explore: form.in_explore ? 1 : 0,
    });
    setModal(false);
    setForm({ title: '', type: 'PDF', category: 'Nutrition', description: '', url_or_meta: '', size_label: '1.5 MB', duration_label: '', tags: 'Guide', in_explore: true });
    load();
    toast('Resource added');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resources Library</h1>
          <p className="text-xs text-slate-500 mt-0.5">Upload guides, PDFs, coaching videos, and checklists to share in chat or Explore.</p>
        </div>
        <Button variant="primary" onClick={() => setModal(true)}>
          <Plus className="w-4 h-4" /> Add Resource
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search resources..." className="w-72" />
        <div className="flex gap-1.5">
          {['All', 'Nutrition', 'Fitness', 'Wellness'].map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${catFilter === c ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((r) => {
          const Icon = TYPE_ICON[r.type] || FileText;
          return (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.type === 'Video' ? 'bg-blue-50 text-blue-600' : r.type === 'PDF' ? 'bg-coral-50 text-coral-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={r.in_explore ? 'green' : 'slate'}>{r.in_explore ? 'In Explore' : 'Private'}</Badge>
                  <button onClick={async () => { await api.del(`/resources/${r.id}`); load(); toast('Resource deleted'); }} className="p-1 text-slate-400 hover:text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{r.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{r.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="blue">{r.type}</Badge>
                <Badge tone="slate">{r.category}</Badge>
                {(r.tags || []).map((t) => <Badge key={t} tone="slate">{t}</Badge>)}
              </div>
              <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {r.views_count} views</span>
                <button
                  onClick={async () => { await api.put(`/resources/${r.id}`, { in_explore: r.in_explore ? 0 : 1 }); load(); toast('Updated Explore visibility'); }}
                  className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5" /> {r.in_explore ? 'Hide from Explore' : 'Publish to Explore'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modal} title="Add New Resource" onClose={() => setModal(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Field label="Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Dining Out Macro Survival Guide" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}><option>PDF</option><option>Video</option><option>Guide</option><option>Checklist</option><option>Link</option></select></Field>
            <Field label="Category"><select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Nutrition</option><option>Fitness</option><option>Wellness</option></select></Field>
          </div>
          <Field label="URL / File Reference"><input className={inputCls} value={form.url_or_meta} onChange={(e) => setForm({ ...form, url_or_meta: e.target.value })} placeholder="https://..." /></Field>
          <Field label="Description"><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={form.in_explore} onChange={(e) => setForm({ ...form, in_explore: e.target.checked })} />
            Publish immediately in Client App Explore tab
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Resource</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
