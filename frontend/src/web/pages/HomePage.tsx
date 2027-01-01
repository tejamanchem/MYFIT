import React from 'react';
import {
  UserPlus, BookOpen, CalendarClock, Flag, MessageSquare, Camera,
  ExternalLink, Info, Play, Smartphone, TrendingUp, Globe, Sparkles, ArrowUpRight,
} from 'lucide-react';
import { DashboardSummary } from '../../lib/types';
import { DonutChart } from '../../components/Charts';
import { formatCurrency, formatShortDate } from '../../lib/format';
import { Badge, Button } from '../../components/UI';

export function HomePage({
  data,
  onNavigate,
}: {
  data: DashboardSummary | null;
  onNavigate: (route: string, sub?: string) => void;
}) {
  if (!data) {
    return (
      <div className="p-8 grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 animate-pulse">
        <div className="space-y-4">
          <div className="h-8 w-56 bg-slate-200 rounded-lg" />
          <div className="grid grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200" />)}
          </div>
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
        <div className="h-96 bg-sidebar rounded-2xl" />
      </div>
    );
  }

  const coachName = data.settings?.coach_name || 'Teja Sai';
  const currency = data.settings?.currency || 'USD';
  const kpiCards = [
    { label: 'Leads', value: data.kpis.leads, icon: UserPlus, bg: 'bg-orange-50', color: 'text-orange-500', route: 'clients', sub: 'lead' },
    { label: 'Plans To Assign', value: data.kpis.plans_to_assign, icon: BookOpen, bg: 'bg-indigo-50', color: 'text-indigo-500', route: 'clients', sub: 'plans_to_assign' },
    { label: 'Plans To Update', value: data.kpis.plans_to_update, icon: CalendarClock, bg: 'bg-sky-50', color: 'text-sky-500', route: 'clients', sub: 'active' },
    { label: 'Completing Soon', value: data.kpis.completing_soon, icon: Flag, bg: 'bg-rose-50', color: 'text-rose-500', route: 'clients', sub: 'active' },
    { label: 'Messages', value: data.kpis.messages, icon: MessageSquare, bg: 'bg-blue-50', color: 'text-blue-500', route: 'messages', sub: 'direct' },
    { label: 'Check-ins', value: data.kpis.check_ins, icon: Camera, bg: 'bg-amber-50', color: 'text-amber-500', route: 'check-ins' },
  ];

  const { subscription, one_time, manual, total } = data.active_clients;

  return (
    <div className="p-6 max-w-[1460px] mx-auto">
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Main Column */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Welcome, <span className="font-semibold text-slate-700">{coachName}</span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">Here is what needs your coaching attention today on MyFit.</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/mobile.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-coral-50 border border-coral-200 text-coral-600 text-xs font-semibold hover:bg-coral-100 transition"
              >
                <Smartphone className="w-3.5 h-3.5" /> Open Mobile App (Client &amp; Admin)
              </a>
              <button
                onClick={() => onNavigate('resources')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-sm transition"
              >
                Learn &amp; Grow <Globe className="w-4 h-4 text-blue-600" />
              </button>
            </div>
          </div>

          {/* 2x3 KPI Cards matching FitBudd Screenshot */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {kpiCards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.label}
                  onClick={() => onNavigate(c.route, c.sub)}
                  className="group relative text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card hover:shadow-elevated hover:border-blue-200 transition-all"
                >
                  <Info className="w-4 h-4 text-slate-300 group-hover:text-slate-400 absolute top-4 right-4" />
                  <div className={`w-10 h-10 rounded-xl ${c.bg} ${c.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-3xl font-bold text-slate-900 leading-none mb-2">
                    {c.value > 0 ? c.value : '–'}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 group-hover:text-blue-600">
                    {c.label} <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Clients Donut Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Active Clients</h2>
                <Badge tone="green">{total} Active</Badge>
              </div>
              <button onClick={() => onNavigate('clients', 'active')} className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-10">
              <DonutChart
                size={156}
                stroke={18}
                centerValue={total}
                centerLabel="Active"
                segments={[
                  { value: subscription, color: '#3B82F6', label: 'Subscription' },
                  { value: one_time, color: '#93C5FD', label: 'One time' },
                  { value: manual, color: '#CBD5E1', label: 'Manually added' },
                ]}
              />
              <div className="grid grid-cols-3 gap-8 flex-1 w-full">
                {[
                  { label: 'Subscription', val: subscription, dot: 'bg-blue-500' },
                  { label: 'One time', val: one_time, dot: 'bg-blue-300' },
                  { label: 'Manually added', val: manual, dot: 'bg-slate-300' },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="text-2xl font-bold text-slate-900">{s.val > 0 ? s.val : '–'}</div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                      {s.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sales & Upcoming Sessions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" /> Sales Overview
                </h2>
                <button onClick={() => onNavigate('payment-plans')} className="text-xs font-semibold text-blue-600 hover:underline">
                  Payment Plans
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="rounded-xl bg-emerald-50 p-3">
                  <div className="text-[11px] text-emerald-700 font-medium">Total Revenue</div>
                  <div className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(data.sales.total_revenue, currency)}</div>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <div className="text-[11px] text-blue-700 font-medium">Monthly Recurring</div>
                  <div className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(data.sales.mrr, currency)}</div>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <div className="text-[11px] text-amber-700 font-medium">Pending</div>
                  <div className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(data.sales.pending_revenue, currency)}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div className="flex justify-between px-3 py-2 rounded-lg bg-slate-50"><span>Exercises</span><b>{data.counts.exercises}</b></div>
                <div className="flex justify-between px-3 py-2 rounded-lg bg-slate-50"><span>Food Items</span><b>{data.counts.food_items}</b></div>
                <div className="flex justify-between px-3 py-2 rounded-lg bg-slate-50"><span>Workouts</span><b>{data.counts.workouts}</b></div>
                <div className="flex justify-between px-3 py-2 rounded-lg bg-slate-50"><span>Smart Flows</span><b>{data.counts.smart_flows}</b></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Upcoming Appointments</h2>
                <button onClick={() => onNavigate('appointments', 'calendar')} className="text-xs font-semibold text-blue-600 hover:underline">
                  Calendar
                </button>
              </div>
              <div className="space-y-2.5">
                {data.upcoming_appointments.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 transition">
                    <span className="w-2.5 h-9 rounded-full shrink-0" style={{ backgroundColor: a.color || '#F25C43' }} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-800 truncate">{a.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatShortDate(a.date)} · {a.start_time} · {a.location_name}
                      </div>
                    </div>
                    <Badge tone={a.kind === 'class' ? 'blue' : 'green'}>
                      {a.kind === 'class' ? `${a.booked_count}/${a.capacity}` : '1:1'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Rail matching FitBudd Screenshot */}
        <aside className="bg-sidebar rounded-2xl p-5 text-white space-y-5 xl:sticky xl:top-20 shadow-elevated">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-slate-200">
                Trial ends in {data.settings?.trial_days_left ?? 30} days.
              </span>
              <button
                onClick={() => onNavigate('payment-plans')}
                className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition"
              >
                Upgrade now
              </button>
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400 rounded-full" style={{ width: '88%' }} />
            </div>
          </div>

          <div className="rounded-xl bg-sidebar-dark p-4 border border-white/10">
            <div className="flex items-center gap-1.5 text-xs text-coral-400 font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" /> PRO COACHING SUITE
            </div>
            <h3 className="text-lg font-extrabold tracking-tight">Scale MyFit Faster</h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Automate onboarding with Smart Flow, accept recurring plans, and publish your branded mobile app.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="w-full mt-4 !text-blue-700 font-bold"
              onClick={() => onNavigate('appointments', 'one_on_one')}
            >
              Book a Free 1-to-1 Call
            </Button>
            <div className="text-center text-[11px] text-slate-400 mt-2">For custom brand setup</div>
          </div>

          <div className="rounded-xl bg-sidebar-dark p-4 border border-white/10">
            <h4 className="text-sm font-bold mb-2.5">Trainers love MyFit</h4>
            <div
              onClick={() => onNavigate('client-app')}
              className="relative h-32 rounded-xl bg-gradient-to-br from-coral-500/80 via-slate-800 to-blue-600/80 flex items-center justify-center cursor-pointer group overflow-hidden"
            >
              <div className="w-11 h-11 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                <Play className="w-5 h-5 fill-slate-900 ml-0.5" />
              </div>
              <span className="absolute bottom-2 left-2.5 text-[11px] font-medium text-white/90">
                Preview Client Mobile App
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-sidebar-dark p-4 border border-white/10">
            <h4 className="text-sm font-bold">Open MyFit Mobile App</h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Check out the look and feel of both Client View &amp; Coach Admin View with live PostgreSQL sync.
            </p>
            <a
              href="/mobile.html"
              target="_blank"
              rel="noreferrer"
              className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-xs font-semibold transition"
            >
              <Smartphone className="w-3.5 h-3.5" /> Launch Mobile App
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
