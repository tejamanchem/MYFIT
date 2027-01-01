import React, { useEffect, useState } from 'react';
import { Calendar, Users, Video, MapPin, Settings2, Plus, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../../lib/api';
import { Appointment, LocationItem } from '../../lib/types';
import { Badge, Button, Field, inputCls } from '../../components/UI';
import { Modal } from '../../components/Modal';
import { formatShortDate } from '../../lib/format';

export function AppointmentsPage({
  subTab,
  onSubTabChange,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  toast: (msg: string) => void;
}) {
  const tab = subTab || 'calendar';
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [cfg, setCfg] = useState<any>({ timezone: 'Asia/Kolkata (IST)', buffer_mins: 15, cancellation_window_hrs: 12, auto_confirm: true, working_hours: [] });
  const [apptModal, setApptModal] = useState(false);
  const [locModal, setLocModal] = useState(false);
  const [form, setForm] = useState({
    title: '', kind: 'one_on_one' as 'class' | 'one_on_one', client_name: 'Gaurav Sharma',
    location_name: 'MyFit Zoom Studio', date: new Date().toISOString().slice(0, 10),
    start_time: '10:00', end_time: '10:45', duration_mins: 45, capacity: 1, color: '#F25C43', notes: '',
  });
  const [lForm, setLForm] = useState({ name: '', kind: 'In-Person Studio', address_or_link: '', capacity: 16 });

  const loadAll = async () => {
    const [a, l, c] = await Promise.all([
      api.get<Appointment[]>('/appointments'),
      api.get<LocationItem[]>('/locations'),
      api.get<any>('/config/appointment_config'),
    ]);
    setAppointments(a);
    setLocations(l);
    if (c && Object.keys(c).length) setCfg(c);
  };

  useEffect(() => { loadAll(); }, []);

  const saveAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/appointments', {
      ...form,
      booked_count: form.kind === 'one_on_one' ? 1 : 0,
      capacity: form.kind === 'one_on_one' ? 1 : form.capacity,
      attendees: form.kind === 'one_on_one' && form.client_name ? [form.client_name] : [],
      status: 'scheduled',
    });
    setApptModal(false);
    loadAll();
    toast('Appointment scheduled');
  };

  const saveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/locations', { ...lForm, rooms: ['Main Area'], active: 1 });
    setLocModal(false);
    loadAll();
    toast('Location added');
  };

  const saveCfg = async () => {
    await api.put('/config/appointment_config', cfg);
    toast('Appointment settings saved');
  };

  const classes = appointments.filter((a) => a.kind === 'class');
  const oneOnOnes = appointments.filter((a) => a.kind === 'one_on_one');

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointments &amp; Booking</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage your calendar, group classes, 1-on-1 coaching sessions, locations, and booking rules.</p>
        </div>
        <div className="flex items-center gap-2">
          {tab === 'locations' ? (
            <Button variant="primary" size="sm" onClick={() => setLocModal(true)}><Plus className="w-4 h-4" /> Add Location</Button>
          ) : (
            <Button variant="coral" size="sm" onClick={() => { setForm({ ...form, kind: tab === 'classes' ? 'class' : 'one_on_one', capacity: tab === 'classes' ? 16 : 1 }); setApptModal(true); }}>
              <Plus className="w-4 h-4" /> New {tab === 'classes' ? 'Class' : 'Session'}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200 w-fit">
        {[
          { id: 'calendar', label: 'Calendar', icon: Calendar },
          { id: 'classes', label: `Classes (${classes.length})`, icon: Users },
          { id: 'one_on_one', label: `1-on-1 Sessions (${oneOnOnes.length})`, icon: Video },
          { id: 'locations', label: `Locations (${locations.length})`, icon: MapPin },
          { id: 'configuration', label: 'Configuration', icon: Settings2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onSubTabChange(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'calendar' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-slate-900">Upcoming 7-Day Schedule</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, i) => {
              const d = new Date();
              d.setDate(d.getDate() + i);
              const iso = d.toISOString().slice(0, 10);
              const dayItems = appointments.filter((a) => a.date === iso);
              return (
                <div key={iso} className={`rounded-xl border p-3 min-h-[180px] ${i === 0 ? 'border-coral-300 bg-coral-50/40' : 'border-slate-200 bg-slate-50/50'}`}>
                  <div className="text-[11px] font-bold uppercase text-slate-500">{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  <div className={`text-lg font-extrabold mb-2 ${i === 0 ? 'text-coral-600' : 'text-slate-900'}`}>{d.getDate()}</div>
                  <div className="space-y-2">
                    {dayItems.length === 0 ? (
                      <div className="text-[10px] text-slate-400">No bookings</div>
                    ) : (
                      dayItems.map((a) => (
                        <div key={a.id} className="rounded-lg p-2 text-white text-[11px] shadow-sm" style={{ backgroundColor: a.color || '#F25C43' }}>
                          <div className="font-bold leading-tight">{a.title}</div>
                          <div className="opacity-90 mt-0.5">{a.start_time}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(tab === 'classes' || tab === 'one_on_one') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(tab === 'classes' ? classes : oneOnOnes).map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-11 rounded-full shrink-0" style={{ backgroundColor: a.color || '#F25C43' }} />
                  <div>
                    <h3 className="font-bold text-slate-900">{a.title}</h3>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <Clock className="w-3.5 h-3.5" /> {formatShortDate(a.date)} · {a.start_time}–{a.end_time}
                    </div>
                  </div>
                </div>
                <Badge tone={a.status === 'pending' ? 'amber' : 'green'}>{a.status}</Badge>
              </div>
              <div className="text-xs text-slate-600 flex flex-wrap gap-3">
                <span>Location: <b>{a.location_name}</b></span>
                {a.kind === 'class' ? (
                  <span>Roster: <b>{a.booked_count}/{a.capacity}</b></span>
                ) : (
                  <span>Client: <b>{a.client_name || 'TBD'}</b></span>
                )}
              </div>
              {a.notes && <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg">{a.notes}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                {a.status === 'pending' && (
                  <Button variant="primary" size="sm" onClick={async () => { await api.put(`/appointments/${a.id}`, { status: 'scheduled' }); loadAll(); toast('Booking confirmed'); }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                  </Button>
                )}
                <Button variant="danger" size="sm" onClick={async () => { await api.del(`/appointments/${a.id}`); loadAll(); toast('Session removed'); }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'locations' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {locations.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-2">
              <div className="flex items-start justify-between">
                <h3 className="font-bold text-slate-900">{l.name}</h3>
                <Badge tone={l.kind === 'Online Video' ? 'blue' : 'green'}>{l.kind}</Badge>
              </div>
              <p className="text-xs text-slate-500 break-all">{l.address_or_link}</p>
              <div className="text-xs text-slate-600 pt-2">Capacity: <b>{l.capacity}</b></div>
            </div>
          ))}
        </div>
      )}

      {tab === 'configuration' && (
        <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Booking Configuration</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Timezone"><input className={inputCls} value={cfg.timezone || ''} onChange={(e) => setCfg({ ...cfg, timezone: e.target.value })} /></Field>
            <Field label="Booking Link Slug"><input className={inputCls} value={cfg.booking_link_slug || ''} onChange={(e) => setCfg({ ...cfg, booking_link_slug: e.target.value })} /></Field>
            <Field label="Buffer Between Sessions (min)"><input type="number" className={inputCls} value={cfg.buffer_mins || 15} onChange={(e) => setCfg({ ...cfg, buffer_mins: Number(e.target.value) })} /></Field>
            <Field label="Cancellation Notice (hrs)"><input type="number" className={inputCls} value={cfg.cancellation_window_hrs || 12} onChange={(e) => setCfg({ ...cfg, cancellation_window_hrs: Number(e.target.value) })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={!!cfg.auto_confirm} onChange={(e) => setCfg({ ...cfg, auto_confirm: e.target.checked })} />
            Auto-confirm new client bookings
          </label>
          <Button variant="primary" onClick={saveCfg}><CheckCircle2 className="w-4 h-4" /> Save Settings</Button>
        </div>
      )}

      <Modal open={apptModal} title="Schedule Class or 1-on-1 Session" onClose={() => setApptModal(false)}>
        <form onSubmit={saveAppt} className="space-y-3.5">
          <Field label="Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Sunday Yoga Recovery" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as any })}><option value="one_on_one">1-on-1 Session</option><option value="class">Group Class</option></select></Field>
            <Field label="Location"><select className={inputCls} value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })}>{locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}</select></Field>
            <Field label="Date"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Start Time"><input type="time" className={inputCls} value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></Field>
            {form.kind === 'one_on_one' ? (
              <Field label="Client Name"><input className={inputCls} value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} /></Field>
            ) : (
              <Field label="Max Capacity"><input type="number" className={inputCls} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></Field>
            )}
            <Field label="Accent Color"><input type="color" className="h-9 w-full rounded-lg border border-slate-200" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setApptModal(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Schedule</Button>
          </div>
        </form>
      </Modal>

      <Modal open={locModal} title="Add Location" onClose={() => setLocModal(false)}>
        <form onSubmit={saveLocation} className="space-y-3.5">
          <Field label="Location Name"><input required className={inputCls} value={lForm.name} onChange={(e) => setLForm({ ...lForm, name: e.target.value })} /></Field>
          <Field label="Kind"><select className={inputCls} value={lForm.kind} onChange={(e) => setLForm({ ...lForm, kind: e.target.value })}><option>In-Person Studio</option><option>Online Video</option><option>Outdoor</option><option>Partner Gym</option></select></Field>
          <Field label="Address / Meeting Link"><input required className={inputCls} value={lForm.address_or_link} onChange={(e) => setLForm({ ...lForm, address_or_link: e.target.value })} /></Field>
          <Field label="Capacity"><input type="number" className={inputCls} value={lForm.capacity} onChange={(e) => setLForm({ ...lForm, capacity: Number(e.target.value) })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setLocModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Location</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
