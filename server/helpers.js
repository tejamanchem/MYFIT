import crypto from 'node:crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

export function makeToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  res.end(body);
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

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

export function computeScaledMacros(food, amount, unitMode = 'serving') {
  const gramsPerServing = Number(food.grams_per_serving) || 100;
  let ratio = 1;
  let totalGrams = gramsPerServing;
  if (unitMode === 'gm' || unitMode === 'ml') {
    totalGrams = Number(amount) || 0;
    ratio = totalGrams / gramsPerServing;
  } else {
    ratio = Number(amount) || 0;
    totalGrams = ratio * gramsPerServing;
  }
  return {
    grams: Math.round(totalGrams * 10) / 10,
    calories: Math.round((Number(food.calories) || 0) * ratio),
    protein_g: Math.round((Number(food.protein_g) || 0) * ratio * 10) / 10,
    fat_g: Math.round((Number(food.fat_g) || 0) * ratio * 10) / 10,
    carbs_g: Math.round((Number(food.carbs_g) || 0) * ratio * 10) / 10,
    fiber_g: Math.round((Number(food.fiber_g) || 0) * ratio * 10) / 10,
  };
}
