import React, { useEffect, useState } from 'react';
import {
  Plus, Edit3, Copy, Trash2, Dumbbell, HeartPulse, CalendarDays, Activity, Play, Clock, Flame,
} from 'lucide-react';
import { api } from '../../lib/api';
import { CardioActivity, Exercise, Workout, WorkoutSchedule } from '../../lib/types';
import { Badge, Button, EmptyState, Field, SearchInput, inputCls } from '../../components/UI';
import { ExerciseIllustration, WorkoutBanner } from '../../components/MediaAssets';
import { Modal } from '../../components/Modal';

export function FitnessPage({
  subTab,
  onSubTabChange,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  toast: (msg: string) => void;
}) {
  const tab = subTab || 'exercises';
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [cardio, setCardio] = useState<CardioActivity[]>([]);
  const [schedules, setSchedules] = useState<WorkoutSchedule[]>([]);
  const [search, setSearch] = useState('');
  const [selectedExId, setSelectedExId] = useState<number | null>(null);
  const [selectedWId, setSelectedWId] = useState<number | null>(null);
  const [variantView, setVariantView] = useState<'gym' | 'home'>('gym');

  const [exModal, setExModal] = useState(false);
  const [exEditId, setExEditId] = useState<number | null>(null);
  const [exForm, setExForm] = useState({
    name: '', exercise_type: 'Strength', tracking_fields: 'Repetitions, Weight',
    equipment: 'Dumbbells', muscle_groups: 'Arms, Biceps', target_area: 'Upper Body',
    difficulty: 'Intermediate', icon_key: 'arms', instructions: '',
  });

  const [wModal, setWModal] = useState(false);
  const [wForm, setWForm] = useState({
    title: '', category: 'Strength', duration_mins: 45, intensity: 'High',
    calories_est: 300, heart_rate_range: '120 - 150 bpm', target_muscles: 'Full Body',
    description: '', cover_theme: 'coral',
  });

  const [cModal, setCModal] = useState(false);
  const [cForm, setCForm] = useState({
    name: '', cardio_type: 'HIIT', duration_mins: 25, distance_km: 3, calories_est: 280,
    intensity: 'High', heart_rate_zone: 'Zone 4 (150-165 bpm)', description: '',
  });

  const [sModal, setSModal] = useState(false);
  const [sForm, setSForm] = useState({
    title: '', total_weeks: 8, days_per_week: 5, level: 'Intermediate', goal: 'Muscle Building', description: '',
  });

  const loadAll = async () => {
    const [e, w, c, s] = await Promise.all([
      api.get<Exercise[]>('/exercises'),
      api.get<Workout[]>('/workouts'),
      api.get<CardioActivity[]>('/cardio'),
      api.get<WorkoutSchedule[]>('/workout-schedules'),
    ]);
    setExercises(e);
    setWorkouts(w);
    setCardio(c);
    setSchedules(s);
    if (!selectedExId && e.length) {
      const jump = e.find((x) => x.name.includes('Alternating Jump Lunge')) || e[0];
      setSelectedExId(jump.id);
    }
    if (!selectedWId && w.length) setSelectedWId(w[0].id);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredEx = exercises.filter((e) =>
    `${e.name} ${e.equipment} ${(e.muscle_groups || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())
  );
  const selectedEx = exercises.find((e) => e.id === selectedExId) || null;
  const selectedW = workouts.find((w) => w.id === selectedWId) || null;

  const openNewExercise = () => {
    setExEditId(null);
    setExForm({ name: '', exercise_type: 'Strength', tracking_fields: 'Repetitions, Weight', equipment: 'Dumbbells', muscle_groups: 'Chest, Triceps', target_area: 'Upper Body', difficulty: 'Intermediate', icon_key: 'chest', instructions: 'Set up with proper posture.\nExecute with full control.' });
    setExModal(true);
  };

  const openEditExercise = (ex: Exercise) => {
    setExEditId(ex.id);
    setExForm({
      name: ex.name, exercise_type: ex.exercise_type, tracking_fields: ex.tracking_fields,
      equipment: ex.equipment, muscle_groups: (ex.muscle_groups || []).join(', '),
      target_area: (ex.target_area || []).join(', '), difficulty: ex.difficulty,
      icon_key: ex.icon_key, instructions: (ex.instructions || []).join('\n'),
    });
    setExModal(true);
  };

  const saveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: exForm.name,
      category: 'Custom',
      exercise_type: exForm.exercise_type,
      tracking_fields: exForm.tracking_fields,
      equipment: exForm.equipment,
      muscle_groups: exForm.muscle_groups.split(',').map((s) => s.trim()).filter(Boolean),
      target_area: exForm.target_area.split(',').map((s) => s.trim()).filter(Boolean),
      difficulty: exForm.difficulty,
      icon_key: exForm.icon_key,
      instructions: exForm.instructions.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    if (exEditId) {
      await api.put(`/exercises/${exEditId}`, payload);
      toast('Exercise updated');
    } else {
      const created = await api.post<Exercise>('/exercises', payload);
      setSelectedExId(created.id);
      toast('Exercise added to library');
    }
    setExModal(false);
    loadAll();
  };

  const duplicateExercise = async (ex: Exercise) => {
    const copy = await api.post<Exercise>('/exercises', {
      ...ex, name: `${ex.name} (Copy)`, category: 'Custom',
    });
    await loadAll();
    setSelectedExId(copy.id);
    toast('Exercise duplicated');
  };

  const deleteExercise = async (ex: Exercise) => {
    await api.del(`/exercises/${ex.id}`);
    setSelectedExId(null);
    await loadAll();
    toast('Exercise deleted');
  };

  const saveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    const starterItems = exercises.slice(0, 3).map((ex) => ({
      exercise_id: ex.id, name: ex.name, sets: 3, reps: '12', weight: '20 kg', rest_sec: 60,
    }));
    const created = await api.post<Workout>('/workouts', { ...wForm, items: starterItems, home_items: starterItems.slice(0, 2), in_explore: 1 });
    setWModal(false);
    await loadAll();
    setSelectedWId(created.id);
    toast('Workout created');
  };

  const saveCardio = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/cardio', {
      ...cForm,
      intervals: [{ label: 'Warmup', mins: 5 }, { label: 'Main Block', mins: Math.max(5, cForm.duration_mins - 8) }, { label: 'Cooldown', mins: 3 }],
    });
    setCModal(false);
    loadAll();
    toast('Cardio session added');
  };

  const saveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const wk = workouts[0]?.id;
    await api.post('/workout-schedules', {
      ...sForm,
      schedule: {
        Mon: { workout_ids: wk ? [wk] : [], label: workouts[0]?.title || 'Strength A' },
        Tue: { workout_ids: [], label: 'Active Recovery' },
        Wed: { workout_ids: wk ? [wk] : [], label: workouts[1]?.title || 'Strength B' },
        Thu: { workout_ids: [], label: 'Mobility / Walk' },
        Fri: { workout_ids: wk ? [wk] : [], label: workouts[2]?.title || 'Lower Body' },
        Sat: { workout_ids: [], label: 'Cardio' },
        Sun: { workout_ids: [], label: 'Rest Day' },
      },
      in_explore: 1,
    });
    setSModal(false);
    loadAll();
    toast('Workout schedule created');
  };

  return (
    <div className="h-[calc(100vh-52px)] flex flex-col bg-white overflow-hidden">
      {/* Sub-navigation bar */}
      <div className="px-6 py-2.5 border-b border-slate-200 flex items-center justify-between bg-white">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'exercises', label: `Exercises (${exercises.length})`, icon: Dumbbell },
            { id: 'workouts', label: `Workouts (${workouts.length})`, icon: Activity },
            { id: 'cardio', label: `Cardio (${cardio.length})`, icon: HeartPulse },
            { id: 'schedules', label: `Schedules (${schedules.length})`, icon: CalendarDays },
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
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            if (tab === 'exercises') openNewExercise();
            else if (tab === 'workouts') setWModal(true);
            else if (tab === 'cardio') setCModal(true);
            else setSModal(true);
          }}
        >
          <Plus className="w-4 h-4" /> Add {tab === 'exercises' ? 'Exercise' : tab === 'workouts' ? 'Workout' : tab === 'cardio' ? 'Cardio' : 'Schedule'}
        </Button>
      </div>

      {/* EXERCISES — Master-Detail exactly matching Screenshot 7 */}
      {tab === 'exercises' && (
        <div className="flex-1 flex min-h-0 relative">
          <div className="w-[340px] shrink-0 border-r border-slate-200 flex flex-col bg-white relative">
            <div className="p-3.5 border-b border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Exercises ({filteredEx.length})</h2>
              </div>
              <SearchInput value={search} onChange={setSearch} placeholder="Search exercises, muscle..." />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pb-20">
              {filteredEx.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => setSelectedExId(ex.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                    selectedExId === ex.id ? 'bg-blue-50/80 border-l-2 border-blue-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <ExerciseIllustration iconKey={ex.icon_key} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800 truncate">{ex.name}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-600">{ex.equipment}</span>
                      <span className="text-[10px] text-slate-400">· {ex.difficulty}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {/* Floating Blue + FAB matching Screenshot 7 */}
            <button
              onClick={openNewExercise}
              className="absolute bottom-5 right-5 w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-elevated flex items-center justify-center transition"
              title="Add Exercise"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto bg-white p-8">
            {!selectedEx ? (
              <EmptyState icon={<Dumbbell className="w-8 h-8" />} title="Select an exercise to view details" />
            ) : (
              <div className="max-w-3xl space-y-6 animate-fade-up">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <ExerciseIllustration iconKey={selectedEx.icon_key} size={74} />
                    <div>
                      <h1 className="text-2xl font-bold text-slate-900">{selectedEx.name}</h1>
                      <p className="text-xs text-slate-500 mt-1">
                        {selectedEx.name} · {selectedEx.category} · {selectedEx.equipment}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => openEditExercise(selectedEx)} title="Edit"><Edit3 className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => duplicateExercise(selectedEx)} title="Duplicate"><Copy className="w-4 h-4" /></Button>
                    <Button variant="danger" size="sm" onClick={() => deleteExercise(selectedEx)} title="Delete"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">Exercise Type</div>
                    <div className="text-sm font-semibold text-slate-900">{selectedEx.exercise_type || 'Not specified'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">Tracking Fields</div>
                    <div className="text-sm font-semibold text-slate-900">{selectedEx.tracking_fields}</div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-2">Muscle Groups</div>
                  <div className="flex flex-wrap gap-2">
                    {(selectedEx.muscle_groups || []).map((m) => (
                      <span key={m} className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">{m}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-2">Target Area</div>
                  <div className="flex flex-wrap gap-2">
                    {(selectedEx.target_area || []).map((t) => (
                      <span key={t} className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">{t}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-2">Video / GIF</div>
                  <div className="w-56 h-48 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center relative overflow-hidden">
                    <ExerciseIllustration iconKey={selectedEx.icon_key} size={120} />
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-semibold flex items-center gap-1">
                      <Play className="w-3 h-3 fill-white" /> Demo Preview
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-bold text-slate-900">How to Perform</h3>
                    <button onClick={() => openEditExercise(selectedEx)} className="text-slate-400 hover:text-blue-600">
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                  <ol className="space-y-3">
                    {(selectedEx.instructions || []).map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WORKOUTS */}
      {tab === 'workouts' && (
        <div className="flex-1 flex min-h-0">
          <div className="w-[340px] shrink-0 border-r border-slate-200 overflow-y-auto divide-y divide-slate-100">
            {workouts.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelectedWId(w.id)}
                className={`w-full p-4 text-left transition ${selectedWId === w.id ? 'bg-blue-50/70 border-l-2 border-blue-600' : 'hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900 truncate">{w.title}</div>
                  <Badge tone="coral">{w.category}</Badge>
                </div>
                <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                  <span>{w.duration_mins} mins</span>
                  <span>{w.intensity}</span>
                  <span>{w.calories_est} cals</span>
                </div>
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-8 bg-slate-50/40">
            {selectedW && (
              <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
                <WorkoutBanner theme={selectedW.cover_theme} title={selectedW.title} subtitle={selectedW.target_muscles} badge={selectedW.category} height={170} />
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Duration', val: `${selectedW.duration_mins} mins`, icon: Clock },
                    { label: 'Intensity', val: selectedW.intensity, icon: Activity },
                    { label: 'Calories', val: `${selectedW.calories_est} cals`, icon: Flame },
                    { label: 'Heart Rate', val: selectedW.heart_rate_range, icon: HeartPulse },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <div key={m.label} className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-card">
                        <Icon className="w-4 h-4 text-coral-500 mb-1" />
                        <div className="text-[11px] text-slate-500">{m.label}</div>
                        <div className="text-sm font-bold text-slate-900">{m.val}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-slate-900">Exercise Circuit</h3>
                    <div className="inline-flex rounded-full bg-slate-100 p-1">
                      {(['gym', 'home'] as const).map((v) => (
                        <button
                          key={v}
                          onClick={() => setVariantView(v)}
                          className={`px-4 py-1 rounded-full text-xs font-bold uppercase transition ${variantView === v ? 'bg-coral-500 text-white shadow' : 'text-slate-600'}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {(variantView === 'gym' ? selectedW.items : selectedW.home_items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                        <span className="w-7 h-7 rounded-full bg-coral-100 text-coral-600 font-bold text-xs flex items-center justify-center">{idx + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                          <div className="text-xs text-slate-500">{item.sets} Sets · {item.reps} reps · {item.weight} · Rest {item.rest_sec}s</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CARDIO */}
      {tab === 'cardio' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            {cardio.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{c.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{c.heart_rate_zone}</p>
                  </div>
                  <Badge tone={c.cardio_type === 'HIIT' ? 'coral' : 'blue'}>{c.cardio_type}</Badge>
                </div>
                <p className="text-sm text-slate-600">{c.description}</p>
                <div className="flex gap-4 text-xs text-slate-600">
                  <span><b>{c.duration_mins}</b> mins</span>
                  <span><b>{c.distance_km}</b> km</span>
                  <span><b>{c.calories_est}</b> cals</span>
                  <span>Intensity: <b>{c.intensity}</b></span>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  {(c.intervals || []).map((iv, i) => (
                    <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-lg">
                      <span className="font-medium text-slate-700">{iv.label}</span>
                      <span className="text-slate-500">{iv.mins} mins {iv.speed ? `· ${iv.speed}` : ''} {iv.incline ? `· ${iv.incline}` : ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCHEDULES */}
      {tab === 'schedules' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto space-y-5">
            {schedules.map((sc) => (
              <div key={sc.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{sc.title}</h3>
                      <Badge tone="blue">{sc.total_weeks} Weeks</Badge>
                      <Badge tone="green">{sc.days_per_week} Days/wk</Badge>
                      <Badge tone="coral">{sc.level}</Badge>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{sc.description}</p>
                  </div>
                  <div className="text-xs font-semibold text-slate-500">{sc.assigned_count} clients enrolled</div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                    const slot = sc.schedule?.[day];
                    const isRest = !slot || slot.label.toLowerCase().includes('rest');
                    return (
                      <div
                        key={day}
                        className={`p-3 rounded-xl border text-center ${isRest ? 'bg-slate-50 border-slate-200 text-slate-400' : 'bg-coral-50/60 border-coral-200 text-slate-800'}`}
                      >
                        <div className="text-[11px] font-bold uppercase tracking-wide">{day}</div>
                        <div className="text-xs font-semibold mt-1.5 leading-snug">{slot?.label || 'Rest'}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={exModal} title={exEditId ? 'Edit Exercise' : 'Add New Exercise'} onClose={() => setExModal(false)}>
        <form onSubmit={saveExercise} className="space-y-3.5">
          <Field label="Exercise Name"><input required className={inputCls} value={exForm.name} onChange={(e) => setExForm({ ...exForm, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Exercise Type"><input className={inputCls} value={exForm.exercise_type} onChange={(e) => setExForm({ ...exForm, exercise_type: e.target.value })} /></Field>
            <Field label="Tracking Fields"><input className={inputCls} value={exForm.tracking_fields} onChange={(e) => setExForm({ ...exForm, tracking_fields: e.target.value })} /></Field>
            <Field label="Equipment"><input className={inputCls} value={exForm.equipment} onChange={(e) => setExForm({ ...exForm, equipment: e.target.value })} /></Field>
            <Field label="Illustration Key">
              <select className={inputCls} value={exForm.icon_key} onChange={(e) => setExForm({ ...exForm, icon_key: e.target.value })}>
                {['arms', 'chest', 'back', 'legs', 'shoulders', 'core', 'cardio', 'stretch'].map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field label="Muscle Groups (comma separated)"><input className={inputCls} value={exForm.muscle_groups} onChange={(e) => setExForm({ ...exForm, muscle_groups: e.target.value })} /></Field>
            <Field label="Target Area (comma separated)"><input className={inputCls} value={exForm.target_area} onChange={(e) => setExForm({ ...exForm, target_area: e.target.value })} /></Field>
          </div>
          <Field label="How to Perform (one step per line)">
            <textarea rows={4} className={inputCls} value={exForm.instructions} onChange={(e) => setExForm({ ...exForm, instructions: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setExModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Exercise</Button>
          </div>
        </form>
      </Modal>

      <Modal open={wModal} title="Create Workout" onClose={() => setWModal(false)}>
        <form onSubmit={saveWorkout} className="space-y-3.5">
          <Field label="Workout Title"><input required className={inputCls} value={wForm.title} onChange={(e) => setWForm({ ...wForm, title: e.target.value })} placeholder="e.g. Upper Body Blast" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Category"><select className={inputCls} value={wForm.category} onChange={(e) => setWForm({ ...wForm, category: e.target.value })}><option>Strength</option><option>Hypertrophy</option><option>HIIT</option><option>Flexibility</option><option>Core</option></select></Field>
            <Field label="Duration (min)"><input type="number" className={inputCls} value={wForm.duration_mins} onChange={(e) => setWForm({ ...wForm, duration_mins: Number(e.target.value) })} /></Field>
            <Field label="Calories"><input type="number" className={inputCls} value={wForm.calories_est} onChange={(e) => setWForm({ ...wForm, calories_est: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Target Muscles"><input className={inputCls} value={wForm.target_muscles} onChange={(e) => setWForm({ ...wForm, target_muscles: e.target.value })} /></Field>
          <Field label="Description"><textarea rows={2} className={inputCls} value={wForm.description} onChange={(e) => setWForm({ ...wForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setWModal(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Create Workout</Button>
          </div>
        </form>
      </Modal>

      <Modal open={cModal} title="Add Cardio Session" onClose={() => setCModal(false)}>
        <form onSubmit={saveCardio} className="space-y-3.5">
          <Field label="Session Name"><input required className={inputCls} value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Type"><select className={inputCls} value={cForm.cardio_type} onChange={(e) => setCForm({ ...cForm, cardio_type: e.target.value })}><option>HIIT</option><option>LISS</option><option>Interval</option><option>Endurance</option></select></Field>
            <Field label="Duration (min)"><input type="number" className={inputCls} value={cForm.duration_mins} onChange={(e) => setCForm({ ...cForm, duration_mins: Number(e.target.value) })} /></Field>
            <Field label="Distance (km)"><input type="number" step="0.1" className={inputCls} value={cForm.distance_km} onChange={(e) => setCForm({ ...cForm, distance_km: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Description"><textarea rows={2} className={inputCls} value={cForm.description} onChange={(e) => setCForm({ ...cForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Add Cardio</Button>
          </div>
        </form>
      </Modal>

      <Modal open={sModal} title="Create Workout Schedule" onClose={() => setSModal(false)}>
        <form onSubmit={saveSchedule} className="space-y-3.5">
          <Field label="Schedule Title"><input required className={inputCls} value={sForm.title} onChange={(e) => setSForm({ ...sForm, title: e.target.value })} placeholder="e.g. Lean Strength 10-Week" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Weeks"><input type="number" className={inputCls} value={sForm.total_weeks} onChange={(e) => setSForm({ ...sForm, total_weeks: Number(e.target.value) })} /></Field>
            <Field label="Days / Week"><input type="number" className={inputCls} value={sForm.days_per_week} onChange={(e) => setSForm({ ...sForm, days_per_week: Number(e.target.value) })} /></Field>
            <Field label="Level"><select className={inputCls} value={sForm.level} onChange={(e) => setSForm({ ...sForm, level: e.target.value })}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field>
          </div>
          <Field label="Goal"><input className={inputCls} value={sForm.goal} onChange={(e) => setSForm({ ...sForm, goal: e.target.value })} /></Field>
          <Field label="Description"><textarea rows={2} className={inputCls} value={sForm.description} onChange={(e) => setSForm({ ...sForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
