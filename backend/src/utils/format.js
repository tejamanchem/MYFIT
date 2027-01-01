export function parseJsonField(val, fallback) {
  if (val == null || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function toJson(val, fallback = '[]') {
  if (val == null) return fallback;
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}

export function hydrateRow(row) {
  if (!row) return row;
  const out = { ...row };
  for (const [k, v] of Object.entries(out)) {
    if (k.endsWith('_json')) {
      const base = k.slice(0, -5);
      out[base] = parseJsonField(v, typeof v === 'string' && v.startsWith('{') ? {} : []);
    }
  }
  return out;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function daysAheadIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nowUtcStamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export function computeScaledMacros(food, amount, unitMode = 'serving') {
  const gps = Number(food.grams_per_serving) || 100;
  const isBase = unitMode === 'gm' || unitMode === 'ml';
  const totalGrams = isBase ? Number(amount) || 0 : (Number(amount) || 0) * gps;
  const ratio = totalGrams / gps;
  return {
    grams: Math.round(totalGrams * 10) / 10,
    calories: Math.round((Number(food.calories) || 0) * ratio),
    protein_g: Math.round((Number(food.protein_g) || 0) * ratio * 10) / 10,
    fat_g: Math.round((Number(food.fat_g) || 0) * ratio * 10) / 10,
    carbs_g: Math.round((Number(food.carbs_g) || 0) * ratio * 10) / 10,
    fiber_g: Math.round((Number(food.fiber_g) || 0) * ratio * 10) / 10,
  };
}
