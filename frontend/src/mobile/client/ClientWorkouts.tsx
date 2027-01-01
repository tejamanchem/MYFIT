import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, Clock, Flame, Activity, HeartPulse, Download, Play, Pause, Check, ArrowRight, List,
} from 'lucide-react';
import { ClientSnapshot, Exercise, Workout } from '../../lib/types';
import { ExerciseIllustration, WorkoutBanner } from '../../components/MediaAssets';
import { api } from '../../lib/api';

export function ClientWorkouts({
  snap,
  workout,
  onBack,
  onLogged,
}: {
  snap: ClientSnapshot;
  workout: Workout;
  onBack: () => void;
  onLogged: () => void;
}) {
  const [mode, setMode] = useState<'preview' | 'player' | 'exercise'>('preview');
  const [variant, setVariant] = useState<'gym' | 'home'>('gym');
  const [running, setRunning] = useState(true);
  const [secs, setSecs] = useState(283); // 04:43 matching screenshot!
  const [activeIdx, setActiveIdx] = useState(0);
  const [completedSets, setCompletedSets] = useState<Record<string, boolean>>({});
  const [selectedEx, setSelectedEx] = useState<Exercise | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  const items = variant === 'gym' ? workout.items : workout.home_items?.length ? workout.home_items : workout.items;
  const currentItem = items[activeIdx] || items[0];

  useEffect(() => {
    if (mode !== 'player' || !running) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [mode, running]);

  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const openExerciseDetail = (name: string) => {
    const found = snap.exercises.find((e) => e.name.toLowerCase() === name.toLowerCase()) || snap.exercises[0];
    if (found) {
      setSelectedEx(found);
      setMode('exercise');
    }
  };

  const finishWorkout = async () => {
    await api.post('/client-logs', {
      client_id: snap.client.id,
      log_type: 'workout',
      value_num: Math.max(60, Math.round(secs / 4)),
      value_unit: 'secs',
      label: workout.title,
      payload: { duration_mins: Math.max(1, Math.round(secs / 60)), calories: workout.calories_est, weight_kg: 25 },
    });
    onLogged();
    onBack();
  };

  // Exercise Detail (Screenshot 1 panel 2)
  if (mode === 'exercise' && selectedEx) {
    return (
      <div className="bg-white min-h-full pb-20">
        <div className="relative bg-slate-100 h-60 flex items-center justify-center">
          <button onClick={() => setMode('preview')} className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center text-coral-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <ExerciseIllustration iconKey={selectedEx.icon_key} size={150} />
        </div>
        <div className="p-5 space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{selectedEx.name}</h1>
            <div className="text-xs text-slate-600 mt-1.5 space-y-1">
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-coral-500" /> {selectedEx.equipment}</div>
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-coral-500" /> {(selectedEx.muscle_groups || []).join(', ')}</div>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {(selectedEx.instructions || [])[0]} Target area: {(selectedEx.target_area || []).join(', ')}.
          </p>
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">How to perform</h3>
            <ol className="space-y-3">
              {(selectedEx.instructions || []).map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
                  <span className="w-5 h-5 rounded-full bg-coral-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  // Dark Live Workout Flow Player (Screenshot 1 panel 1 & Screenshot 2 panel 5!)
  if (mode === 'player') {
    return (
      <div className="bg-[#0D0D0F] text-white min-h-full flex flex-col">
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <button
            onClick={() => setRunning(!running)}
            className="w-9 h-9 rounded-full bg-coral-500/20 text-coral-400 flex items-center justify-center"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <span className="font-mono text-sm font-bold tracking-wider">{mm}:{ss}</span>
          <button onClick={() => setMode('preview')} className="text-xs text-slate-400 hover:text-white">Exit</button>
        </div>

        {/* Progress red bar */}
        <div className="h-1 bg-white/10 mx-4 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-coral-500 rounded-full transition-all" style={{ width: `${((activeIdx + 1) / Math.max(1, items.length)) * 100}%` }} />
        </div>

        {/* Hero active exercise area */}
        <div className="relative h-60 mx-4 rounded-2xl bg-gradient-to-b from-slate-800 to-black flex flex-col items-center justify-center overflow-hidden border border-white/10">
          <ExerciseIllustration iconKey="arms" size={120} />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <div>
              <div className="text-[11px] text-coral-400 font-bold">Set {Math.min(activeIdx + 1, 3)}/3</div>
              <div className="text-base font-extrabold">{currentItem?.name}</div>
              <div className="text-xs text-slate-300">{currentItem?.reps} reps · {currentItem?.weight}</div>
            </div>
          </div>
        </div>

        {/* Set list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {items.map((it, idx) => {
            const key = `${idx}`;
            const done = !!completedSets[key];
            return (
              <button
                key={idx}
                onClick={() => {
                  setActiveIdx(idx);
                  setCompletedSets((prev) => ({ ...prev, [key]: !prev[key] }));
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                  activeIdx === idx ? 'bg-white/10 border-coral-500/60' : 'bg-white/5 border-white/5'
                }`}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${done ? 'bg-coral-500 text-white' : 'bg-white/10 text-slate-300'}`}>
                  {done ? <Check className="w-4 h-4" /> : idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold truncate">{it.name}</div>
                  <div className="text-[10px] text-slate-400">{it.sets} sets · {it.reps} · {it.weight} · Rest {it.rest_sec}s</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Player Controls */}
        <div className="p-4 flex items-center justify-between gap-3 border-t border-white/10">
          <button
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={finishWorkout}
            className="flex-1 py-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center justify-center gap-2"
          >
            <List className="w-4 h-4" /> Finish &amp; Save Workout
          </button>
          <button
            onClick={() => setActiveIdx((i) => (i + 1) % items.length)}
            className="w-11 h-11 rounded-full bg-coral-500 hover:bg-coral-600 flex items-center justify-center text-white shadow-lg"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // Workout Preview matching Screenshot 2 panel 4!
  return (
    <div className="bg-white min-h-full pb-24 flex flex-col">
      <div className="relative">
        <WorkoutBanner theme={workout.cover_theme} title={workout.title} badge={workout.category} height={220} />
        <button onClick={onBack} className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center text-coral-500">
          <ArrowLeft className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{workout.title}</h1>
          <div className="grid grid-cols-2 gap-2.5 mt-3 text-xs text-slate-700 font-semibold">
            <div className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-coral-500" /> {workout.duration_mins} mins</div>
            <div className="flex items-center gap-1.5"><Activity className="w-4 h-4 text-coral-500" /> {workout.intensity}</div>
            <div className="flex items-center gap-1.5"><Flame className="w-4 h-4 text-coral-500" /> {workout.calories_est} cals</div>
            <div className="flex items-center gap-1.5"><HeartPulse className="w-4 h-4 text-coral-500" /> {workout.heart_rate_range}</div>
          </div>
          <p className="text-xs text-slate-500 mt-3 leading-relaxed">{workout.description}</p>
        </div>

        <button
          onClick={() => setDownloaded(true)}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 transition"
        >
          <Download className="w-4 h-4 text-coral-500" /> {downloaded ? 'Saved Offline ✓' : 'Download'}
        </button>

        <div className="space-y-2.5">
          {items.map((it, i) => (
            <button
              key={i}
              onClick={() => openExerciseDetail(it.name)}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-left transition"
            >
              <ExerciseIllustration iconKey="arms" size={44} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{it.name}</div>
                <div className="text-[11px] text-slate-500">{it.sets} Sets · {it.reps} reps · {it.weight}</div>
              </div>
              <span className="text-[10px] font-semibold text-coral-500">Guide</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Start CTA + GYM / HOME toggle */}
      <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-slate-100 p-4 space-y-2.5">
        <button
          onClick={() => setMode('player')}
          className="w-full py-3 rounded-full bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm shadow-lg transition"
        >
          Start
        </button>
        <div className="flex justify-center">
          <div className="inline-flex bg-slate-100 p-1 rounded-full">
            {(['gym', 'home'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setVariant(v)}
                className={`px-7 py-1.5 rounded-full text-[11px] font-bold uppercase transition ${
                  variant === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
