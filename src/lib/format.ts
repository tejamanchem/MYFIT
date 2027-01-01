export function formatCurrency(amount: number, currency = 'USD'): string {
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  return `${sym}${Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  if (isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
}

export function formatFullDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  if (isNaN(d.getTime())) return iso.slice(11, 16);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function getWeekStrip() {
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  return letters.map((letter, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    const isToday = d.toDateString() === now.toDateString();
    const isPast = d < now && !isToday;
    return { letter, dayNum: d.getDate(), iso: d.toISOString().slice(0, 10), isToday, isPast };
  });
}

export function calcScaledMacros(
  food: { grams_per_serving: number; calories: number; protein_g: number; fat_g: number; carbs_g: number; fiber_g?: number },
  amount: number,
  mode: 'serving' | 'gm' | 'ml'
) {
  const gps = Number(food.grams_per_serving) || 100;
  const ratio = mode === 'gm' || mode === 'ml' ? amount / gps : amount;
  const grams = mode === 'gm' || mode === 'ml' ? amount : amount * gps;
  return {
    grams: Math.round(grams * 10) / 10,
    calories: Math.round((Number(food.calories) || 0) * ratio),
    protein_g: Math.round((Number(food.protein_g) || 0) * ratio * 10) / 10,
    fat_g: Math.round((Number(food.fat_g) || 0) * ratio * 10) / 10,
    carbs_g: Math.round((Number(food.carbs_g) || 0) * ratio * 10) / 10,
    fiber_g: Math.round((Number(food.fiber_g) || 0) * ratio * 10) / 10,
  };
}

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}
