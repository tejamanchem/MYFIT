import React, { useEffect, useState } from 'react';
import {
  Home, Users, MessageSquare, Camera, Calendar, Send, CheckCircle2, ArrowLeft, Plus,
} from 'lucide-react';
import { api, useLiveEvents } from '../../lib/api';
import {
  Appointment, CheckIn, Client, DashboardSummary, MessageItem, MessageThread,
} from '../../lib/types';
import { Avatar, Badge } from '../../components/UI';
import { DonutChart } from '../../components/Charts';
import { formatCurrency, formatShortDate, formatTime } from '../../lib/format';

export function AdminMobileApp() {
  const [tab, setTab] = useState<'home' | 'clients' | 'messages' | 'checkins' | 'schedule'>('home');
  const [dash, setDash] = useState<DashboardSummary | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [chatMsgs, setChatMsgs] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = () => {
    api.get<DashboardSummary>('/dashboard').then(setDash);
    api.get<Client[]>('/clients').then(setClients);
    api.get<MessageThread[]>('/messages').then(setThreads);
    api.get<CheckIn[]>('/check-ins?status=all').then(setCheckIns);
    api.get<Appointment[]>('/appointments').then(setAppointments);
  };

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    if (selectedClientId) {
      api.get<MessageItem[]>(`/messages?client_id=${selectedClientId}`).then(setChatMsgs);
    }
  }, [selectedClientId]);

  useLiveEvents(() => {
    loadAll();
    if (selectedClientId) api.get<MessageItem[]>(`/messages?client_id=${selectedClientId}`).then(setChatMsgs);
  });

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedClientId) return;
    await api.post('/messages', { client_id: selectedClientId, sender_role: 'coach', sender_name: 'Teja Sai', body: draft.trim() });
    setDraft('');
    api.get<MessageItem[]>(`/messages?client_id=${selectedClientId}`).then(setChatMsgs);
    flash('Message sent');
  };

  const approveCheckIn = async (ci: CheckIn) => {
    await api.post(`/check-ins/${ci.id}/review`, {
      coach_feedback: feedbackMap[ci.id] || 'Awesome work this week — keep going!',
      send_message: true,
    });
    loadAll();
    flash(`Reviewed ${ci.client_name}`);
  };

  return (
    <div className="relative h-full flex flex-col bg-[#F4F6FA]">
      {/* Dark Coach Header */}
      <header className="bg-sidebar text-white px-4 py-3 flex items-center justify-between shrink-0">
        <div>
          <div className="text-xs text-slate-400 font-medium">MyFit Coach Admin</div>
          <div className="text-base font-extrabold">{dash?.settings?.coach_name || 'Teja Sai'}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Live Sync</span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
        {tab === 'home' && dash && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Leads', val: dash.kpis.leads, target: 'clients' as const },
                { label: 'Plans To Assign', val: dash.kpis.plans_to_assign, target: 'clients' as const },
                { label: 'Unread Messages', val: dash.kpis.messages, target: 'messages' as const },
                { label: 'Check-ins', val: dash.kpis.check_ins, target: 'checkins' as const },
              ].map((k) => (
                <button
                  key={k.label}
                  onClick={() => setTab(k.target)}
                  className="bg-white rounded-2xl p-4 shadow-card border border-slate-200/70 text-left"
                >
                  <div className="text-2xl font-extrabold text-slate-900">{k.val}</div>
                  <div className="text-xs font-medium text-slate-500 mt-1">{k.label}</div>
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-200/70 flex items-center gap-4">
              <DonutChart
                size={96}
                stroke={12}
                centerValue={dash.active_clients.total}
                centerLabel="Active"
                segments={[
                  { value: dash.active_clients.subscription, color: '#3B82F6', label: 'Sub' },
                  { value: dash.active_clients.one_time, color: '#93C5FD', label: 'One' },
                  { value: dash.active_clients.manual, color: '#CBD5E1', label: 'Man' },
                ]}
              />
              <div className="space-y-1.5 text-xs flex-1">
                <div className="font-bold text-slate-900 text-sm">Revenue &amp; Clients</div>
                <div className="text-emerald-600 font-extrabold text-lg">{formatCurrency(dash.sales.total_revenue)}</div>
                <div className="text-slate-500">Sub: <b>{dash.active_clients.subscription}</b> · One-time: <b>{dash.active_clients.one_time}</b></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-200/70 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Quick Actions</div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setTab('checkins')} className="py-2.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-bold">Review Check-ins</button>
                <button onClick={() => setTab('messages')} className="py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">Message Client</button>
              </div>
            </div>
          </>
        )}

        {tab === 'clients' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">All Clients ({clients.length})</h2>
              <Badge tone="green">{clients.filter((c) => c.status === 'active').length} Active</Badge>
            </div>
            {clients.map((c) => (
              <button
                key={c.id}
                onClick={() => { setSelectedClientId(c.id); setTab('messages'); }}
                className="w-full bg-white rounded-2xl p-3.5 shadow-card border border-slate-200/70 flex items-center gap-3 text-left"
              >
                <Avatar initials={c.avatar_initials} color={c.avatar_color} size={40} online={!!c.online} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{c.name}</div>
                  <div className="text-[11px] text-slate-500">{c.status.replace(/_/g, ' ')} · {c.program_label}</div>
                </div>
                <Badge tone={c.status === 'active' ? 'green' : c.status === 'lead' ? 'blue' : 'amber'}>Chat</Badge>
              </button>
            ))}
          </div>
        )}

        {tab === 'messages' && !selectedClientId && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Client Conversations</h2>
            {threads.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedClientId(t.id)}
                className="w-full bg-white rounded-2xl p-3.5 shadow-card border border-slate-200/70 flex items-center gap-3 text-left"
              >
                <Avatar initials={t.avatar_initials} color={t.avatar_color} size={40} online={!!t.online} />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between">
                    <span className="text-sm font-bold text-slate-900 truncate">{t.name}</span>
                    {t.unread_count > 0 && <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">{t.unread_count}</span>}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{t.last_message?.body || 'No messages yet'}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'messages' && selectedClientId && (
          <div className="flex flex-col h-full -m-4">
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center gap-2">
              <button onClick={() => setSelectedClientId(null)} className="text-slate-600"><ArrowLeft className="w-4 h-4" /></button>
              <span className="text-sm font-bold text-slate-900">{threads.find((t) => t.id === selectedClientId)?.name || 'Chat'}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {chatMsgs.map((m) => (
                <div key={m.id} className={`flex ${m.sender_role === 'coach' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs ${m.sender_role === 'coach' ? 'bg-sidebar text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>
                    <div>{m.body}</div>
                    <div className="text-[9px] opacity-60 mt-1">{formatTime(m.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={sendMsg} className="p-3 bg-white border-t border-slate-200 flex gap-2 pb-20">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Reply as coach..." className="flex-1 px-3 py-2 rounded-full bg-slate-100 text-xs focus:outline-none" />
              <button type="submit" className="w-9 h-9 rounded-full bg-coral-500 text-white flex items-center justify-center"><Send className="w-4 h-4" /></button>
            </form>
          </div>
        )}

        {tab === 'checkins' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Check-ins Queue</h2>
            {checkIns.map((ci) => (
              <div key={ci.id} className="bg-white rounded-2xl p-4 shadow-card border border-slate-200/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{ci.client_name}</span>
                  <Badge tone={ci.status === 'pending' ? 'amber' : 'green'}>{ci.status}</Badge>
                </div>
                <div className="text-xs text-slate-500">{formatShortDate(ci.submitted_at)} · <b>{ci.weight_kg} kg</b> · {ci.adherence_pct}% adherence</div>
                <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl">{ci.client_note}</p>
                {ci.status === 'pending' ? (
                  <div className="space-y-2">
                    <input
                      value={feedbackMap[ci.id] || ''}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [ci.id]: e.target.value })}
                      placeholder="Write coach feedback..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <button onClick={() => approveCheckIn(ci)} className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Reply
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded-lg">Feedback: {ci.coach_feedback}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Appointments &amp; Classes</h2>
            {appointments.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl p-3.5 shadow-card border border-slate-200/70 flex items-center gap-3">
                <span className="w-2 h-10 rounded-full shrink-0" style={{ backgroundColor: a.color || '#F25C43' }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{a.title}</div>
                  <div className="text-xs text-slate-500">{formatShortDate(a.date)} · {a.start_time} · {a.location_name}</div>
                </div>
                <Badge tone={a.kind === 'class' ? 'blue' : 'green'}>{a.kind === 'class' ? `${a.booked_count}/${a.capacity}` : '1:1'}</Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg z-30">
          {toast}
        </div>
      )}

      {/* Coach Bottom Nav */}
      <nav className="absolute bottom-3 left-3 right-3 h-14 rounded-2xl bg-sidebar text-slate-400 shadow-elevated flex items-center justify-around px-1 z-20">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'clients', label: 'Clients', icon: Users },
          { id: 'messages', label: 'Chat', icon: MessageSquare },
          { id: 'checkins', label: 'Check-ins', icon: Camera },
          { id: 'schedule', label: 'Calendar', icon: Calendar },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { setTab(item.id as any); setSelectedClientId(null); }}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl transition ${active ? 'text-coral-400' : 'hover:text-white'}`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
