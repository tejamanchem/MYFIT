import React, { useEffect, useState } from 'react';
import { Dumbbell, Utensils, BookOpen, Settings2, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { MealPlan, ResourceItem, Workout } from '../../lib/types';
import { Badge, Button, Field, inputCls } from '../../components/UI';
import { WorkoutBanner } from '../../components/MediaAssets';

export function ExplorePage({
  subTab,
  onSubTabChange,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  toast: (msg: string) => void;
}) {
  const tab = subTab || 'workouts';
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [meals, setMeals] = useState<MealPlan[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [cfg, setCfg] = useState<any>({
    featured_title: 'Bodybuilding 2.0',
    featured_subtitle: 'Our #1 rated 8-week muscle & sculpting program.',
    visible_tabs: { workouts: true, nutrition: true, resources: true, payment_plans: true },
    allow_client_bookmarks: true,
    show_payment_upsell: true,
  });

  const loadAll = async () => {
    const [w, m, r, c] = await Promise.all([
      api.get<Workout[]>('/workouts'),
      api.get<MealPlan[]>('/meal-plans'),
      api.get<ResourceItem[]>('/resources'),
      api.get<any>('/config/explore_config'),
    ]);
    setWorkouts(w);
    setMeals(m);
    setResources(r);
    if (c && Object.keys(c).length) setCfg(c);
  };

  useEffect(() => { loadAll(); }, []);

  const toggleWorkout = async (w: Workout) => {
    await api.put(`/workouts/${w.id}`, { in_explore: w.in_explore ? 0 : 1 });
    loadAll();
    toast(w.in_explore ? 'Removed from Explore' : 'Published to Client Explore');
  };
  const toggleMeal = async (m: MealPlan) => {
    await api.put(`/meal-plans/${m.id}`, { in_explore: m.in_explore ? 0 : 1 });
    loadAll();
    toast(m.in_explore ? 'Removed from Explore' : 'Published to Client Explore');
  };
  const toggleResource = async (r: ResourceItem) => {
    await api.put(`/resources/${r.id}`, { in_explore: r.in_explore ? 0 : 1 });
    loadAll();
    toast(r.in_explore ? 'Removed from Explore' : 'Published to Client Explore');
  };
  const saveCfg = async () => {
    await api.put('/config/explore_config', cfg);
    toast('Explore configuration saved & synced');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Explore Content Hub</h1>
          <p className="text-xs text-slate-500 mt-0.5">Curate which workouts, nutrition guides, and resources clients discover inside their mobile app.</p>
        </div>
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {[
            { id: 'workouts', label: 'Workouts', icon: Dumbbell },
            { id: 'nutrition', label: 'Nutrition', icon: Utensils },
            { id: 'resources', label: 'Resources', icon: BookOpen },
            { id: 'configuration', label: 'Configuration', icon: Settings2 },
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
      </div>

      {tab === 'workouts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workouts.map((w) => (
            <div key={w.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
              <WorkoutBanner theme={w.cover_theme} title={w.title} subtitle={`${w.duration_mins} mins · ${w.intensity}`} badge={w.in_explore ? 'Live in Explore' : 'Hidden'} height={125} />
              <div className="p-4 flex items-center justify-between">
                <div className="text-xs text-slate-500">{w.downloads_count} downloads</div>
                <Button variant={w.in_explore ? 'secondary' : 'primary'} size="sm" onClick={() => toggleWorkout(w)}>
                  {w.in_explore ? <><EyeOff className="w-3.5 h-3.5" /> Hide</> : <><Eye className="w-3.5 h-3.5" /> Publish</>}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'nutrition' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meals.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
              <WorkoutBanner theme={m.cover_theme} title={m.title} subtitle={`${m.total_calories} cals · P ${m.protein_g}g`} badge={m.in_explore ? 'Live in Explore' : 'Hidden'} height={125} />
              <div className="p-4 flex items-center justify-between">
                <div className="flex gap-1.5">{(m.tags || []).slice(0, 2).map((t) => <Badge key={t} tone="green">{t}</Badge>)}</div>
                <Button variant={m.in_explore ? 'secondary' : 'primary'} size="sm" onClick={() => toggleMeal(m)}>
                  {m.in_explore ? 'Hide' : 'Publish'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'resources' && (
        <div className="space-y-3">
          {resources.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{r.title}</span>
                  <Badge tone="blue">{r.type}</Badge>
                  <Badge tone={r.in_explore ? 'green' : 'slate'}>{r.in_explore ? 'Visible' : 'Hidden'}</Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1">{r.description}</p>
              </div>
              <Button variant={r.in_explore ? 'secondary' : 'primary'} size="sm" onClick={() => toggleResource(r)}>
                {r.in_explore ? 'Hide' : 'Publish'}
              </Button>
            </div>
          ))}
        </div>
      )}

      {tab === 'configuration' && (
        <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Explore Tab Configuration</h2>
          <Field label="Featured Banner Title"><input className={inputCls} value={cfg.featured_title || ''} onChange={(e) => setCfg({ ...cfg, featured_title: e.target.value })} /></Field>
          <Field label="Featured Banner Subtitle"><input className={inputCls} value={cfg.featured_subtitle || ''} onChange={(e) => setCfg({ ...cfg, featured_subtitle: e.target.value })} /></Field>
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-slate-600">Visible Sections in Client Explore</div>
            {['workouts', 'nutrition', 'resources', 'payment_plans'].map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm text-slate-700 capitalize">
                <input
                  type="checkbox"
                  checked={!!cfg.visible_tabs?.[k]}
                  onChange={(e) => setCfg({ ...cfg, visible_tabs: { ...(cfg.visible_tabs || {}), [k]: e.target.checked } })}
                />
                Show {k.replace('_', ' ')}
              </label>
            ))}
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={!!cfg.allow_client_bookmarks} onChange={(e) => setCfg({ ...cfg, allow_client_bookmarks: e.target.checked })} />
              Allow clients to bookmark favorite workouts &amp; resources
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={!!cfg.show_payment_upsell} onChange={(e) => setCfg({ ...cfg, show_payment_upsell: e.target.checked })} />
              Display upgrade / payment plans inside Explore
            </label>
          </div>
          <Button variant="primary" onClick={saveCfg}><CheckCircle2 className="w-4 h-4" /> Save Configuration</Button>
        </div>
      )}
    </div>
  );
}
