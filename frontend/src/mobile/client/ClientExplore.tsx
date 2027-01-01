import React, { useState } from 'react';
import { ArrowLeft, Check, FileText } from 'lucide-react';
import { ClientSnapshot, PaymentPlan, Workout } from '../../lib/types';
import { WorkoutBanner } from '../../components/MediaAssets';
import { formatCurrency } from '../../lib/format';
import { api } from '../../lib/api';

export function ClientExplore({
  snap,
  onOpenWorkout,
}: {
  snap: ClientSnapshot;
  onOpenWorkout: (w: Workout) => void;
}) {
  const [selectedPlan, setSelectedPlan] = useState<PaymentPlan | null>(null);
  const [txRef, setTxRef] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Payment Plan Detail matching Screenshot 3 panel 5 ("Get 'Shredded'")!
  if (selectedPlan) {
    return (
      <div className="bg-white min-h-full pb-24">
        <div className="relative">
          <WorkoutBanner theme={selectedPlan.cover_theme} title={selectedPlan.title} badge={selectedPlan.billing_type} height={210} />
          <button onClick={() => { setSelectedPlan(null); setTxRef(null); }} className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center text-coral-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{selectedPlan.title}</h1>
            <div className="text-lg font-extrabold text-coral-500 mt-1">
              {formatCurrency(selectedPlan.price, selectedPlan.currency)}
              <span className="text-xs font-medium text-slate-400"> / {selectedPlan.billing_cycle}</span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{selectedPlan.description}</p>
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 mb-2">Plan Includes</h3>
            <ul className="space-y-2">
              {(selectedPlan.includes || []).map((inc, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                  <Check className="w-4 h-4 text-coral-500 shrink-0 mt-0.5" /> {inc}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 mb-2">How it works</h3>
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
              {(selectedPlan.how_it_works || []).map((st, i) => <li key={i}>{st}</li>)}
            </ul>
          </div>
          <button
            disabled={busy || !!txRef}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await api.post<{ transaction_ref: string }>('/payments/checkout', {
                  payment_plan_id: selectedPlan.id,
                  client_id: snap.client.id,
                  client_name: snap.client.name,
                  payment_method: 'Mobile Checkout',
                });
                setTxRef(res.transaction_ref);
              } finally {
                setBusy(false);
              }
            }}
            className="w-full py-3 rounded-full bg-coral-500 hover:bg-coral-600 disabled:opacity-75 text-white font-bold text-sm shadow-lg"
          >
            {txRef ? `Paid & Enrolled ✓ (Ref: ${txRef})` : busy ? 'Processing...' : 'Enroll Now'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAFA] min-h-full p-4 pb-24 space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Explore</h1>
        <p className="text-xs text-slate-500">{snap.explore_config?.featured_subtitle || 'Curated workouts, nutrition & guides.'}</p>
      </div>

      {/* Featured Workouts */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Workouts</h2>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {snap.workouts.filter((w) => w.in_explore).map((w) => (
            <button key={w.id} onClick={() => onOpenWorkout(w)} className="w-56 shrink-0 text-left">
              <WorkoutBanner theme={w.cover_theme} title={w.title} subtitle={`${w.duration_mins} mins · ${w.intensity}`} badge={w.category} height={125} />
            </button>
          ))}
        </div>
      </div>

      {/* Resources */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Resources</h2>
        <div className="space-y-2">
          {snap.resources.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-card flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-coral-50 text-coral-500 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{r.title}</div>
                <div className="text-[10px] text-slate-500">{r.type} · {r.category}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Plans */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Coaching Programs</h2>
        <div className="space-y-3">
          {snap.payment_plans.map((p) => (
            <button key={p.id} onClick={() => setSelectedPlan(p)} className="w-full text-left bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-card">
              <WorkoutBanner theme={p.cover_theme} title={p.title} subtitle={`${formatCurrency(p.price, p.currency)} / ${p.billing_cycle}`} badge="View Plan" height={110} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
