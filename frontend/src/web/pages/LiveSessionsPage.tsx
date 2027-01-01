import React, { useEffect, useState } from 'react';
import { Radio, Plus, Play, Square, Users, Send, ExternalLink, Trash2, Video } from 'lucide-react';
import { api, useLiveEvents } from '../../lib/api';
import { Badge, Button, Field, inputCls } from '../../components/UI';
import { Modal } from '../../components/Modal';

export interface LiveSessionItem {
  id: number;
  title: string;
  session_type: string;
  host_name: string;
  stream_room_url: string;
  status: 'scheduled' | 'live' | 'ended';
  scheduled_start: string;
  max_participants: number;
  active_count: number;
  notes: string;
  participants: { id: number; participant_name: string; role: string; status: string; joined_at: string }[];
  messages: { id: number; sender_name: string; sender_role: string; body: string; created_at: string }[];
}

export function LiveSessionsPage({ toast }: { toast: (msg: string) => void }) {
  const [sessions, setSessions] = useState<LiveSessionItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [chatDraft, setChatDraft] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    session_type: 'group_class',
    max_participants: 25,
    status: 'live',
    notes: '',
  });

  const load = async () => {
    const data = await api.get<LiveSessionItem[]>('/live-sessions');
    setSessions(data);
    if (!selectedId && data.length) setSelectedId(data[0].id);
  };

  useEffect(() => { load(); }, []);
  useLiveEvents((evt) => {
    if (evt.type === 'live_sessions') load();
  });

  const selected = sessions.find((s) => s.id === selectedId) || null;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await api.post<LiveSessionItem>('/live-sessions', form);
    setCreateOpen(false);
    setForm({ title: '', session_type: 'group_class', max_participants: 25, status: 'live', notes: '' });
    await load();
    setSelectedId(created.id);
    toast(created.status === 'live' ? 'Live session started!' : 'Live session scheduled!');
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !chatDraft.trim()) return;
    await api.post(`/live-sessions/${selected.id}/chat`, {
      sender_name: 'Teja Sai',
      sender_role: 'coach',
      body: chatDraft.trim(),
    });
    setChatDraft('');
    load();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-6 h-6 text-rose-500" /> Live Sessions &amp; Streaming Rooms
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Run real-time group workouts and 1-on-1 calls with live attendance tracking and room chat stored in PostgreSQL.
          </p>
        </div>
        <Button variant="coral" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Start / Schedule Live Session
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
        <div className="space-y-2.5">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`w-full text-left p-4 rounded-2xl border transition shadow-card ${
                selectedId === s.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-sm truncate">{s.title}</span>
                <Badge tone={s.status === 'live' ? 'red' : s.status === 'scheduled' ? 'blue' : 'slate'}>
                  {s.status === 'live' ? '● LIVE' : s.status}
                </Badge>
              </div>
              <div className={`text-xs flex items-center gap-3 ${selectedId === s.id ? 'text-slate-300' : 'text-slate-500'}`}>
                <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {s.active_count}/{s.max_participants}</span>
                <span className="capitalize">{s.session_type.replace('_', ' ')}</span>
              </div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="bg-gradient-to-r from-sidebar via-slate-900 to-coral-700 p-6 text-white flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${selected.status === 'live' ? 'bg-rose-500 text-white animate-pulse' : 'bg-white/15 text-white'}`}>
                    {selected.status === 'live' ? '● LIVE NOW' : selected.status.toUpperCase()}
                  </span>
                  <span className="text-xs text-white/75">Host: {selected.host_name}</span>
                </div>
                <h2 className="text-xl font-extrabold">{selected.title}</h2>
                <p className="text-xs text-white/80 mt-1">{selected.notes || 'Ready for live coaching.'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.status !== 'live' && selected.status !== 'ended' && (
                  <Button variant="coral" size="sm" onClick={async () => { await api.post(`/live-sessions/${selected.id}/start`); load(); toast('Session is now LIVE'); }}>
                    <Play className="w-3.5 h-3.5" /> Go Live
                  </Button>
                )}
                {selected.status === 'live' && (
                  <Button variant="danger" size="sm" onClick={async () => { await api.post(`/live-sessions/${selected.id}/end`); load(); toast('Session ended'); }}>
                    <Square className="w-3.5 h-3.5" /> End
                  </Button>
                )}
                <a href={selected.stream_room_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-100">
                  <Video className="w-3.5 h-3.5 text-coral-500" /> Open Video Room <ExternalLink className="w-3 h-3" />
                </a>
                <Button variant="ghost" size="sm" className="!text-white/70 hover:!text-white hover:!bg-white/10" onClick={async () => { await api.del(`/live-sessions/${selected.id}`); setSelectedId(null); load(); toast('Session deleted'); }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] divide-y md:divide-y-0 md:divide-x divide-slate-200">
              <div className="p-4 space-y-2.5 bg-slate-50/50">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Participants ({selected.participants.filter((p) => p.status === 'joined').length} active)
                </div>
                {selected.participants.length === 0 ? (
                  <div className="text-xs text-slate-400 py-4">No participants yet.</div>
                ) : (
                  selected.participants.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-white border border-slate-100">
                      <span className="font-semibold text-slate-800 truncate">{p.participant_name}</span>
                      <Badge tone={p.status === 'joined' ? 'green' : 'slate'}>{p.status}</Badge>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-col h-[340px]">
                <div className="px-4 py-2.5 border-b border-slate-100 text-xs font-bold text-slate-600">
                  Live Room Chat (Real-Time SSE)
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {selected.messages.length === 0 ? (
                    <div className="text-xs text-slate-400 text-center py-8">Start the conversation with your live attendees.</div>
                  ) : (
                    selected.messages.map((m) => (
                      <div key={m.id} className={`flex flex-col ${m.sender_role === 'coach' ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-slate-400 px-1 mb-0.5">{m.sender_name}</span>
                        <div className={`px-3 py-2 rounded-2xl text-xs max-w-[80%] ${m.sender_role === 'coach' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-800'}`}>
                          {m.body}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={sendChat} className="p-3 border-t border-slate-100 flex gap-2">
                  <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} placeholder="Send announcement to room..." className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-blue-500" />
                  <Button type="submit" variant="coral" size="sm"><Send className="w-3.5 h-3.5" /> Send</Button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal open={createOpen} title="Create Live Coaching Session" onClose={() => setCreateOpen(false)}>
        <form onSubmit={create} className="space-y-3.5">
          <Field label="Session Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Morning Mobility Live" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Type"><select className={inputCls} value={form.session_type} onChange={(e) => setForm({ ...form, session_type: e.target.value })}><option value="group_class">Group Class</option><option value="one_on_one">1-on-1 Call</option></select></Field>
            <Field label="Max Attendees"><input type="number" className={inputCls} value={form.max_participants} onChange={(e) => setForm({ ...form, max_participants: Number(e.target.value) })} /></Field>
            <Field label="Launch"><select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="live">Go Live Now</option><option value="scheduled">Schedule Later</option></select></Field>
          </div>
          <Field label="Session Notes"><textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Create Session</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
