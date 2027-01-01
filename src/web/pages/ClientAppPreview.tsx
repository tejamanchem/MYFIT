import React, { useState } from 'react';
import { ExternalLink, Smartphone, ShieldCheck, User } from 'lucide-react';
import { Button } from '../../components/UI';

const SCREENS = [
  { id: 'home', label: 'Client Home', desc: 'Today’s Workout, 7-day strip, Meals & Water' },
  { id: 'workouts', label: 'Workout Flow', desc: 'Gym/Home toggle, dark live player & sets' },
  { id: 'nutrition', label: 'Nutrition Detail', desc: 'Food Diary / Meal Plan & macro rings' },
  { id: 'water', label: 'Water Tracker', desc: 'Blue hydration ring, -/+ logs & chart' },
  { id: 'messages', label: 'Direct Messages', desc: 'Real-time coach chat & attachments' },
  { id: 'progress', label: 'Progress & Trends', desc: 'Check-ins, streak dots & combo charts' },
  { id: 'explore', label: 'Explore & Plans', desc: 'Curated content & Get "Shredded" card' },
  { id: 'onboarding', label: 'Onboarding', desc: 'Splash & gender/goal wizard' },
];

export function ClientAppPreview({ toast }: { toast: (msg: string) => void }) {
  const [mode, setMode] = useState<'client' | 'admin'>('client');
  const [screen, setScreen] = useState('home');

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Client App &amp; Coach Mobile App</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live interactive preview connected to the exact same PostgreSQL backend. Switch between Client View and Admin View!
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setMode('client')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${mode === 'client' ? 'bg-coral-500 text-white shadow' : 'text-slate-600'}`}
            >
              <User className="w-3.5 h-3.5" /> Client View
            </button>
            <button
              onClick={() => setMode('admin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${mode === 'admin' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin View
            </button>
          </div>
          <Button variant="primary" size="sm" onClick={() => toast('MyFit Mobile configuration published!')}>
            Publish
          </Button>
          <a
            href={`/mobile.html?mode=${mode}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Full Tab
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
        {/* Screen Selector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2 pb-1">
            {mode === 'client' ? 'Client App Screens' : 'Coach Admin Screens'}
          </div>
          {SCREENS.map((s) => (
            <button
              key={s.id}
              onClick={() => { setMode('client'); setScreen(s.id); }}
              className={`w-full text-left p-3 rounded-xl transition ${
                mode === 'client' && screen === s.id
                  ? 'bg-coral-50 border border-coral-200 text-coral-700'
                  : 'hover:bg-slate-50 text-slate-700 border border-transparent'
              }`}
            >
              <div className="text-sm font-bold">{s.label}</div>
              <div className="text-[11px] opacity-75 mt-0.5">{s.desc}</div>
            </button>
          ))}
        </div>

        {/* Live Embedded Phone Frame */}
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-coral-50/40 rounded-3xl border border-slate-200 p-8 min-h-[760px]">
          <div className="w-[375px] h-[720px] rounded-[42px] overflow-hidden shadow-phone bg-white border border-slate-800 relative">
            <iframe
              key={`${mode}-${screen}`}
              src={`/mobile.html?embed=1&mode=${mode}&tab=${screen}`}
              title="MyFit Mobile Live Preview"
              className="w-full h-full border-0"
            />
          </div>
          <p className="text-xs text-slate-500 mt-5 inline-flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-coral-500" /> Changes you make inside the phone immediately sync to your Web Dashboard!
          </p>
        </div>
      </div>
    </div>
  );
}
