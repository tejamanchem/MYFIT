import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Clock, Settings2, Plus, Trash2, User } from 'lucide-react';
import { api, useLiveEvents } from '../../lib/api';
import { CheckIn } from '../../lib/types';
import { Badge, Button, EmptyState, Field, inputCls } from '../../components/UI';
import { formatShortDate } from '../../lib/format';

export function CheckInsPage({ toast }: { toast: (msg: string) => void }) {
  const [items, setItems] = useState<CheckIn[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'reviewed'>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [sendMsg, setSendMsg] = useState(true);
  const [showConfig, setShowConfig] = useState(false);
  const [cfg, setCfg] = useState<any>({ frequency: 'Weekly', due_day: 'Sunday', require_photos: true, questions: [] });
  const [newQ, setNewQ] = useState('');

  const load = async () => {
    const data = await api.get<CheckIn[]>(`/check-ins?status=${filter}`);
    setItems(data);
    if (!selectedId && data.length) setSelectedId(data[0].id);
  };

  useEffect(() => {
    load();
    api.get<any>('/config/checkin_config').then(setCfg);
  }, [filter]);

  useLiveEvents((evt) => {
    if (evt.type === 'check_ins') load();
  });

  const selected = items.find((c) => c.id === selectedId) || null;
  useEffect(() => {
    if (selected) setFeedback(selected.coach_feedback || '');
  }, [selected?.id]);

  const handleReview = async () => {
    if (!selected) return;
    await api.post(`/check-ins/${selected.id}/review`, {
      coach_feedback: feedback || 'Great job this week — keep up the consistency!',
      send_message: sendMsg,
    });
    await load();
    toast(`Check-in reviewed for ${selected.client_name}`);
  };

  const saveConfig = async () => {
    await api.put('/config/checkin_config', cfg);
    setShowConfig(false);
    toast('Check-in form configuration updated');
  };

  return (
    <div className="flex h-[calc(100vh-52px)] bg-white overflow-hidden">
      {/* Left Queue */}
      <div className="w-[340px] shrink-0 border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Check-ins ({items.length})</h2>
            <button onClick={() => setShowConfig(!showConfig)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" title="Configure Form">
              <Settings2 className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-1.5">
            {(['all', 'pending', 'reviewed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition ${
                  filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {items.map((ci) => (
            <button
              key={ci.id}
              onClick={() => { setShowConfig(false); setSelectedId(ci.id); }}
              className={`w-full p-4 text-left transition ${selectedId === ci.id && !showConfig ? 'bg-blue-50/70 border-l-2 border-blue-600' : 'hover:bg-slate-50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 truncate">{ci.client_name}</span>
                <Badge tone={ci.status === 'pending' ? 'amber' : 'green'}>
                  {ci.status === 'pending' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                  {ci.status}
                </Badge>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {formatShortDate(ci.submitted_at)} · {ci.weight_kg} kg · {ci.adherence_pct}% adherence
              </div>
              <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{ci.client_note}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Right Pane */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50 p-6">
        {showConfig ? (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Check-in Form Configuration</h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Frequency">
                <select className={inputCls} value={cfg.frequency} onChange={(e) => setCfg({ ...cfg, frequency: e.target.value })}>
                  <option>Weekly</option>
                  <option>Bi-Weekly</option>
                  <option>Monthly</option>
                </select>
              </Field>
              <Field label="Due Day">
                <select className={inputCls} value={cfg.due_day} onChange={(e) => setCfg({ ...cfg, due_day: e.target.value })}>
                  {['Monday', 'Wednesday', 'Friday', 'Saturday', 'Sunday'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={!!cfg.require_photos} onChange={(e) => setCfg({ ...cfg, require_photos: e.target.checked })} />
              Require progress photos (Front / Side / Back)
            </label>
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-2">Check-in Questions</div>
              <div className="space-y-2 mb-3">
                {(cfg.questions || []).map((q: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 text-sm">
                    <span className="flex-1">{q}</span>
                    <button onClick={() => setCfg({ ...cfg, questions: cfg.questions.filter((_: any, i: number) => i !== idx) })} className="text-slate-400 hover:text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input className={inputCls} value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Add a custom question..." />
                <Button variant="secondary" onClick={() => { if (newQ.trim()) { setCfg({ ...cfg, questions: [...(cfg.questions || []), newQ.trim()] }); setNewQ(''); } }}>
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>
            </div>
            <Button variant="primary" onClick={saveConfig}>Save Check-in Form</Button>
          </div>
        ) : !selected ? (
          <EmptyState icon={<Camera className="w-8 h-8" />} title="Select a check-in to review" />
        ) : (
          <div className="max-w-3xl mx-auto space-y-5 animate-fade-up">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{selected.client_name}</h1>
                  <p className="text-xs text-slate-500">Submitted {formatShortDate(selected.submitted_at)}</p>
                </div>
                <Badge tone={selected.status === 'pending' ? 'amber' : 'green'} className="text-xs px-3 py-1">
                  {selected.status === 'pending' ? 'Needs Review' : 'Reviewed'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-5">
                {[
                  { label: 'Weight', val: `${selected.weight_kg} kg` },
                  { label: 'Body Fat', val: `${selected.body_fat_pct}%` },
                  { label: 'Waist', val: `${selected.waist_cm} cm` },
                  { label: 'Sleep', val: `${selected.sleep_hrs} h` },
                  { label: 'Energy', val: `${selected.energy_score}/10` },
                  { label: 'Adherence', val: `${selected.adherence_pct}%` },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-slate-50 p-3 text-center">
                    <div className="text-[11px] text-slate-500">{m.label}</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">{m.val}</div>
                  </div>
                ))}
              </div>

              {/* Photo comparison silhouettes */}
              <div className="mb-5">
                <div className="text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Progress Photos</div>
                <div className="grid grid-cols-3 gap-3">
                  {(selected.photo_labels || ['Front', 'Side', 'Back']).map((lbl, idx) => (
                    <div key={idx} className="relative h-44 rounded-xl bg-gradient-to-b from-slate-200 to-slate-400 flex flex-col items-center justify-center text-white overflow-hidden">
                      <User className="w-16 h-16 opacity-60" />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/70 text-[10px] font-semibold">
                        {lbl}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <div className="text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">Client Note</div>
                <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl leading-relaxed">{selected.client_note}</p>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-5">
                <Field label="Coach Feedback">
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Celebrate wins, suggest macro or weight tweaks for next week..."
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input type="checkbox" checked={sendMsg} onChange={(e) => setSendMsg(e.target.checked)} />
                    Also deliver feedback to client Direct Messages
                  </label>
                  <Button variant="coral" onClick={handleReview}>
                    <CheckCircle2 className="w-4 h-4" /> Mark Reviewed &amp; Send
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
