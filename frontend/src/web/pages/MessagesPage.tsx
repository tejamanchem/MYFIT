import React, { useEffect, useRef, useState } from 'react';
import { Send, Megaphone, Settings2, Paperclip, FileText, Video, CheckCircle2, Plus } from 'lucide-react';
import { api, useLiveEvents } from '../../lib/api';
import { Broadcast, MessageItem, MessageThread } from '../../lib/types';
import { Avatar, Badge, Button, Field, SearchInput, inputCls } from '../../components/UI';
import { Modal } from '../../components/Modal';
import { formatTime, formatShortDate } from '../../lib/format';

export function MessagesPage({
  subTab,
  onSubTabChange,
  initialClientId,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  initialClientId?: number | null;
  toast: (msg: string) => void;
}) {
  const tab = subTab || 'direct';
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedId, setSelectedId] = useState<number>(initialClientId || 1);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [broadcastModal, setBroadcastModal] = useState(false);
  const [bForm, setBForm] = useState({ title: '', segment: 'all_active', channel: 'in_app', body: '', scheduled_for: '' });
  const [cfg, setCfg] = useState<any>({});
  const endRef = useRef<HTMLDivElement>(null);

  const loadThreads = () => api.get<MessageThread[]>('/messages').then(setThreads);
  const loadMsgs = (cid: number) => api.get<MessageItem[]>(`/messages?client_id=${cid}`).then(setMessages);
  const loadBroadcasts = () => api.get<Broadcast[]>('/broadcasts').then(setBroadcasts);
  const loadCfg = () => api.get<any>('/config/messaging_config').then(setCfg);

  useEffect(() => {
    loadThreads();
    loadBroadcasts();
    loadCfg();
  }, []);

  useEffect(() => {
    if (initialClientId) setSelectedId(initialClientId);
  }, [initialClientId]);

  useEffect(() => {
    if (selectedId) {
      loadMsgs(selectedId);
      api.post(`/messages/${selectedId}/read`).then(loadThreads);
    }
  }, [selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useLiveEvents((evt) => {
    if (evt.type === 'messages') {
      loadThreads();
      if (evt.payload?.client_id === selectedId || !evt.payload?.client_id) loadMsgs(selectedId);
    }
    if (evt.type === 'broadcasts') loadBroadcasts();
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedId) return;
    await api.post('/messages', {
      client_id: selectedId,
      sender_role: 'coach',
      sender_name: 'Teja Sai',
      body: draft.trim(),
    });
    setDraft('');
    await loadMsgs(selectedId);
    await loadThreads();
  };

  const handleSendResource = async () => {
    await api.post('/messages', {
      client_id: selectedId,
      sender_role: 'coach',
      sender_name: 'Teja Sai',
      body: 'Healthy eating tips.pdf',
      attachment_type: 'pdf',
      attachment_label: 'Healthy eating tips.pdf',
    });
    await loadMsgs(selectedId);
    toast('Attached Healthy eating tips.pdf');
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/broadcasts', bForm);
    setBroadcastModal(false);
    setBForm({ title: '', segment: 'all_active', channel: 'in_app', body: '', scheduled_for: '' });
    await loadBroadcasts();
    toast(bForm.scheduled_for ? 'Broadcast scheduled!' : 'Broadcast sent to clients!');
  };

  const saveCfg = async () => {
    await api.put('/config/messaging_config', cfg);
    toast('Messaging configuration saved');
  };

  const activeThread = threads.find((t) => t.id === selectedId);
  const filteredThreads = threads.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="h-[calc(100vh-52px)] flex flex-col bg-white">
      {/* Sub-tab header */}
      <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          {[
            { id: 'direct', label: 'Direct Messages', icon: Send },
            { id: 'broadcast', label: 'Broadcast', icon: Megaphone },
            { id: 'configuration', label: 'Configuration', icon: Settings2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSubTabChange(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
        {tab === 'broadcast' && (
          <Button variant="coral" size="sm" onClick={() => setBroadcastModal(true)}>
            <Plus className="w-4 h-4" /> New Broadcast
          </Button>
        )}
      </div>

      {tab === 'direct' && (
        <div className="flex-1 flex min-h-0">
          <div className="w-[320px] border-r border-slate-200 flex flex-col">
            <div className="p-3 border-b border-slate-100">
              <SearchInput value={search} onChange={setSearch} placeholder="Search conversations..." />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredThreads.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                    selectedId === t.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar initials={t.avatar_initials} color={t.avatar_color} size={40} online={!!t.online} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">{t.name}</span>
                      {t.unread_count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">{t.unread_count}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {t.last_message ? t.last_message.body : 'No messages yet'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-slate-50/70 min-w-0">
            {activeThread && (
              <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar initials={activeThread.avatar_initials} color={activeThread.avatar_color} size={38} online={!!activeThread.online} />
                  <div>
                    <div className="text-sm font-bold text-slate-900">{activeThread.name}</div>
                    <div className="text-xs text-slate-500">{activeThread.online ? 'Online now' : 'Last seen recently'} · {activeThread.program_label}</div>
                  </div>
                </div>
                <Badge tone="green">Synced w/ Client App</Badge>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.map((m) => {
                const isCoach = m.sender_role === 'coach';
                return (
                  <div key={m.id} className={`flex ${isCoach ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${isCoach ? 'bg-slate-900 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'}`}>
                      {m.attachment_type === 'video' && (
                        <div className="mb-2 rounded-xl bg-slate-800 text-white h-28 w-52 flex flex-col items-center justify-center gap-1">
                          <Video className="w-6 h-6 text-coral-400" />
                          <span className="text-[11px] opacity-80">{m.attachment_label}</span>
                        </div>
                      )}
                      {m.attachment_type === 'pdf' && (
                        <div className={`flex items-center gap-2 mb-1 p-2 rounded-lg ${isCoach ? 'bg-white/10' : 'bg-coral-50 text-coral-700'}`}>
                          <FileText className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-semibold truncate">{m.attachment_label}</span>
                        </div>
                      )}
                      <div className="whitespace-pre-wrap leading-relaxed">{m.body}</div>
                      <div className={`text-[10px] mt-1 ${isCoach ? 'text-slate-400 text-right' : 'text-slate-400'}`}>
                        {formatTime(m.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-200 flex items-center gap-2">
              <button
                type="button"
                onClick={handleSendResource}
                className="p-2.5 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-coral-500 transition"
                title="Attach Healthy eating tips.pdf"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message to client..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
              />
              <Button type="submit" variant="coral" size="lg" className="!rounded-xl">
                <Send className="w-4 h-4" /> Send
              </Button>
            </form>
          </div>
        </div>
      )}

      {tab === 'broadcast' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card">
                <div className="text-xs text-slate-500">Total Broadcasts</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{broadcasts.length}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card">
                <div className="text-xs text-slate-500">Avg Open Rate</div>
                <div className="text-2xl font-bold text-emerald-600 mt-1">
                  {broadcasts.filter((b) => b.status === 'sent').length
                    ? Math.round(broadcasts.filter((b) => b.status === 'sent').reduce((a, b) => a + b.open_rate, 0) / broadcasts.filter((b) => b.status === 'sent').length)
                    : 0}%
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card">
                <div className="text-xs text-slate-500">Scheduled</div>
                <div className="text-2xl font-bold text-blue-600 mt-1">{broadcasts.filter((b) => b.status === 'scheduled').length}</div>
              </div>
            </div>

            <div className="space-y-3">
              {broadcasts.map((b) => (
                <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{b.title}</h3>
                        <Badge tone={b.status === 'sent' ? 'green' : 'amber'}>{b.status}</Badge>
                        <Badge tone="blue">{b.segment.replace(/_/g, ' ')}</Badge>
                      </div>
                      <p className="text-sm text-slate-600 mt-2">{b.body}</p>
                      <div className="flex items-center gap-4 text-xs text-slate-400 mt-3">
                        <span>Channel: <b className="text-slate-600 uppercase">{b.channel.replace(/_/g, ' + ')}</b></span>
                        <span>Recipients: <b className="text-slate-600">{b.recipient_count}</b></span>
                        {b.status === 'sent' && <span>Open Rate: <b className="text-emerald-600">{b.open_rate}%</b></span>}
                        <span>{b.scheduled_for ? `Scheduled ${formatShortDate(b.scheduled_for)}` : `Sent ${formatShortDate(b.created_at)}`}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'configuration' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Messaging Configuration</h2>
            <Field label="Default Welcome Message">
              <textarea rows={3} className={inputCls} value={cfg.welcome_message || ''} onChange={(e) => setCfg({ ...cfg, welcome_message: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={!!cfg.auto_reply_enabled} onChange={(e) => setCfg({ ...cfg, auto_reply_enabled: e.target.checked })} />
              Enable away / quiet-hours auto-reply
            </label>
            <Field label="Auto-reply Text">
              <textarea rows={2} className={inputCls} value={cfg.auto_reply_text || ''} onChange={(e) => setCfg({ ...cfg, auto_reply_text: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Quiet Hours Start"><input type="time" className={inputCls} value={cfg.quiet_hours_start || '22:00'} onChange={(e) => setCfg({ ...cfg, quiet_hours_start: e.target.value })} /></Field>
              <Field label="Quiet Hours End"><input type="time" className={inputCls} value={cfg.quiet_hours_end || '07:00'} onChange={(e) => setCfg({ ...cfg, quiet_hours_end: e.target.value })} /></Field>
            </div>
            <Field label="Coach Signature"><input className={inputCls} value={cfg.signature || ''} onChange={(e) => setCfg({ ...cfg, signature: e.target.value })} /></Field>
            <div className="flex gap-6 text-sm text-slate-700 pt-1">
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!cfg.allow_client_media} onChange={(e) => setCfg({ ...cfg, allow_client_media: e.target.checked })} /> Allow video/PDF uploads</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!cfg.read_receipts} onChange={(e) => setCfg({ ...cfg, read_receipts: e.target.checked })} /> Read receipts</label>
            </div>
            <div className="pt-2">
              <Button variant="primary" onClick={saveCfg}><CheckCircle2 className="w-4 h-4" /> Save Configuration</Button>
            </div>
          </div>
        </div>
      )}

      <Modal open={broadcastModal} title="Create Broadcast Message" subtitle="Send immediately to client inboxes or schedule ahead" onClose={() => setBroadcastModal(false)}>
        <form onSubmit={handleBroadcast} className="space-y-4">
          <Field label="Broadcast Title"><input required className={inputCls} value={bForm.title} onChange={(e) => setBForm({ ...bForm, title: e.target.value })} placeholder="e.g. Weekly Accountability Check!" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target Segment">
              <select className={inputCls} value={bForm.segment} onChange={(e) => setBForm({ ...bForm, segment: e.target.value })}>
                <option value="all_active">All Active Clients</option>
                <option value="leads">Leads</option>
                <option value="in_trial">In Trial</option>
                <option value="plans_to_update">Plans To Update</option>
                <option value="completing_soon">Completing Soon</option>
                <option value="payment_pending">Payment Pending</option>
              </select>
            </Field>
            <Field label="Delivery Channel">
              <select className={inputCls} value={bForm.channel} onChange={(e) => setBForm({ ...bForm, channel: e.target.value })}>
                <option value="in_app">In-App Message</option>
                <option value="push">Push Notification</option>
                <option value="in_app_email">In-App + Email</option>
              </select>
            </Field>
          </div>
          <Field label="Message Body"><textarea required rows={4} className={inputCls} value={bForm.body} onChange={(e) => setBForm({ ...bForm, body: e.target.value })} placeholder="Write your announcement..." /></Field>
          <Field label="Schedule For (optional — leave blank to send now)"><input type="date" className={inputCls} value={bForm.scheduled_for} onChange={(e) => setBForm({ ...bForm, scheduled_for: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setBroadcastModal(false)}>Cancel</Button>
            <Button type="submit" variant="coral">{bForm.scheduled_for ? 'Schedule Broadcast' : 'Send Now'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
