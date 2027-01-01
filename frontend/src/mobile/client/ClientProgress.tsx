import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, Share2, User, X } from 'lucide-react';
import { ClientSnapshot } from '../../lib/types';
import { ComboBarLineChart, StreakDotGrid } from '../../components/Charts';
import { api } from '../../lib/api';
import { formatShortDate } from '../../lib/format';

export function ClientProgress({
  snap,
  onSubmitted,
}: {
  snap: ClientSnapshot;
  onSubmitted: () => void;
}) {
  const [tab, setTab] = useState<'progress' | 'trends' | 'workout-stats'>('progress');
  const [ciModal, setCiModal] = useState(false);
  const [weight, setWeight] = useState(snap.client.weight_kg);
  const [bf, setBf] = useState(snap.client.body_fat_pct);
  const [adherence, setAdherence] = useState(90);
  const [note, setNote] = useState('');

  const submitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/check-ins', {
      client_id: snap.client.id,
      weight_kg: Number(weight),
      body_fat_pct: Number(bf),
      waist_cm: 79,
      sleep_hrs: 7.5,
      energy_score: 8,
      adherence_pct: Number(adherence),
      client_note: note || 'Submitted from MyFit Mobile Client App!',
    });
    setCiModal(false);
    setNote('');
    onSubmitted();
  };

  // Workout Stats combo bar+line chart matching Screenshot 4 left phone!
  if (tab === 'workout-stats') {
    const wLogs = snap.workout_logs.slice(0, 7).reverse();
    const chartData = wLogs.map((l) => ({ label: formatShortDate(l.log_date).replace(' ', '/'), value: Math.round(l.value_num) }));
    const latest = wLogs[wLogs.length - 1];
    return (
      <div className="bg-[#FAFAFA] min-h-full pb-24">
        <div className="px-4 py-3.5 bg-white border-b border-slate-100 flex items-center gap-3">
          <button onClick={() => setTab('trends')} className="text-coral-500"><ArrowLeft className="w-5 h-5" /></button>
          <span className="text-sm font-bold text-slate-900 truncate">Band Front Plank with sin...</span>
        </div>
        <div className="p-4 space-y-4">
          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-xl font-extrabold text-slate-900">{Math.round(latest?.value_num || 120)} <span className="text-xs font-medium text-slate-500">secs</span></div>
              <div className="text-[11px] text-slate-400">{formatShortDate(latest?.log_date || snap.today)}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-emerald-600">↑ 45 secs</div>
              <div className="text-[10px] text-slate-400">in 20 days</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100">
            <ComboBarLineChart data={chartData.length ? chartData : [{ label: 'Today', value: 120 }]} color="#F25C43" height={180} />
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 space-y-3">
            <div className="grid grid-cols-2 divide-x divide-slate-100">
              <div className="pr-3">
                <div className="text-[11px] text-slate-500">Success Days</div>
                <div className="text-xl font-extrabold text-slate-900">30</div>
              </div>
              <div className="pl-3">
                <div className="text-[11px] text-slate-500">Max. Streak</div>
                <div className="text-xl font-extrabold text-slate-900">25 <span className="text-xs font-medium text-slate-500">days</span></div>
              </div>
            </div>
            <StreakDotGrid days={24} color="#F25C43" dimColor="#FEE2E2" />
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 divide-y divide-slate-100">
            {snap.workout_logs.slice(0, 5).map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-500">{formatShortDate(l.log_date)}</span>
                <span className="font-bold text-slate-900">{Math.round(l.value_num)} secs · {l.payload?.weight_kg || 18} kg</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAFA] min-h-full pb-24 flex flex-col">
      <div className="px-4 py-3.5 bg-white border-b border-slate-100 text-center">
        <div className="text-sm font-bold text-slate-900">{tab === 'trends' ? 'Trends' : 'Progress'}</div>
        {tab === 'trends' && <div className="text-[10px] text-slate-400">Weekly · Last 7 days</div>}
      </div>

      {tab === 'progress' ? (
        <div className="p-4 space-y-4 flex-1">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-900">
              <span className="flex items-center gap-1">Check Ins <ChevronRight className="w-3.5 h-3.5 text-slate-400" /></span>
              <span className="text-[10px] font-medium text-slate-400">{snap.check_ins.length} submitted</span>
            </div>
            <button
              onClick={() => setCiModal(true)}
              className="w-full py-3.5 rounded-2xl bg-white border border-slate-200 shadow-card text-center hover:bg-coral-50 transition"
            >
              <div className="text-sm font-extrabold text-coral-500">Check-in Now</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Sync weight, measurements &amp; note to Coach</div>
            </button>
          </div>

          {/* Before / After visual strip matching Screenshot 3 */}
          <div className="grid grid-cols-3 gap-2">
            {['25 Nov 2024', '05 Jan 2025', '25 Jan 2025'].map((lbl, i) => (
              <div key={i} className={`relative h-36 rounded-xl bg-gradient-to-b ${i === 0 ? 'from-slate-400 to-slate-600' : i === 1 ? 'from-slate-300 to-slate-500' : 'from-coral-300 to-slate-600'} flex items-center justify-center text-white overflow-hidden`}>
                <User className="w-12 h-12 opacity-65" />
                <span className="absolute bottom-1.5 left-1.5 right-1.5 text-[9px] font-bold bg-black/50 rounded px-1.5 py-0.5 text-center">{lbl}</span>
              </div>
            ))}
          </div>

          <button className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 shadow-sm">
            <Share2 className="w-3.5 h-3.5 text-coral-500" /> Share Progress
          </button>

          {/* Measurements */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1">Measurements <ChevronRight className="w-3.5 h-3.5 text-slate-400" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-card">
                <div className="text-[11px] font-bold text-slate-600">Weight</div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-xl font-extrabold text-slate-900">{snap.client.weight_kg}<span className="text-xs font-medium text-slate-400"> kg</span></span>
                  <span className="text-[10px] font-bold text-emerald-600">↓ 3.2</span>
                </div>
                <div className="h-1.5 rounded-full bg-indigo-500 mt-3" />
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-card">
                <div className="text-[11px] font-bold text-slate-600">Body Fat</div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-xl font-extrabold text-slate-900">{snap.client.body_fat_pct}<span className="text-xs font-medium text-slate-400"> %</span></span>
                  <span className="text-[10px] font-bold text-emerald-600">↓ 2.0%</span>
                </div>
                <div className="h-1.5 rounded-full bg-blue-400 mt-3" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Trends Tab matching Screenshot 3 panel 3! */
        <div className="p-4 space-y-4 flex-1">
          <button onClick={() => setTab('workout-stats')} className="w-full text-left bg-white rounded-2xl p-4 shadow-card border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Workout</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">NORMAL</span>
            </div>
            <div className="flex items-end justify-between">
              <div><div className="text-lg font-extrabold text-slate-900">4<span className="text-xs text-slate-400">/6</span></div><div className="text-[10px] text-slate-400">Completed</div></div>
              <div className="text-right"><div className="text-lg font-extrabold text-slate-900">67%</div><div className="text-[10px] text-slate-400">Compliance</div></div>
            </div>
            <div className="h-1.5 rounded-full bg-coral-100 overflow-hidden"><div className="h-full bg-coral-500 w-[67%]" /></div>
            <div className="grid grid-cols-2 text-xs pt-1">
              <div><div className="text-[10px] text-slate-400">Success Days</div><b>30</b></div>
              <div><div className="text-[10px] text-slate-400">Max Streak</div><b>12 days</b></div>
            </div>
            <StreakDotGrid days={12} color="#F25C43" dimColor="#FEE2E2" />
            <div className="text-[10px] text-coral-500 font-bold text-right">Tap for Exercise Stats →</div>
          </button>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Nutrition</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">HIGH</span>
            </div>
            <div className="flex items-end justify-between">
              <div><div className="text-lg font-extrabold text-slate-900">1,433<span className="text-xs text-slate-400"> / {snap.client.daily_calorie_target} cals</span></div><div className="text-[10px] text-slate-400">Daily Avg</div></div>
              <div className="text-right"><div className="text-lg font-extrabold text-slate-900">91%</div><div className="text-[10px] text-slate-400">Compliance</div></div>
            </div>
            <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden"><div className="h-full bg-emerald-500 w-[91%]" /></div>
            <div className="grid grid-cols-2 text-xs pt-1">
              <div><div className="text-[10px] text-slate-400">Success Days</div><b>30</b></div>
              <div><div className="text-[10px] text-slate-400">Max Streak</div><b>25 days</b></div>
            </div>
            <StreakDotGrid days={12} color="#22C55E" dimColor="#DCFCE7" />
          </div>
        </div>
      )}

      {/* Progress / Trends Bottom Pill */}
      <div className="sticky bottom-16 p-2 flex justify-center">
        <div className="inline-flex bg-white border border-slate-200 shadow-elevated p-1 rounded-full">
          <button onClick={() => setTab('progress')} className={`px-5 py-1.5 rounded-full text-xs font-bold transition ${tab === 'progress' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'}`}>Progress</button>
          <button onClick={() => setTab('trends')} className={`px-5 py-1.5 rounded-full text-xs font-bold transition ${tab === 'trends' ? 'bg-slate-100 text-slate-900' : 'text-slate-400'}`}>Trends</button>
        </div>
      </div>

      {ciModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-2">
          <form onSubmit={submitCheckIn} className="w-full max-w-sm bg-white rounded-2xl p-4 space-y-3 shadow-elevated">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Weekly Check-In</h3>
              <button type="button" onClick={() => setCiModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[10px] font-bold text-slate-500">Weight kg<input type="number" step="0.1" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900" /></label>
              <label className="text-[10px] font-bold text-slate-500">Body Fat %<input type="number" step="0.1" value={bf} onChange={(e) => setBf(Number(e.target.value))} className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900" /></label>
              <label className="text-[10px] font-bold text-slate-500">Adherence %<input type="number" value={adherence} onChange={(e) => setAdherence(Number(e.target.value))} className="mt-1 w-full px-2 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-900" /></label>
            </div>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="How did this week feel?" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-coral-500 text-white text-sm font-bold">Submit to Coach</button>
          </form>
        </div>
      )}
    </div>
  );
}
