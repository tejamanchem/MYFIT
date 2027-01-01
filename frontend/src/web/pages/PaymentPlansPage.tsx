import React, { useEffect, useState } from 'react';
import { CreditCard, Plus, CheckCircle2, UserPlus, Trash2, TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import { Client, PaymentPlan, Sale } from '../../lib/types';
import { Badge, Button, Field, inputCls } from '../../components/UI';
import { WorkoutBanner } from '../../components/MediaAssets';
import { Modal } from '../../components/Modal';
import { formatCurrency, formatShortDate } from '../../lib/format';

export function PaymentPlansPage({ toast }: { toast: (msg: string) => void }) {
  const [plans, setPlans] = useState<PaymentPlan[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [assignPlan, setAssignPlan] = useState<PaymentPlan | null>(null);
  const [assignClientId, setAssignClientId] = useState<number>(1);
  const [form, setForm] = useState({
    title: '', billing_type: 'subscription' as 'subscription' | 'one_time',
    price: 149, billing_cycle: 'month', duration_weeks: 12, description: '',
    includes: 'Weekly workout & nutrition plan\nDirect coach messaging\nProgress check-ins',
    how_it_works: 'Purchase the plan\nComplete onboarding\nStart training in MyFit app',
    cover_theme: 'coral',
  });

  const loadAll = async () => {
    const [p, s, c] = await Promise.all([
      api.get<PaymentPlan[]>('/payment-plans'),
      api.get<Sale[]>('/sales'),
      api.get<Client[]>('/clients'),
    ]);
    setPlans(p);
    setSales(s);
    setClients(c);
    if (c.length) setAssignClientId(c[0].id);
  };

  useEffect(() => { loadAll(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/payment-plans', {
      title: form.title,
      billing_type: form.billing_type,
      price: Number(form.price),
      currency: 'USD',
      billing_cycle: form.billing_type === 'one_time' ? 'once' : form.billing_cycle,
      duration_weeks: Number(form.duration_weeks),
      description: form.description,
      includes: form.includes.split('\n').map((x) => x.trim()).filter(Boolean),
      how_it_works: form.how_it_works.split('\n').map((x) => x.trim()).filter(Boolean),
      active: 1,
      subscriber_count: 0,
      cover_theme: form.cover_theme,
      featured: 0,
    });
    setCreateOpen(false);
    loadAll();
    toast('Payment plan created');
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignPlan) return;
    await api.post(`/clients/${assignClientId}/assign`, {
      assigned_payment_plan_id: assignPlan.id,
      promote_active: true,
    });
    setAssignPlan(null);
    loadAll();
    toast(`Assigned "${assignPlan.title}" & recorded payment`);
  };

  const totalPaid = sales.filter((s) => s.status === 'paid').reduce((a, b) => a + Number(b.amount || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-600" /> Payment Plans &amp; Sales
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Create subscription or one-time coaching packages and assign them directly to clients.</p>
        </div>
        <Button variant="coral" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Create Payment Plan
        </Button>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card flex flex-col">
            <WorkoutBanner
              theme={p.cover_theme}
              title={p.title}
              subtitle={`${formatCurrency(p.price, p.currency)} ${p.billing_type === 'one_time' ? 'one-time' : `/ ${p.billing_cycle}`}`}
              badge={p.billing_type === 'subscription' ? 'Subscription' : 'One-Time'}
              height={130}
            />
            <div className="p-5 flex-1 flex flex-col space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
              <div>
                <div className="text-[11px] font-bold text-slate-800 mb-1.5 uppercase">Plan Includes</div>
                <ul className="space-y-1">
                  {(p.includes || []).map((inc, i) => (
                    <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" /> {inc}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500"><b>{p.subscriber_count}</b> enrolled</span>
                <div className="flex gap-1.5">
                  <Button variant="primary" size="sm" onClick={() => setAssignPlan(p)}>
                    <UserPlus className="w-3.5 h-3.5" /> Assign
                  </Button>
                  <Button variant="danger" size="sm" onClick={async () => { await api.del(`/payment-plans/${p.id}`); loadAll(); toast('Plan deleted'); }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Sales Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Sales &amp; Transactions
          </h2>
          <Badge tone="green" className="text-xs">Total Collected: {formatCurrency(totalPaid)}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase font-bold text-slate-500 border-b border-slate-200">
                <th className="py-2.5 pr-4">Client</th>
                <th className="py-2.5 pr-4">Plan</th>
                <th className="py-2.5 pr-4">Ref</th>
                <th className="py-2.5 pr-4">Method</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{s.client_name}</td>
                  <td className="py-3 pr-4 text-slate-600">{s.plan_title}</td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-slate-400">{s.transaction_ref || `#${s.id}`}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{s.payment_method}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{formatShortDate(s.created_at)}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <Badge tone={s.status === 'paid' ? 'green' : s.status === 'pending' ? 'amber' : 'red'}>{s.status}</Badge>
                      {s.status === 'paid' && (
                        <button
                          onClick={async () => { await api.post(`/sales/${s.id}/refund`); loadAll(); toast('Transaction marked refunded'); }}
                          className="text-[11px] font-semibold text-rose-500 hover:underline"
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3 text-right font-bold text-slate-900">{formatCurrency(s.amount, s.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} title="Create Payment Plan" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Field label="Plan Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder='e.g. Get "Shredded" Pro' /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Billing Type">
              <select className={inputCls} value={form.billing_type} onChange={(e) => setForm({ ...form, billing_type: e.target.value as any })}>
                <option value="subscription">Subscription</option>
                <option value="one_time">One-Time</option>
              </select>
            </Field>
            <Field label="Price ($)"><input type="number" className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></Field>
            <Field label="Cycle">
              <select className={inputCls} value={form.billing_cycle} onChange={(e) => setForm({ ...form, billing_cycle: e.target.value })}>
                <option value="month">Monthly</option>
                <option value="quarter">Quarterly</option>
                <option value="year">Yearly</option>
              </select>
            </Field>
          </div>
          <Field label="Description"><textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Plan Includes (one per line)"><textarea rows={3} className={inputCls} value={form.includes} onChange={(e) => setForm({ ...form, includes: e.target.value })} /></Field>
          <Field label="How It Works (one per line)"><textarea rows={2} className={inputCls} value={form.how_it_works} onChange={(e) => setForm({ ...form, how_it_works: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Create Plan</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!assignPlan} title={`Assign "${assignPlan?.title}"`} subtitle="Automatically activates client and records transaction" onClose={() => setAssignPlan(null)}>
        <form onSubmit={handleAssign} className="space-y-4">
          <Field label="Select Client">
            <select className={inputCls} value={assignClientId} onChange={(e) => setAssignClientId(Number(e.target.value))}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.status})</option>)}
            </select>
          </Field>
          <div className="p-3 rounded-xl bg-emerald-50 text-xs text-emerald-800">
            Charge preview: <b>{assignPlan && formatCurrency(assignPlan.price, assignPlan.currency)}</b> ({assignPlan?.billing_type.replace('_', ' ')})
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAssignPlan(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Assign Plan Now</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
