import React, { useState } from 'react';
import { Calendar, Droplets, Flame, Dumbbell, Utensils, ChevronRight, Check, Radio } from 'lucide-react';
import { ClientSnapshot, Workout } from '../../lib/types';
import { ProgressRing } from '../../components/Charts';
import { WorkoutBanner } from '../../components/MediaAssets';
import { getWeekStrip } from '../../lib/format';
import { api } from '../../lib/api';

export function ClientHome({
  snap,
  onOpenWorkout,
  onOpenNutrition,
  onOpenWater,
  onOpenProgress,
}: {
  snap: ClientSnapshot;
  onOpenWorkout: (w: Workout) => void;
  onOpenNutrition: () => void;
  onOpenWater: () => void;
  onOpenProgress: () => void;
}) {
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const week = getWeekStrip();
  const firstName = (snap.client.name || 'Gaurav').split(' ')[0];
  const todayWorkout = snap.workouts[0];
  const coolDown = snap.workouts[1];
  const liveNow = (snap.live_sessions || []).find((s) => s.status === 'live');
  const calPct = Math.min(100, Math.round((snap.nutrition_today.calories / Math.max(1, snap.client.daily_calorie_target)) * 100));
  const waterPct = Math.min(100, Math.round((snap.water.today_ml / Math.max(1, snap.water.target_ml)) * 100));
  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="p-4 pb-24 space-y-5 bg-[#FAFAFA] min-h-full">
      {/* Header matching Screenshot 2 */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-2xl font-normal text-slate-900 tracking-tight">
            Hello <b className="font-extrabold">{firstName}</b>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Today · {todayLabel}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setViewMode(viewMode === 'day' ? 'week' : 'day')}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-coral-500 shadow-sm"
            title="Toggle Day / Week view"
          >
            <Calendar className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenProgress}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm"
            style={{ backgroundColor: snap.client.avatar_color || '#3B82F6' }}
          >
            {snap.client.avatar_initials}
          </button>
        </div>
      </div>

      {/* 7-day Calendar Strip with red active ring */}
      <div className="bg-white rounded-2xl p-3 shadow-card border border-slate-100 flex justify-between">
        {week.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-bold text-slate-400">
              {d.isPast ? <Check className="w-3 h-3 text-coral-500 inline" /> : d.letter}
            </span>
            <div
              className={`w-8 h-10 rounded-full flex flex-col items-center justify-center text-xs font-bold transition ${
                d.isToday
                  ? 'border-2 border-coral-500 text-coral-600 bg-coral-50/50'
                  : 'text-slate-700'
              }`}
            >
              {d.dayNum}
            </div>
          </div>
        ))}
      </div>

      {liveNow && (
        <div className="bg-gradient-to-r from-rose-600 to-coral-500 rounded-2xl p-3.5 text-white shadow-card flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
              <Radio className="w-3 h-3 animate-pulse" /> Live Now · {liveNow.active_count} joined
            </div>
            <div className="text-sm font-bold truncate mt-1">{liveNow.title}</div>
          </div>
          <a
            href={liveNow.stream_room_url}
            target="_blank"
            rel="noreferrer"
            onClick={() => api.post(`/live-sessions/${liveNow.id}/join`, { client_id: snap.client.id, participant_name: snap.client.name, role: 'client' }).catch(() => {})}
            className="px-3.5 py-1.5 rounded-full bg-white text-rose-600 text-xs font-extrabold shrink-0 shadow"
          >
            Join
          </a>
        </div>
      )}

      {viewMode === 'day' ? (
        <>
          {/* Today's Workout */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Today&apos;s Workout</h2>
            <div className="bg-white rounded-2xl p-3.5 shadow-card border border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1">
                  {snap.workout_schedule?.title || 'Bodybuilding 2.0'} <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Week {snap.client.current_week} · Day {snap.client.current_day}
                </div>
              </div>
              <ProgressRing pct={20} size={42} stroke={4} color="#F25C43" track="#FEE2E2" />
            </div>

            {todayWorkout && (
              <button onClick={() => onOpenWorkout(todayWorkout)} className="w-full text-left active:scale-[0.99] transition">
                <WorkoutBanner
                  theme="slate"
                  title={todayWorkout.title}
                  subtitle={`${todayWorkout.duration_mins} mins · ${todayWorkout.intensity} Intensity`}
                  badge={todayWorkout.category}
                  height={165}
                />
              </button>
            )}
          </div>

          {/* Today's Meal */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Meal</h2>
              <button onClick={onOpenNutrition} className="text-xs font-semibold text-emerald-600">Open Diary</button>
            </div>
            <button onClick={onOpenNutrition} className="w-full bg-white rounded-2xl p-4 shadow-card border border-slate-100 text-left space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-slate-900">
                      {snap.nutrition_today.calories.toLocaleString()}
                      <span className="text-xs font-medium text-slate-400"> / {snap.client.daily_calorie_target.toLocaleString()} cals</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      P {snap.nutrition_today.protein_g}g · F {snap.nutrition_today.fat_g}g · C {snap.nutrition_today.carbs_g}g
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${calPct}%` }} />
              </div>
            </button>
          </div>

          {/* Water Quick Card */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Activity &amp; Hydration</h2>
            <button onClick={onOpenWater} className="w-full bg-white rounded-2xl p-4 shadow-card border border-slate-100 text-left space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Water</div>
                    <div className="text-base font-extrabold text-slate-900">
                      {snap.water.today_ml.toLocaleString()}
                      <span className="text-xs font-medium text-slate-400"> / {snap.water.target_ml.toLocaleString()} ml</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                <div className="h-full bg-sky-500 rounded-full transition-all" style={{ width: `${waterPct}%` }} />
              </div>
            </button>
          </div>
        </>
      ) : (
        /* Day/Week Card Overview matching Screenshot 2 Screen 3 */
        <div className="space-y-4">
          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Workouts</h2>
            <div className="space-y-2.5">
              {[todayWorkout, coolDown].filter(Boolean).map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => onOpenWorkout(w)}
                  className="w-full bg-white rounded-2xl p-3 shadow-card border border-slate-100 flex items-center gap-3 text-left"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 ${i === 0 ? 'bg-gradient-to-br from-coral-400 to-rose-500' : 'bg-gradient-to-br from-amber-400 to-orange-500'}`}>
                    {i === 0 ? <Dumbbell className="w-5 h-5" /> : <Flame className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-slate-400">{w.category}</div>
                    <div className="text-sm font-bold text-slate-900 truncate">{w.title}</div>
                    <div className="text-[11px] text-slate-500">{w.duration_mins} mins</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nutrition</h2>
            <button onClick={onOpenNutrition} className="w-full bg-white rounded-2xl p-3 shadow-card border border-slate-100 flex items-center gap-3 text-left">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center text-white shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-slate-900">{snap.nutrition_today.calories.toLocaleString()} / {snap.client.daily_calorie_target.toLocaleString()} cals</div>
                <div className="text-[11px] text-slate-500">P {snap.nutrition_today.protein_g}g · F {snap.nutrition_today.fat_g}g · C {snap.nutrition_today.carbs_g}g</div>
                <div className="h-1.5 rounded-full bg-emerald-100 mt-1.5 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${calPct}%` }} /></div>
              </div>
            </button>
          </div>

          <div>
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Activity</h2>
            <button onClick={onOpenWater} className="w-full bg-white rounded-2xl p-3 shadow-card border border-slate-100 flex items-center gap-3 text-left">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white shrink-0">
                <Droplets className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-[11px] text-slate-400">Water</div>
                <div className="text-sm font-bold text-slate-900">{snap.water.today_ml.toLocaleString()} / {snap.water.target_ml.toLocaleString()} ml</div>
                <div className="h-1.5 rounded-full bg-sky-100 mt-1.5 overflow-hidden"><div className="h-full bg-sky-500" style={{ width: `${waterPct}%` }} /></div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Floating Day/Week Pill Switcher matching Screenshot 2 */}
      <div className="flex justify-center pt-2">
        <div className="inline-flex rounded-full bg-white border border-slate-200 shadow-elevated p-1">
          {(['day', 'week'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize transition ${
                viewMode === m ? 'bg-sky-100 text-sky-700' : 'text-slate-500'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
