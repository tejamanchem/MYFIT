import React, { useEffect, useState } from 'react';
import {
  Users, Filter, Plus, MessageSquare, CheckCircle2, Dumbbell, Utensils,
  CreditCard, Trash2, Edit3, Mail, Phone, Calendar, Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  Client, WorkoutSchedule, MealPlan, MealSchedule, SupplementPlan, PaymentPlan, CheckIn,
} from '../../lib/types';
import { Avatar, Badge, Button, EmptyState, Field, SearchInput, inputCls } from '../../components/UI';
import { QrMatrix } from '../../components/MediaAssets';
import { Modal } from '../../components/Modal';
import { formatShortDate } from '../../lib/format';

export function ClientsPage({
  subTab,
  onSubTabChange,
  onOpenChat,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  onOpenChat: (clientId: number) => void;
  toast: (msg: string) => void;
}) {
  const [clients, setClients] = useState<Client[]>([]);
  const [workoutSchedules, setWorkoutSchedules] = useState<WorkoutSchedule[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [mealSchedules, setMealSchedules] = useState<MealSchedule[]>([]);
  const [suppPlans, setSuppPlans] = useState<SupplementPlan[]>([]);
  const [payPlans, setPayPlans] = useState<PaymentPlan[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<string>('all');
  const [detailTab, setDetailTab] = useState<'overview' | 'plans' | 'checkins' | 'notes'>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [editingNotes, setEditingNotes] = useState('');

  const [form, setForm] = useState({
    name: '', email: '', phone: '', status: 'active' as Client['status'],
    plan_type: 'manual' as Client['plan_type'], goal: 'Fat Loss & Lean Muscle',
    total_weeks: 8, daily_calorie_target: 1800, weight_kg: 72, target_weight_kg: 66,
    lead_source: 'Website', notes: '',
  });
  const [assignForm, setAssignForm] = useState({
    assigned_workout_schedule_id: '' as string | number,
    assigned_meal_plan_id: '' as string | number,
    assigned_meal_schedule_id: '' as string | number,
    assigned_supplement_plan_id: '' as string | number,
    assigned_payment_plan_id: '' as string | number,
    promote_active: true,
  });

  const loadAll = async () => {
    const [c, ws, mp, ms, sp, pp] = await Promise.all([
      api.get<Client[]>('/clients'),
      api.get<WorkoutSchedule[]>('/workout-schedules'),
      api.get<MealPlan[]>('/meal-plans'),
      api.get<MealSchedule[]>('/meal-schedules'),
      api.get<SupplementPlan[]>('/supplement-plans'),
      api.get<PaymentPlan[]>('/payment-plans'),
    ]);
    setClients(c);
    setWorkoutSchedules(ws);
    setMealPlans(mp);
    setMealSchedules(ms);
    setSuppPlans(sp);
    setPayPlans(pp);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentStatus = subTab || 'active';
  const filtered = clients.filter((c) => {
    if (c.status !== currentStatus) return false;
    if (search && !`${c.name} ${c.email} ${c.program_label}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (currentStatus === 'active' && chip !== 'all') {
      if (chip === 'update' && !c.flag_plans_to_update) return false;
      if (chip === 'completing' && !c.flag_completing_soon) return false;
      if (chip === 'payment' && !c.flag_payment_pending) return false;
      if (chip === 'trial' && !c.flag_in_trial) return false;
    }
    return true;
  });

  const selected = clients.find((c) => c.id === selectedId) || null;

  useEffect(() => {
    if (selected) {
      setEditingNotes(selected.notes || '');
      api.get<CheckIn[]>(`/check-ins?client_id=${selected.id}`).then(setCheckIns);
    }
  }, [selected?.id]);

  const titleMap: Record<string, string> = {
    lead: 'Leads',
    plans_to_assign: 'Plans To Assign',
    active: 'Active Clients',
    inactive: 'Inactive Clients',
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const colors = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#F25C43'];
    const created = await api.post<Client>('/clients', {
      ...form,
      avatar_color: colors[Math.floor(Math.random() * colors.length)],
      program_label: form.status === 'lead' ? 'Inquiry' : 'Custom',
      current_week: form.status === 'active' ? 1 : 0,
      current_day: form.status === 'active' ? 1 : 0,
    });
    await loadAll();
    onSubTabChange(created.status);
    setSelectedId(created.id);
    setModalOpen(false);
    setForm({ name: '', email: '', phone: '', status: 'active', plan_type: 'manual', goal: 'Fat Loss & Lean Muscle', total_weeks: 8, daily_calorie_target: 1800, weight_kg: 72, target_weight_kg: 66, lead_source: 'Website', notes: '' });
    toast(`${created.name} added to ${titleMap[created.status]}`);
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await api.post(`/clients/${selected.id}/assign`, {
      assigned_workout_schedule_id: assignForm.assigned_workout_schedule_id ? Number(assignForm.assigned_workout_schedule_id) : undefined,
      assigned_meal_plan_id: assignForm.assigned_meal_plan_id ? Number(assignForm.assigned_meal_plan_id) : undefined,
      assigned_meal_schedule_id: assignForm.assigned_meal_schedule_id ? Number(assignForm.assigned_meal_schedule_id) : undefined,
      assigned_supplement_plan_id: assignForm.assigned_supplement_plan_id ? Number(assignForm.assigned_supplement_plan_id) : undefined,
      assigned_payment_plan_id: assignForm.assigned_payment_plan_id ? Number(assignForm.assigned_payment_plan_id) : undefined,
      promote_active: assignForm.promote_active,
    });
    await loadAll();
    setAssignModalOpen(false);
    toast(`Plans assigned to ${selected.name}`);
  };

  const handleSaveNotes = async () => {
    if (!selected) return;
    await api.put(`/clients/${selected.id}`, { notes: editingNotes });
    await loadAll();
    toast('Client notes saved');
  };

  const handleStatusChange = async (status: Client['status']) => {
    if (!selected) return;
    await api.put(`/clients/${selected.id}`, { status });
    await loadAll();
    onSubTabChange(status);
    toast(`${selected.name} moved to ${titleMap[status]}`);
  };

  const handleDelete = async () => {
    if (!selected) return;
    await api.del(`/clients/${selected.id}`);
    setSelectedId(null);
    await loadAll();
    toast('Client removed');
  };

  const openAssign = () => {
    if (!selected) return;
    setAssignForm({
      assigned_workout_schedule_id: selected.assigned_workout_schedule_id || '',
      assigned_meal_plan_id: selected.assigned_meal_plan_id || '',
      assigned_meal_schedule_id: selected.assigned_meal_schedule_id || '',
      assigned_supplement_plan_id: selected.assigned_supplement_plan_id || '',
      assigned_payment_plan_id: selected.assigned_payment_plan_id || '',
      promote_active: true,
    });
    setAssignModalOpen(true);
  };

  return (
    <div className="flex h-[calc(100vh-52px)] bg-white overflow-hidden">
      {/* Left Master List Pane (matches Screenshot 6!) */}
      <div className="w-[340px] shrink-0 border-r border-slate-200 flex flex-col bg-white">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {titleMap[currentStatus] || 'Active Clients'} ({filtered.length})
            </h2>
            <button
              onClick={() => setModalOpen(true)}
              className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
              title="Add New Client"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or plan..." />
          {currentStatus === 'active' && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'update', label: 'Plans to Update' },
                { id: 'completing', label: 'Completing Soon' },
                { id: 'payment', label: 'Payment Pending' },
                { id: 'trial', label: 'In Trial' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setChip(p.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                    chip === p.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Download Coach App QR Banner */}
        <a
          href="/mobile.html?mode=admin"
          target="_blank"
          rel="noreferrer"
          className="m-3 p-3.5 rounded-xl bg-blue-50/90 border border-blue-100 flex items-center gap-3 hover:bg-blue-100/70 transition"
        >
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-slate-900">Download Coach App</div>
            <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
              Chat with clients and review check-ins on the go. Click to open Admin View.
            </div>
          </div>
          <QrMatrix size={62} />
        </a>

        {/* List items */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No clients match this filter.</div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition ${
                  selectedId === c.id ? 'bg-blue-50/70 border-l-2 border-blue-600' : 'hover:bg-slate-50'
                }`}
              >
                <Avatar initials={c.avatar_initials} color={c.avatar_color} size={42} online={!!c.online} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">{c.name}</div>
                  <div className="text-xs text-slate-500 truncate">{c.email}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <span>
                      {c.status === 'active' ? `W${c.current_week} D${c.current_day} · ${c.total_weeks} Weeks` : c.lead_source} · {c.program_label}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Detail Pane */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50">
        {!selected ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title="Please select a user from the list."
            description="View profile, assign workout/nutrition/payment plans, review check-ins, or message directly."
            action={<Button variant="primary" onClick={() => setModalOpen(true)}><Plus className="w-4 h-4" /> Add New Client</Button>}
          />
        ) : (
          <div className="p-6 max-w-4xl mx-auto space-y-5 animate-fade-up">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar initials={selected.avatar_initials} color={selected.avatar_color} size={58} online={!!selected.online} />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-xl font-bold text-slate-900">{selected.name}</h1>
                      <Badge tone={selected.status === 'active' ? 'green' : selected.status === 'lead' ? 'blue' : selected.status === 'plans_to_assign' ? 'amber' : 'slate'}>
                        {titleMap[selected.status]}
                      </Badge>
                      {selected.flag_plans_to_update ? <Badge tone="coral">Plan Update Due</Badge> : null}
                      {selected.flag_completing_soon ? <Badge tone="amber">Completing Soon</Badge> : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1.5">
                      <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {selected.email}</span>
                      {selected.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {selected.phone}</span>}
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Joined {formatShortDate(selected.joined_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button variant="secondary" size="sm" onClick={() => onOpenChat(selected.id)}>
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </Button>
                  <Button variant="primary" size="sm" onClick={openAssign}>
                    <Sparkles className="w-3.5 h-3.5" /> Assign Plans
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleDelete}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Detail Tabs */}
              <div className="flex items-center gap-1 mt-6 border-t border-slate-100 pt-3">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'plans', label: 'Assigned Plans' },
                  { id: 'checkins', label: `Check-ins (${checkIns.length})` },
                  { id: 'notes', label: 'Coach Notes & Status' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setDetailTab(t.id as any)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      detailTab === t.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {detailTab === 'overview' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Current Weight', val: `${selected.weight_kg} kg`, sub: `Target: ${selected.target_weight_kg} kg` },
                  { label: 'Body Fat', val: `${selected.body_fat_pct}%`, sub: `Height: ${selected.height_cm} cm` },
                  { label: 'Daily Calories', val: `${selected.daily_calorie_target}`, sub: `P ${selected.daily_protein_target}g · F ${selected.daily_fat_target}g · C ${selected.daily_carb_target}g` },
                  { label: 'Water Target', val: `${(selected.daily_water_target_ml / 1000).toFixed(1)} L`, sub: `Age ${selected.age} · ${selected.gender}` },
                ].map((k) => (
                  <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card">
                    <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                    <div className="text-xl font-bold text-slate-900 mt-1">{k.val}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{k.sub}</div>
                  </div>
                ))}
                <div className="col-span-2 md:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Goal &amp; Coaching Snapshot</h3>
                  <p className="text-sm text-slate-600">{selected.goal} — Currently on <b>Week {selected.current_week} Day {selected.current_day}</b> of {selected.total_weeks} weeks ({selected.program_label}).</p>
                  <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-coral-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.round((selected.current_week / Math.max(1, selected.total_weeks)) * 100))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
                    <span>Billing: <b className="text-slate-600 capitalize">{selected.plan_type.replace('_', ' ')}</b></span>
                    <span>Lead Source: <b className="text-slate-600">{selected.lead_source}</b></span>
                    {selected.renewal_date && <span>Renewal: <b className="text-slate-600">{formatShortDate(selected.renewal_date)}</b></span>}
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'plans' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { icon: Dumbbell, color: 'text-coral-500 bg-coral-50', label: 'Workout Schedule', val: workoutSchedules.find((w) => w.id === selected.assigned_workout_schedule_id)?.title || 'Not assigned' },
                  { icon: Utensils, color: 'text-emerald-600 bg-emerald-50', label: 'Meal Plan', val: mealPlans.find((m) => m.id === selected.assigned_meal_plan_id)?.title || 'Not assigned' },
                  { icon: Calendar, color: 'text-blue-600 bg-blue-50', label: 'Meal Schedule', val: mealSchedules.find((m) => m.id === selected.assigned_meal_schedule_id)?.title || 'Not assigned' },
                  { icon: CreditCard, color: 'text-violet-600 bg-violet-50', label: 'Payment Plan', val: payPlans.find((p) => p.id === selected.assigned_payment_plan_id)?.title || 'Manually Added' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-card">
                      <div className={`w-11 h-11 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-500">{item.label}</div>
                        <div className="text-sm font-bold text-slate-900 truncate mt-0.5">{item.val}</div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={openAssign}><Edit3 className="w-3.5 h-3.5" /></Button>
                    </div>
                  );
                })}
              </div>
            )}

            {detailTab === 'checkins' && (
              <div className="space-y-3">
                {checkIns.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No check-ins submitted yet.</div>
                ) : (
                  checkIns.map((ci) => (
                    <div key={ci.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-bold text-sm text-slate-900">{formatShortDate(ci.submitted_at)} Check-in</div>
                        <Badge tone={ci.status === 'reviewed' ? 'green' : 'amber'}>{ci.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-slate-600 mb-2">
                        <span>Weight: <b>{ci.weight_kg} kg</b></span>
                        <span>Body Fat: <b>{ci.body_fat_pct}%</b></span>
                        <span>Energy: <b>{ci.energy_score}/10</b></span>
                        <span>Adherence: <b>{ci.adherence_pct}%</b></span>
                      </div>
                      <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">{ci.client_note}</p>
                      {ci.coach_feedback && (
                        <p className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl mt-2 flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {ci.coach_feedback}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {detailTab === 'notes' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-600 mb-2">Move Client Stage</div>
                  <div className="flex flex-wrap gap-2">
                    {(['lead', 'plans_to_assign', 'active', 'inactive'] as const).map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={selected.status === st ? 'primary' : 'secondary'}
                        onClick={() => handleStatusChange(st)}
                      >
                        {titleMap[st]}
                      </Button>
                    ))}
                  </div>
                </div>
                <Field label="Private Coach Notes">
                  <textarea
                    rows={5}
                    value={editingNotes}
                    onChange={(e) => setEditingNotes(e.target.value)}
                    className={inputCls}
                  />
                </Field>
                <Button variant="primary" onClick={handleSaveNotes}>Save Notes</Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add New Client Modal */}
      <Modal open={modalOpen} title="Add New Client or Lead" subtitle="Saved immediately to your MyFit database" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Full Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="e.g. Rohan Mehta" /></Field>
            <Field label="Email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="rohan@example.com" /></Field>
            <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="+1 555..." /></Field>
            <Field label="Stage">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className={inputCls}>
                <option value="active">Active Client</option>
                <option value="plans_to_assign">Plans To Assign</option>
                <option value="lead">Lead</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Billing Type">
              <select value={form.plan_type} onChange={(e) => setForm({ ...form, plan_type: e.target.value as any })} className={inputCls}>
                <option value="manual">Manually Added</option>
                <option value="subscription">Subscription</option>
                <option value="one_time">One Time</option>
              </select>
            </Field>
            <Field label="Lead Source"><input value={form.lead_source} onChange={(e) => setForm({ ...form, lead_source: e.target.value })} className={inputCls} /></Field>
            <Field label="Current Weight (kg)"><input type="number" step="0.1" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Daily Calories"><input type="number" value={form.daily_calorie_target} onChange={(e) => setForm({ ...form, daily_calorie_target: Number(e.target.value) })} className={inputCls} /></Field>
          </div>
          <Field label="Primary Goal"><input value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} className={inputCls} /></Field>
          <Field label="Notes"><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Client</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Plans Modal */}
      <Modal open={assignModalOpen} title={`Assign Plans — ${selected?.name || ''}`} subtitle="Updates sync immediately to the Client Mobile App" onClose={() => setAssignModalOpen(false)}>
        <form onSubmit={handleAssign} className="space-y-4">
          <Field label="Workout Schedule">
            <select value={assignForm.assigned_workout_schedule_id} onChange={(e) => setAssignForm({ ...assignForm, assigned_workout_schedule_id: e.target.value })} className={inputCls}>
              <option value="">— Keep / None —</option>
              {workoutSchedules.map((w) => <option key={w.id} value={w.id}>{w.title} ({w.total_weeks} wks)</option>)}
            </select>
          </Field>
          <Field label="Daily Meal Plan">
            <select value={assignForm.assigned_meal_plan_id} onChange={(e) => setAssignForm({ ...assignForm, assigned_meal_plan_id: e.target.value })} className={inputCls}>
              <option value="">— Keep / None —</option>
              {mealPlans.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.total_calories} cals)</option>)}
            </select>
          </Field>
          <Field label="Meal Schedule">
            <select value={assignForm.assigned_meal_schedule_id} onChange={(e) => setAssignForm({ ...assignForm, assigned_meal_schedule_id: e.target.value })} className={inputCls}>
              <option value="">— Keep / None —</option>
              {mealSchedules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </Field>
          <Field label="Supplement Plan">
            <select value={assignForm.assigned_supplement_plan_id} onChange={(e) => setAssignForm({ ...assignForm, assigned_supplement_plan_id: e.target.value })} className={inputCls}>
              <option value="">— Keep / None —</option>
              {suppPlans.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </Field>
          <Field label="Payment Plan (records sale automatically if chosen)">
            <select value={assignForm.assigned_payment_plan_id} onChange={(e) => setAssignForm({ ...assignForm, assigned_payment_plan_id: e.target.value })} className={inputCls}>
              <option value="">— Do not change billing —</option>
              {payPlans.map((p) => <option key={p.id} value={p.id}>{p.title} (${p.price}/{p.billing_cycle})</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={assignForm.promote_active} onChange={(e) => setAssignForm({ ...assignForm, promote_active: e.target.checked })} />
            Move client to Active Clients immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAssignModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Assign &amp; Sync</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
