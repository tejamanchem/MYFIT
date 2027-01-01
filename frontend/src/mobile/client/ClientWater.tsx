import React, { useState } from 'react';
import { ArrowLeft, Droplets, Minus, Plus, Check, Trash2, BarChart3 } from 'lucide-react';
import { ClientSnapshot } from '../../lib/types';
import { ComboBarLineChart, StreakDotGrid } from '../../components/Charts';
import { api } from '../../lib/api';
import { formatShortDate } from '../../lib/format';

export function ClientWater({
  snap,
  onBack,
  onLogged,
}: {
  snap: ClientSnapshot;
  onBack: () => void;
  onLogged: () => void;
}) {
  const [showStats, setShowStats] = useState(false);
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const pct = Math.min(100, Math.round((snap.water.today_ml / Math.max(1, snap.water.target_ml)) * 100));
  const r = 74;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  const logDelta = async (deltaMl: number) => {
    await api.post('/client-logs', {
      client_id: snap.client.id,
      log_type: 'water',
      value_num: deltaMl,
      value_unit: 'ml',
      label: deltaMl > 0 ? `Added ${deltaMl} ml` : `Adjusted ${deltaMl} ml`,
      payload: { note },
    });
    setNote('');
    setShowNote(false);
    onLogged();
  };

  // Water Stats View matching Screenshot 4 right phone!
  if (showStats) {
    const recent = snap.water.logs.slice(0, 7).reverse();
    const chartData = recent.map((l) => ({ label: formatShortDate(l.log_date).replace(' ', '/'), value: Math.round(l.value_num) }));
    const avg = recent.length ? Math.round(recent.reduce((s, l) => s + l.value_num, 0) / recent.length) : 2240;
    const comp = Math.min(100, Math.round((avg / Math.max(1, snap.water.target_ml)) * 100));
    return (
      <div className="bg-[#FAFAFA] min-h-full pb-20">
        <div className="px-4 py-3.5 bg-white flex items-center gap-3 border-b border-slate-100">
          <button onClick={() => setShowStats(false)} className="text-coral-500"><ArrowLeft className="w-5 h-5" /></button>
          <span className="text-sm font-bold text-slate-900">Water</span>
        </div>
        <div className="p-4 space-y-4">
          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-xl font-extrabold text-slate-900">
                {avg.toLocaleString()} <span className="text-xs font-medium text-slate-400">/ {snap.water.target_ml.toLocaleString()} ml</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Daily Avg</div>
            </div>
            <div className="text-right">
              <div className="text-lg font-extrabold text-slate-900">{comp}%</div>
              <div className="text-[11px] text-slate-500">Compliance</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100">
            <ComboBarLineChart data={chartData.length ? chartData : [{ label: 'Today', value: 2000 }]} color="#3B82F6" showLine={false} height={175} />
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
            <StreakDotGrid days={24} color="#3B82F6" dimColor="#DBEAFE" />
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-card border border-slate-100 divide-y divide-slate-100">
            {snap.water.logs.slice(0, 6).map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-500">{formatShortDate(l.log_date)}</span>
                <span className="font-bold text-slate-900">{Math.round(l.value_num).toLocaleString()} ml</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Vivid Blue Gradient Water Tracker matching Screenshot 1 panel 5!
  return (
    <div className="min-h-full bg-gradient-to-b from-sky-300 via-sky-500 to-blue-600 text-white flex flex-col p-5 pb-20">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-1.5 rounded-full bg-white/15"><ArrowLeft className="w-5 h-5" /></button>
        <div className="text-center">
          <div className="text-sm font-bold">Water</div>
          <div className="text-[11px] text-white/80">{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
        </div>
        <button onClick={() => setShowStats(true)} className="p-1.5 rounded-full bg-white/15" title="Water Stats">
          <BarChart3 className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center py-8 space-y-6">
        <div className="relative flex items-center justify-center" style={{ width: 176, height: 176 }}>
          <div className="absolute inset-0 rounded-full bg-white/10 water-pulse" />
          <svg width={176} height={176} viewBox="0 0 176 176" className="-rotate-90">
            <circle cx={88} cy={88} r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={6} />
            <circle cx={88} cy={88} r={r} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-500" />
          </svg>
          <div className="absolute flex items-center justify-center">
            <Droplets className="w-16 h-16 text-white/85 fill-white/30" />
          </div>
        </div>

        <div className="text-center">
          <div className="text-3xl font-extrabold tracking-tight">
            {snap.water.today_ml.toLocaleString()}
            <span className="text-sm font-medium text-white/80"> / {snap.water.target_ml.toLocaleString()} ml</span>
          </div>
          <div className="text-xs text-white/80 mt-1">{pct}% of daily goal</div>
        </div>

        {/* Controls: Trash, -, +, Check */}
        <div className="flex items-center gap-5">
          <button onClick={() => logDelta(-500)} className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25" title="Remove 500ml">
            <Trash2 className="w-4 h-4" />
          </button>
          <button onClick={() => logDelta(-250)} className="w-12 h-12 rounded-full border-2 border-white/70 flex items-center justify-center hover:bg-white/20">
            <Minus className="w-5 h-5" />
          </button>
          <button onClick={() => logDelta(250)} className="w-12 h-12 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-lg active:scale-95 transition">
            <Plus className="w-6 h-6" />
          </button>
          <button onClick={() => logDelta(500)} className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25" title="+500ml quick log">
            <Check className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-8 text-xs font-semibold">
          <button onClick={() => logDelta(500)} className="hover:underline">+ Add 500ml</button>
          <button onClick={() => setShowNote(!showNote)} className="hover:underline">Add Note</button>
        </div>

        {showNote && (
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Hydration note..."
            className="w-64 px-3 py-2 rounded-xl bg-white/20 placeholder:text-white/70 text-white text-xs focus:outline-none border border-white/30"
          />
        )}
      </div>

      <button onClick={() => setShowStats(true)} className="w-full py-3 rounded-xl bg-white/20 hover:bg-white/30 text-sm font-bold transition">
        Logs &amp; Water Stats
      </button>
    </div>
  );
}
