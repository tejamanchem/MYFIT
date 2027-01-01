import React, { useState } from 'react';
import { ArrowLeft, Check, Plus, X, Scale } from 'lucide-react';
import { ClientSnapshot, FoodItem } from '../../lib/types';
import { FoodAvatar, WorkoutBanner } from '../../components/MediaAssets';
import { MacroRing } from '../../components/Charts';
import { api } from '../../lib/api';
import { calcScaledMacros } from '../../lib/format';

export function ClientNutrition({
  snap,
  onBack,
  onLogged,
}: {
  snap: ClientSnapshot;
  onBack: () => void;
  onLogged: () => void;
}) {
  const [view, setView] = useState<'diary' | 'plan'>('diary');
  const [addOpen, setAddOpen] = useState(false);
  const [mealName, setMealName] = useState('Breakfast');
  const [selectedFoodId, setSelectedFoodId] = useState<number>(snap.food_items[0]?.id || 1);
  const [amount, setAmount] = useState(1);
  const [unitMode, setUnitMode] = useState<'serving' | 'gm' | 'ml'>('serving');

  const food: FoodItem | undefined = snap.food_items.find((f) => f.id === selectedFoodId);
  const scaled = food ? calcScaledMacros(food, amount, unitMode) : null;

  const calPct = Math.min(100, Math.round((snap.nutrition_today.calories / Math.max(1, snap.client.daily_calorie_target)) * 100));
  const pPct = Math.min(100, Math.round((snap.nutrition_today.protein_g / Math.max(1, snap.client.daily_protein_target)) * 100));
  const fPct = Math.min(100, Math.round((snap.nutrition_today.fat_g / Math.max(1, snap.client.daily_fat_target)) * 100));
  const cPct = Math.min(100, Math.round((snap.nutrition_today.carbs_g / Math.max(1, snap.client.daily_carb_target)) * 100));

  const mealGroups = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  const todayLabel = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  const handleAddFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!food || !scaled) return;
    await api.post('/client-logs', {
      client_id: snap.client.id,
      log_type: 'meal',
      value_num: scaled.calories,
      value_unit: 'kcal',
      label: food.name,
      payload: {
        meal_name: mealName,
        protein_g: scaled.protein_g,
        fat_g: scaled.fat_g,
        carbs_g: scaled.carbs_g,
        amount_label: `${amount} ${unitMode === 'serving' ? food.serving_unit : unitMode} · ${scaled.grams} ${food.base_unit}`,
      },
    });
    setAddOpen(false);
    onLogged();
  };

  // Meal Plan view matching Screenshot 1 panel 4!
  if (view === 'plan' && snap.meal_plan) {
    const mp = snap.meal_plan;
    const mpP = Math.round(((mp.protein_g * 4) / Math.max(1, mp.total_calories)) * 100);
    const mpF = Math.round(((mp.fat_g * 9) / Math.max(1, mp.total_calories)) * 100);
    const mpC = Math.max(0, 100 - mpP - mpF);
    return (
      <div className="bg-white min-h-full pb-24">
        <div className="relative">
          <WorkoutBanner theme="emerald" title={mp.title} badge="Meal Plan" height={190} />
          <button onClick={onBack} className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center text-coral-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{mp.title}</h1>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(mp.tags || []).map((t) => (
                <span key={t} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">{t}</span>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">{mp.description}</p>
          </div>

          <div className="text-lg font-extrabold text-slate-900">{mp.total_calories.toLocaleString()} <span className="text-xs font-medium text-slate-400">cals</span></div>
          <div className="flex justify-around py-3 rounded-2xl bg-slate-50">
            <MacroRing grams={mp.protein_g} pct={mpP} label="Protein" color="#22C55E" />
            <MacroRing grams={mp.fat_g} pct={mpF} label="Fat" color="#10B981" />
            <MacroRing grams={mp.carbs_g} pct={mpC} label="Carbs" color="#3B82F6" />
          </div>

          <div className="space-y-2.5">
            {(mp.meals || []).map((m, i) => (
              <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex justify-between text-xs font-bold text-slate-900 mb-2">
                  <span>{m.meal_name}</span>
                  <span className="text-slate-500">{m.target_cals} cals</span>
                </div>
                <div className="space-y-1.5">
                  {(m.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>{it.name} <span className="text-slate-400">({it.amount_label})</span></span>
                      <span className="font-semibold">{it.calories} cal</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="sticky bottom-0 p-3 flex justify-center bg-white/95 border-t border-slate-100">
          <div className="inline-flex bg-slate-100 p-1 rounded-full">
            <button onClick={() => setView('diary')} className="px-5 py-1.5 rounded-full text-xs font-bold text-slate-500">Food Diary</button>
            <button onClick={() => setView('plan')} className="px-5 py-1.5 rounded-full text-xs font-bold bg-coral-500 text-white shadow">Meal Plan</button>
          </div>
        </div>
      </div>
    );
  }

  // Food Diary View matching Screenshot 1 panel 3!
  return (
    <div className="bg-white min-h-full pb-24 flex flex-col">
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-slate-100">
        <button onClick={onBack} className="text-coral-500"><ArrowLeft className="w-5 h-5" /></button>
        <span className="text-sm font-bold text-slate-900">Today, {todayLabel}</span>
        <button onClick={() => setAddOpen(true)} className="text-coral-500"><Plus className="w-5 h-5" /></button>
      </div>

      <div className="p-4 space-y-4 flex-1">
        <div>
          <div className="text-xl font-extrabold text-slate-900">
            {snap.nutrition_today.calories.toLocaleString()}
            <span className="text-xs font-medium text-slate-400"> / {snap.client.daily_calorie_target.toLocaleString()} cals</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 mt-2 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${calPct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-3 mt-3">
            {[
              { label: 'Protein', val: `${snap.nutrition_today.protein_g}/${snap.client.daily_protein_target}g`, pct: pPct, color: 'bg-emerald-500' },
              { label: 'Fat', val: `${snap.nutrition_today.fat_g}/${snap.client.daily_fat_target}g`, pct: fPct, color: 'bg-emerald-500' },
              { label: 'Carbs', val: `${snap.nutrition_today.carbs_g}/${snap.client.daily_carb_target}g`, pct: cPct, color: 'bg-emerald-500' },
            ].map((m) => (
              <div key={m.label}>
                <div className="text-[10px] font-semibold text-slate-500">{m.label}</div>
                <div className="h-1.5 rounded-full bg-slate-100 my-1 overflow-hidden">
                  <div className={`h-full ${m.color} rounded-full`} style={{ width: `${m.pct}%` }} />
                </div>
                <div className="text-[10px] font-bold text-slate-800">{m.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Meal Groups */}
        <div className="space-y-4">
          {mealGroups.map((group) => {
            const logs = snap.nutrition_today.logs.filter((l) => (l.payload?.meal_name || 'Breakfast') === group);
            const sumCals = Math.round(logs.reduce((s, l) => s + Number(l.value_num || 0), 0));
            return (
              <div key={group} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{group}</span>
                  <span className="text-xs font-semibold text-slate-500">{sumCals} cals</span>
                </div>
                {logs.map((l) => (
                  <div key={l.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50">
                    <FoodAvatar iconKey="food" size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{l.label}</div>
                      <div className="text-[10px] text-slate-500">{l.payload?.amount_label || `${l.value_num} cals`} · {Math.round(l.value_num)} cals</div>
                    </div>
                    <span className="w-6 h-6 rounded-full bg-coral-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </div>
                ))}
                <button
                  onClick={() => { setMealName(group); setAddOpen(true); }}
                  className="w-full py-2 rounded-xl border border-dashed border-coral-300 text-coral-500 text-xs font-bold hover:bg-coral-50 transition"
                >
                  + Add Food
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pill Toggle */}
      <div className="sticky bottom-0 p-3 flex justify-center bg-white/95 border-t border-slate-100">
        <div className="inline-flex bg-slate-100 p-1 rounded-full">
          <button onClick={() => setView('diary')} className="px-5 py-1.5 rounded-full text-xs font-bold bg-coral-500 text-white shadow">Food Diary</button>
          <button onClick={() => setView('plan')} className="px-5 py-1.5 rounded-full text-xs font-bold text-slate-500">Meal Plan</button>
        </div>
      </div>

      {/* Add Food Modal with Live 1-for-1 Grams Conversion */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-2">
          <form onSubmit={handleAddFood} className="w-full max-w-sm bg-white rounded-2xl p-4 space-y-3 shadow-elevated">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Log Food — {mealName}</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="text-slate-400"><X className="w-4 h-4" /></button>
            </div>
            <select
              value={selectedFoodId}
              onChange={(e) => { setSelectedFoodId(Number(e.target.value)); setAmount(1); setUnitMode('serving'); }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            >
              {snap.food_items.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.calories} cals / {f.serving_label})</option>
              ))}
            </select>
            {food && scaled && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
                  <span className="flex items-center gap-1"><Scale className="w-3.5 h-3.5" /> 1 {food.serving_unit} = {food.grams_per_serving} {food.base_unit}</span>
                  <div className="inline-flex bg-white rounded-full p-0.5">
                    {(['serving', food.base_unit] as const).map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => { setUnitMode(m); setAmount(m === 'serving' ? 1 : food.grams_per_serving); }}
                        className={`px-2 py-0.5 rounded-full text-[10px] ${unitMode === m ? 'bg-emerald-600 text-white' : 'text-emerald-700'}`}
                      >
                        {m === 'serving' ? food.serving_unit : m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="number" step="0.1" min="0.1" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-24 px-2 py-1.5 rounded-lg border border-emerald-300 text-center font-bold text-sm" />
                  <span className="text-xs text-emerald-900 font-semibold">{unitMode === 'serving' ? food.serving_unit : food.base_unit} ({scaled.grams}{food.base_unit})</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-800 pt-1">
                  <span>{scaled.calories} cals</span>
                  <span className="text-emerald-700">P {scaled.protein_g}g</span>
                  <span className="text-amber-600">F {scaled.fat_g}g</span>
                  <span className="text-blue-600">C {scaled.carbs_g}g</span>
                </div>
              </div>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-coral-500 text-white text-sm font-bold">Add to {mealName}</button>
          </form>
        </div>
      )}
    </div>
  );
}
