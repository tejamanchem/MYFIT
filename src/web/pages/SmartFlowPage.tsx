import React, { useEffect, useState } from 'react';
import { Bot, Plus, MessageSquare, FileText, Camera, CreditCard, Trash2, Zap } from 'lucide-react';
import { api } from '../../lib/api';
import { SmartFlow } from '../../lib/types';
import { Badge, Button, Field, inputCls } from '../../components/UI';
import { Modal } from '../../components/Modal';

const STEP_ICON: Record<string, any> = {
  message: MessageSquare,
  resource: FileText,
  checkin_reminder: Camera,
  payment_offer: CreditCard,
};

export function SmartFlowPage({ toast }: { toast: (msg: string) => void }) {
  const [flows, setFlows] = useState<SmartFlow[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', trigger_event: 'New Client Onboarded',
    step1_msg: 'Welcome to MyFit! Let me know your #1 goal this month.',
    step2_day: 3, step2_msg: 'Checking in — how did your first workouts feel?',
  });

  const load = () => api.get<SmartFlow[]>('/smart-flows').then(setFlows);
  useEffect(() => { load(); }, []);

  const toggle = async (f: SmartFlow) => {
    await api.put(`/smart-flows/${f.id}`, { active: f.active ? 0 : 1 });
    load();
    toast(`${f.title} ${f.active ? 'paused' : 'activated'}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/smart-flows', {
      title: form.title,
      description: form.description,
      trigger_event: form.trigger_event,
      active: 1,
      enrolled_count: 0,
      steps: [
        { day: 0, type: 'message', title: 'Automated Trigger Message', detail: form.step1_msg },
        { day: form.step2_day, type: 'message', title: `Day ${form.step2_day} Follow-Up`, detail: form.step2_msg },
      ],
    });
    setModal(false);
    load();
    toast('Smart Flow created');
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-coral-500" /> Smart Flow &amp; Automated Messages
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Put client onboarding, lead follow-ups, check-in reminders, and renewals on autopilot.</p>
        </div>
        <Button variant="coral" onClick={() => setModal(true)}>
          <Plus className="w-4 h-4" /> Create Smart Flow
        </Button>
      </div>

      <div className="space-y-4">
        {flows.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">{f.title}</h3>
                  <Badge tone={f.active ? 'green' : 'slate'}>{f.active ? 'Active' : 'Paused'}</Badge>
                  <Badge tone="blue"><Zap className="w-3 h-3" /> Trigger: {f.trigger_event}</Badge>
                </div>
                <p className="text-sm text-slate-600 mt-1">{f.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 mr-2"><b>{f.enrolled_count}</b> enrolled</span>
                <Button variant={f.active ? 'secondary' : 'primary'} size="sm" onClick={() => toggle(f)}>
                  {f.active ? 'Pause' : 'Activate'}
                </Button>
                <Button variant="danger" size="sm" onClick={async () => { await api.del(`/smart-flows/${f.id}`); load(); toast('Flow deleted'); }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <div className="relative pl-6 space-y-3 border-l-2 border-slate-200 ml-3">
              {(f.steps || []).map((st, idx) => {
                const Icon = STEP_ICON[st.type] || MessageSquare;
                return (
                  <div key={idx} className="relative bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                    <span className="absolute -left-[35px] top-3.5 w-6 h-6 rounded-full bg-white border-2 border-coral-500 text-coral-600 flex items-center justify-center">
                      <Icon className="w-3 h-3" />
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Badge tone="coral">Day {st.day}</Badge>
                      <span>{st.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{st.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modal} title="Create Automated Smart Flow" onClose={() => setModal(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Field label="Flow Name"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. 30-Day Re-engagement Drip" /></Field>
          <Field label="Trigger Event">
            <select className={inputCls} value={form.trigger_event} onChange={(e) => setForm({ ...form, trigger_event: e.target.value })}>
              <option>New Client Onboarded</option>
              <option>Lead Created</option>
              <option>10 Days Before Plan End</option>
              <option>Missed Check-in (2 Days)</option>
              <option>Payment Plan Purchased</option>
            </select>
          </Field>
          <Field label="Description"><input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Day 0 Message"><textarea rows={2} className={inputCls} value={form.step1_msg} onChange={(e) => setForm({ ...form, step1_msg: e.target.value })} /></Field>
          <div className="grid grid-cols-[110px_1fr] gap-3">
            <Field label="Follow-up Day"><input type="number" min="1" className={inputCls} value={form.step2_day} onChange={(e) => setForm({ ...form, step2_day: Number(e.target.value) })} /></Field>
            <Field label="Follow-up Message"><input className={inputCls} value={form.step2_msg} onChange={(e) => setForm({ ...form, step2_msg: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Create Flow</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
