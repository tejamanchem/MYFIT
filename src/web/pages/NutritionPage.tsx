import React, { useEffect, useState } from 'react';
import {
  Plus, Trash2, Utensils, ChefHat, ClipboardList, Pill, Layers, CalendarRange, Scale, CheckCircle2,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  FoodItem, MealPlan, MealSchedule, Recipe, Supplement, SupplementPlan, UnitConversion,
} from '../../lib/types';
import { Badge, Button, EmptyState, Field, SearchInput, inputCls } from '../../components/UI';
import { FoodAvatar, WorkoutBanner } from '../../components/MediaAssets';
import { MacroRing } from '../../components/Charts';
import { Modal } from '../../components/Modal';
import { calcScaledMacros } from '../../lib/format';

export function NutritionPage({
  subTab,
  onSubTabChange,
  toast,
}: {
  subTab: string;
  onSubTabChange: (s: string) => void;
  toast: (msg: string) => void;
}) {
  const tab = subTab || 'food-items';
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [suppPlans, setSuppPlans] = useState<SupplementPlan[]>([]);
  const [mealSchedules, setMealSchedules] = useState<MealSchedule[]>([]);
  const [conversions, setConversions] = useState<UnitConversion[]>([]);

  const [search, setSearch] = useState('');
  const [selectedFoodId, setSelectedFoodId] = useState<number | null>(null);
  const [calcAmt, setCalcAmt] = useState<number>(1);
  const [calcMode, setCalcMode] = useState<'serving' | 'gm' | 'ml'>('serving');

  const [foodModal, setFoodModal] = useState(false);
  const [fForm, setFForm] = useState({
    name: '', category: 'Protein', serving_label: '1 serving', serving_unit: 'serving',
    grams_per_serving: 100, base_unit: 'gm' as 'gm' | 'ml', calories: 165,
    protein_g: 31, fat_g: 3.6, carbs_g: 0, fiber_g: 0, icon_key: 'food',
  });

  const [convModal, setConvModal] = useState(false);
  const [cForm, setCForm] = useState({ name: '', from_unit: 'cup', to_unit: 'gm', multiplier: 150, category: 'Dry Measure', notes: '' });

  const [mpModal, setMpModal] = useState(false);
  const [mpForm, setMpForm] = useState({ title: '', tags: 'High Protein, Balanced', description: '', total_calories: 1800, protein_g: 150, fat_g: 55, carbs_g: 175 });

  const [suppModal, setSuppModal] = useState(false);
  const [sForm, setSForm] = useState({ name: '', category: 'Performance', dosage_label: '1 scoop', timing: 'Post-Workout', frequency: 'Daily', benefits: '', brand: '' });

  const loadAll = async () => {
    const [f, r, mp, s, sp, ms, u] = await Promise.all([
      api.get<FoodItem[]>('/food-items'),
      api.get<Recipe[]>('/recipes'),
      api.get<MealPlan[]>('/meal-plans'),
      api.get<Supplement[]>('/supplements'),
      api.get<SupplementPlan[]>('/supplement-plans'),
      api.get<MealSchedule[]>('/meal-schedules'),
      api.get<UnitConversion[]>('/unit-conversions'),
    ]);
    setFoods(f);
    setRecipes(r);
    setMealPlans(mp);
    setSupplements(s);
    setSuppPlans(sp);
    setMealSchedules(ms);
    setConversions(u);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredFoods = foods.filter((f) => `${f.name} ${f.category}`.toLowerCase().includes(search.toLowerCase()));
  const selectedFood = foods.find((f) => f.id === selectedFoodId) || null;
  const scaled = selectedFood ? calcScaledMacros(selectedFood, calcAmt, calcMode) : null;

  const saveFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await api.post<FoodItem>('/food-items', {
      ...fForm,
      conversion_notes: `1 ${fForm.serving_unit} = ${fForm.grams_per_serving} ${fForm.base_unit}`,
    });
    setFoodModal(false);
    await loadAll();
    setSelectedFoodId(created.id);
    toast(`${created.name} added!`);
  };

  const saveConversion = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/unit-conversions', cForm);
    setConvModal(false);
    loadAll();
    toast('1-for-1 unit conversion added');
  };

  const saveMealPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/meal-plans', {
      ...mpForm,
      tags: mpForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
      meals: [
        { meal_name: 'Breakfast', target_cals: Math.round(mpForm.total_calories * 0.25), items: [] },
        { meal_name: 'Lunch', target_cals: Math.round(mpForm.total_calories * 0.35), items: [] },
        { meal_name: 'Dinner', target_cals: Math.round(mpForm.total_calories * 0.3), items: [] },
        { meal_name: 'Snacks', target_cals: Math.round(mpForm.total_calories * 0.1), items: [] },
      ],
      cover_theme: 'emerald',
      in_explore: 1,
    });
    setMpModal(false);
    loadAll();
    toast('Meal plan created');
  };

  const saveSupplement = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/supplements', sForm);
    setSuppModal(false);
    loadAll();
    toast('Supplement added');
  };

  const tabs = [
    { id: 'food-items', label: `Food Items (${foods.length})`, icon: Utensils },
    { id: 'recipes', label: 'Recipes', icon: ChefHat },
    { id: 'meal-plans', label: 'Meal Plans', icon: ClipboardList },
    { id: 'supplements', label: 'Supplements', icon: Pill },
    { id: 'supplement-plans', label: 'Supplement Plans', icon: Layers },
    { id: 'meal-schedules', label: 'Meal Schedules', icon: CalendarRange },
    { id: 'unit-settings', label: '1-for-1 Grams Settings', icon: Scale },
  ];

  return (
    <div className="h-[calc(100vh-52px)] flex flex-col bg-white overflow-hidden">
      {/* Sub-navigation matching Screenshot 8 + 1-for-1 unit settings */}
      <div className="px-6 py-2.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-white overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 shrink-0">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onSubTabChange(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
        <div className="shrink-0">
          {tab === 'food-items' && <Button variant="primary" size="sm" onClick={() => setFoodModal(true)}><Plus className="w-4 h-4" /> Add Food</Button>}
          {tab === 'unit-settings' && <Button variant="primary" size="sm" onClick={() => setConvModal(true)}><Plus className="w-4 h-4" /> Add Rule</Button>}
          {tab === 'meal-plans' && <Button variant="primary" size="sm" onClick={() => setMpModal(true)}><Plus className="w-4 h-4" /> New Meal Plan</Button>}
          {tab === 'supplements' && <Button variant="primary" size="sm" onClick={() => setSuppModal(true)}><Plus className="w-4 h-4" /> Add Supplement</Button>}
        </div>
      </div>

      {/* FOOD ITEMS — Master-Detail matching Screenshot 8 */}
      {tab === 'food-items' && (
        <div className="flex-1 flex min-h-0">
          <div className="w-[340px] shrink-0 border-r border-slate-200 flex flex-col bg-white relative">
            <div className="p-3.5 border-b border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Food Items ({filteredFoods.length})</h2>
              </div>
              <SearchInput value={search} onChange={setSearch} placeholder="Search foods..." />
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pb-20">
              {filteredFoods.map((f) => (
                <button
                  key={f.id}
                  onClick={() => { setSelectedFoodId(f.id); setCalcAmt(1); setCalcMode('serving'); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                    selectedFoodId === f.id ? 'bg-blue-50/70 border-l-2 border-blue-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <FoodAvatar iconKey={f.icon_key} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800 truncate">{f.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {f.serving_label} · {f.grams_per_serving} {f.base_unit} · {f.calories} cals
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setFoodModal(true)}
              className="absolute bottom-5 right-5 w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-elevated flex items-center justify-center transition"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto bg-slate-50/40 p-8">
            {!selectedFood ? (
              <EmptyState
                icon={<Utensils className="w-8 h-8" />}
                title="Select a Food Item to View"
                description="Inspect exact macros, gram conversions, and test the live 1-for-1 serving calculator."
              />
            ) : (
              <div className="max-w-2xl mx-auto space-y-5 animate-fade-up">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <FoodAvatar iconKey={selectedFood.icon_key} size={68} />
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900">{selectedFood.name}</h1>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge tone="green">{selectedFood.category}</Badge>
                          <span className="text-xs text-slate-500">1 {selectedFood.serving_unit} = <b>{selectedFood.grams_per_serving} {selectedFood.base_unit}</b></span>
                        </div>
                      </div>
                    </div>
                    <Button variant="danger" size="sm" onClick={async () => { await api.del(`/food-items/${selectedFood.id}`); setSelectedFoodId(null); loadAll(); toast('Food item deleted'); }}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Live 1-for-1 Serving <-> Grams Converter */}
                  <div className="mt-6 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                        <Scale className="w-4 h-4" /> Live 1-for-1 Serving / Grams Conversion
                      </span>
                      <div className="inline-flex rounded-full bg-white p-0.5 border border-emerald-200">
                        {(['serving', selectedFood.base_unit] as const).map((m) => (
                          <button
                            key={m}
                            onClick={() => {
                              setCalcMode(m);
                              setCalcAmt(m === 'serving' ? 1 : selectedFood.grams_per_serving);
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${calcMode === m ? 'bg-emerald-600 text-white' : 'text-emerald-700'}`}
                          >
                            {m === 'serving' ? selectedFood.serving_unit : m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mb-4">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={calcAmt}
                        onChange={(e) => setCalcAmt(Number(e.target.value))}
                        className="w-28 px-3 py-2 rounded-xl border border-emerald-300 bg-white font-bold text-slate-900 text-center"
                      />
                      <span className="text-sm font-semibold text-emerald-900">
                        {calcMode === 'serving' ? selectedFood.serving_unit : selectedFood.base_unit} = <b>{scaled?.grams} {selectedFood.base_unit}</b>
                      </span>
                    </div>
                    {scaled && (
                      <div className="grid grid-cols-4 gap-3 text-center">
                        <div className="bg-white rounded-xl p-3"><div className="text-[11px] text-slate-500">Calories</div><div className="text-lg font-bold text-slate-900">{scaled.calories}</div></div>
                        <div className="bg-white rounded-xl p-3"><div className="text-[11px] text-emerald-600 font-semibold">Protein</div><div className="text-lg font-bold text-slate-900">{scaled.protein_g}g</div></div>
                        <div className="bg-white rounded-xl p-3"><div className="text-[11px] text-amber-600 font-semibold">Fat</div><div className="text-lg font-bold text-slate-900">{scaled.fat_g}g</div></div>
                        <div className="bg-white rounded-xl p-3"><div className="text-[11px] text-blue-600 font-semibold">Carbs</div><div className="text-lg font-bold text-slate-900">{scaled.carbs_g}g</div></div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3 text-xs text-slate-600">
                    <div className="p-3 rounded-xl bg-slate-50 flex justify-between"><span>Fiber</span><b>{selectedFood.fiber_g}g</b></div>
                    <div className="p-3 rounded-xl bg-slate-50 flex justify-between"><span>Sugar</span><b>{selectedFood.sugar_g}g</b></div>
                    <div className="p-3 rounded-xl bg-slate-50 flex justify-between"><span>Sodium</span><b>{selectedFood.sodium_mg}mg</b></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RECIPES */}
      {tab === 'recipes' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
            {recipes.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card flex flex-col">
                <WorkoutBanner theme={r.cover_theme} title={r.title} badge={`${r.category} · ${r.prep_mins} mins`} height={125} />
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex justify-between text-xs font-bold mb-3">
                    <span>{r.calories} cals</span>
                    <span className="text-emerald-600">P {r.protein_g}g</span>
                    <span className="text-amber-600">F {r.fat_g}g</span>
                    <span className="text-blue-600">C {r.carbs_g}g</span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-600 mb-3">
                    {(r.ingredients || []).map((ing, i) => (
                      <div key={i} className="flex justify-between">
                        <span className="truncate">{ing.name}</span>
                        <span className="text-slate-400 shrink-0 ml-2">{ing.qty} {ing.unit} ({ing.grams}g)</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-auto pt-3 border-t border-slate-100">
                    {(r.instructions || [])[0]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEAL PLANS */}
      {tab === 'meal-plans' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mealPlans.map((mp) => {
              const pPct = Math.round(((mp.protein_g * 4) / Math.max(1, mp.total_calories)) * 100);
              const fPct = Math.round(((mp.fat_g * 9) / Math.max(1, mp.total_calories)) * 100);
              const cPct = Math.max(0, 100 - pPct - fPct);
              return (
                <div key={mp.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card">
                  <WorkoutBanner theme={mp.cover_theme} title={mp.title} subtitle={`${mp.total_calories} cals / day`} badge="Meal Plan" height={130} />
                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {(mp.tags || []).map((t) => <Badge key={t} tone="green">{t}</Badge>)}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{mp.description}</p>
                    <div className="flex justify-around py-3 bg-slate-50 rounded-2xl">
                      <MacroRing grams={mp.protein_g} pct={pPct} label="Protein" color="#22C55E" />
                      <MacroRing grams={mp.fat_g} pct={fPct} label="Fat" color="#10B981" />
                      <MacroRing grams={mp.carbs_g} pct={cPct} label="Carbs" color="#3B82F6" />
                    </div>
                    <div className="space-y-2">
                      {(mp.meals || []).map((m, i) => (
                        <div key={i} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">{m.meal_name}</span>
                          <span className="text-slate-500">{m.items?.length || 0} items · <b>{m.target_cals} cals</b></span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUPPLEMENTS */}
      {tab === 'supplements' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {supplements.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-2.5">
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-slate-900">{s.name}</h3>
                  <Badge tone="purple">{s.category}</Badge>
                </div>
                <div className="text-xs text-slate-500">Dosage: <b className="text-slate-700">{s.dosage_label}</b> · {s.timing}</div>
                <p className="text-xs text-slate-600">{s.benefits}</p>
                {s.warnings && <div className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg">{s.warnings}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUPPLEMENT PLANS */}
      {tab === 'supplement-plans' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-4xl mx-auto space-y-4">
            {suppPlans.map((sp) => (
              <div key={sp.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{sp.title}</h3>
                    <p className="text-xs text-slate-500">{sp.goal} · {sp.duration_weeks} Weeks</p>
                  </div>
                  <Badge tone="purple">{sp.items?.length || 0} items</Badge>
                </div>
                <p className="text-sm text-slate-600">{sp.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {(sp.items || []).map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.dosage} · {item.notes}</div>
                      </div>
                      <Badge tone="blue">{item.timing}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEAL SCHEDULES */}
      {tab === 'meal-schedules' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-5xl mx-auto space-y-4">
            {mealSchedules.map((ms) => (
              <div key={ms.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{ms.title}</h3>
                    <p className="text-xs text-slate-500">{ms.total_weeks} Weeks · {ms.assigned_count} clients assigned</p>
                  </div>
                  <Badge tone="green">Active</Badge>
                </div>
                <p className="text-sm text-slate-600">{ms.description}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <div key={d} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                      <div className="text-[11px] font-bold text-emerald-700 uppercase">{d}</div>
                      <div className="text-xs font-semibold text-slate-800 mt-1">{ms.days?.[d]?.label || 'Balanced'}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1-FOR-1 UNIT / GRAMS CONVERSION SETTINGS */}
      {tab === 'unit-settings' && (
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Scale className="w-5 h-5 text-emerald-600" /> 1-for-1 Serving &amp; Grams Conversion Settings
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Define exact gram/ml multipliers used across Meal Plans, Recipes, and the Client Mobile App Food Diary.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                      <th className="py-2.5 pr-4">Rule Name</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">1-for-1 Ratio</th>
                      <th className="py-2.5 pr-4">Notes</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {conversions.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-semibold text-slate-900 flex items-center gap-2">
                          {c.is_default ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : null}
                          {c.name}
                        </td>
                        <td className="py-3 pr-4"><Badge tone="slate">{c.category}</Badge></td>
                        <td className="py-3 pr-4 font-mono text-xs font-bold text-emerald-700 bg-emerald-50/50 rounded">
                          1 {c.from_unit} = {c.multiplier} {c.to_unit}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">{c.notes}</td>
                        <td className="py-3 text-right">
                          <button
                            onClick={async () => { await api.del(`/unit-conversions/${c.id}`); loadAll(); toast('Rule removed'); }}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={foodModal} title="Add Food Item" subtitle="Set exact grams per serving for automatic scaling" onClose={() => setFoodModal(false)}>
        <form onSubmit={saveFood} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Food Name"><input required className={inputCls} value={fForm.name} onChange={(e) => setFForm({ ...fForm, name: e.target.value })} placeholder="e.g. Greek Yogurt" /></Field>
            <Field label="Category"><input className={inputCls} value={fForm.category} onChange={(e) => setFForm({ ...fForm, category: e.target.value })} /></Field>
            <Field label="Serving Label"><input className={inputCls} value={fForm.serving_label} onChange={(e) => setFForm({ ...fForm, serving_label: e.target.value })} /></Field>
            <Field label="Grams / ml per 1 Serving"><input type="number" step="0.1" className={inputCls} value={fForm.grams_per_serving} onChange={(e) => setFForm({ ...fForm, grams_per_serving: Number(e.target.value) })} /></Field>
            <Field label="Calories"><input type="number" className={inputCls} value={fForm.calories} onChange={(e) => setFForm({ ...fForm, calories: Number(e.target.value) })} /></Field>
            <Field label="Protein (g)"><input type="number" step="0.1" className={inputCls} value={fForm.protein_g} onChange={(e) => setFForm({ ...fForm, protein_g: Number(e.target.value) })} /></Field>
            <Field label="Fat (g)"><input type="number" step="0.1" className={inputCls} value={fForm.fat_g} onChange={(e) => setFForm({ ...fForm, fat_g: Number(e.target.value) })} /></Field>
            <Field label="Carbs (g)"><input type="number" step="0.1" className={inputCls} value={fForm.carbs_g} onChange={(e) => setFForm({ ...fForm, carbs_g: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setFoodModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Food Item</Button>
          </div>
        </form>
      </Modal>

      <Modal open={convModal} title="Add 1-for-1 Conversion Rule" onClose={() => setConvModal(false)}>
        <form onSubmit={saveConversion} className="space-y-3.5">
          <Field label="Rule Name"><input required className={inputCls} value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} placeholder="e.g. Scoop Oats to Grams" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="From Unit"><input required className={inputCls} value={cForm.from_unit} onChange={(e) => setCForm({ ...cForm, from_unit: e.target.value })} /></Field>
            <Field label="Equals Multiplier"><input required type="number" step="0.01" className={inputCls} value={cForm.multiplier} onChange={(e) => setCForm({ ...cForm, multiplier: Number(e.target.value) })} /></Field>
            <Field label="To Unit"><input required className={inputCls} value={cForm.to_unit} onChange={(e) => setCForm({ ...cForm, to_unit: e.target.value })} /></Field>
          </div>
          <Field label="Category"><input className={inputCls} value={cForm.category} onChange={(e) => setCForm({ ...cForm, category: e.target.value })} /></Field>
          <Field label="Notes"><input className={inputCls} value={cForm.notes} onChange={(e) => setCForm({ ...cForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setConvModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Rule</Button>
          </div>
        </form>
      </Modal>

      <Modal open={mpModal} title="Create Meal Plan" onClose={() => setMpModal(false)}>
        <form onSubmit={saveMealPlan} className="space-y-3.5">
          <Field label="Plan Title"><input required className={inputCls} value={mpForm.title} onChange={(e) => setMpForm({ ...mpForm, title: e.target.value })} /></Field>
          <Field label="Tags (comma separated)"><input className={inputCls} value={mpForm.tags} onChange={(e) => setMpForm({ ...mpForm, tags: e.target.value })} /></Field>
          <div className="grid grid-cols-4 gap-3">
            <Field label="Calories"><input type="number" className={inputCls} value={mpForm.total_calories} onChange={(e) => setMpForm({ ...mpForm, total_calories: Number(e.target.value) })} /></Field>
            <Field label="Protein (g)"><input type="number" className={inputCls} value={mpForm.protein_g} onChange={(e) => setMpForm({ ...mpForm, protein_g: Number(e.target.value) })} /></Field>
            <Field label="Fat (g)"><input type="number" className={inputCls} value={mpForm.fat_g} onChange={(e) => setMpForm({ ...mpForm, fat_g: Number(e.target.value) })} /></Field>
            <Field label="Carbs (g)"><input type="number" className={inputCls} value={mpForm.carbs_g} onChange={(e) => setMpForm({ ...mpForm, carbs_g: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Description"><textarea rows={2} className={inputCls} value={mpForm.description} onChange={(e) => setMpForm({ ...mpForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setMpModal(false)}>Cancel</Button>
            <Button type="submit" variant="coral">Create Meal Plan</Button>
          </div>
        </form>
      </Modal>

      <Modal open={suppModal} title="Add Supplement" onClose={() => setSuppModal(false)}>
        <form onSubmit={saveSupplement} className="space-y-3.5">
          <Field label="Name"><input required className={inputCls} value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Category"><input className={inputCls} value={sForm.category} onChange={(e) => setSForm({ ...sForm, category: e.target.value })} /></Field>
            <Field label="Dosage"><input className={inputCls} value={sForm.dosage_label} onChange={(e) => setSForm({ ...sForm, dosage_label: e.target.value })} /></Field>
            <Field label="Timing"><input className={inputCls} value={sForm.timing} onChange={(e) => setSForm({ ...sForm, timing: e.target.value })} /></Field>
          </div>
          <Field label="Benefits"><textarea rows={2} className={inputCls} value={sForm.benefits} onChange={(e) => setSForm({ ...sForm, benefits: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSuppModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Add Supplement</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
