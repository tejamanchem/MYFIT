import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initSchema, query, queryAll, queryOne, getConfig, setConfig } from './db.js';
import { seedDatabase } from './seed.js';
import {
  sendJson, readBody, parseJsonField, toJson,
  verifyPassword, makeToken, todayIso, computeScaledMacros,
} from './helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 4000);

// SSE clients for real-time updates across Web Dashboard & Mobile App
const sseClients = new Set();
function emitEvent(type, payload = {}) {
  const data = `data: ${JSON.stringify({ type, payload, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

function hydrateRow(row) {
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

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serveStatic(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Frontend build not found. Run npm run build or npm run dev.');
    return;
  }
  let target = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  if (reqPath === '/mobile' || reqPath.startsWith('/mobile/')) target = 'mobile.html';
  let filePath = path.join(DIST_DIR, target);
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, target.includes('mobile') ? 'mobile.html' : 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const SIMPLE_TABLES = {
  exercises: {
    fields: ['name', 'category', 'exercise_type', 'tracking_fields', 'equipment', 'muscle_groups_json', 'target_area_json', 'difficulty', 'icon_key', 'calories_per_min', 'instructions_json', 'video_url'],
    jsonMap: { muscle_groups: 'muscle_groups_json', target_area: 'target_area_json', instructions: 'instructions_json' },
    order: 'ORDER BY LOWER(name) ASC',
  },
  workouts: {
    fields: ['title', 'category', 'duration_mins', 'intensity', 'calories_est', 'heart_rate_range', 'target_muscles', 'description', 'items_json', 'home_items_json', 'cover_theme', 'in_explore', 'downloads_count'],
    jsonMap: { items: 'items_json', home_items: 'home_items_json' },
    order: 'ORDER BY id DESC',
  },
  cardio_activities: {
    fields: ['name', 'cardio_type', 'duration_mins', 'distance_km', 'calories_est', 'intensity', 'heart_rate_zone', 'description', 'intervals_json'],
    jsonMap: { intervals: 'intervals_json' },
    order: 'ORDER BY id DESC',
  },
  workout_schedules: {
    fields: ['title', 'total_weeks', 'days_per_week', 'level', 'goal', 'description', 'schedule_json', 'assigned_count', 'in_explore'],
    jsonMap: { schedule: 'schedule_json' },
    order: 'ORDER BY id DESC',
  },
  food_items: {
    fields: ['name', 'category', 'serving_label', 'serving_unit', 'grams_per_serving', 'base_unit', 'calories', 'protein_g', 'fat_g', 'carbs_g', 'fiber_g', 'sugar_g', 'sodium_mg', 'icon_key', 'brand', 'is_verified', 'is_favorite', 'conversion_notes'],
    jsonMap: {},
    order: 'ORDER BY LOWER(name) ASC',
  },
  unit_conversions: {
    fields: ['name', 'from_unit', 'to_unit', 'multiplier', 'category', 'notes', 'is_default'],
    jsonMap: {},
    order: 'ORDER BY category ASC, id ASC',
  },
  recipes: {
    fields: ['title', 'category', 'prep_mins', 'servings', 'calories', 'protein_g', 'fat_g', 'carbs_g', 'ingredients_json', 'instructions_json', 'cover_theme', 'in_explore'],
    jsonMap: { ingredients: 'ingredients_json', instructions: 'instructions_json' },
    order: 'ORDER BY id DESC',
  },
  meal_plans: {
    fields: ['title', 'tags_json', 'description', 'total_calories', 'protein_g', 'fat_g', 'carbs_g', 'meals_json', 'cover_theme', 'in_explore'],
    jsonMap: { tags: 'tags_json', meals: 'meals_json' },
    order: 'ORDER BY id DESC',
  },
  supplements: {
    fields: ['name', 'category', 'dosage_label', 'timing', 'frequency', 'benefits', 'warnings', 'brand'],
    jsonMap: {},
    order: 'ORDER BY LOWER(name) ASC',
  },
  supplement_plans: {
    fields: ['title', 'goal', 'duration_weeks', 'description', 'items_json'],
    jsonMap: { items: 'items_json' },
    order: 'ORDER BY id DESC',
  },
  meal_schedules: {
    fields: ['title', 'total_weeks', 'description', 'days_json', 'assigned_count'],
    jsonMap: { days: 'days_json' },
    order: 'ORDER BY id DESC',
  },
  resources: {
    fields: ['title', 'type', 'category', 'description', 'url_or_meta', 'size_label', 'duration_label', 'tags_json', 'assigned_client_ids_json', 'in_explore', 'views_count'],
    jsonMap: { tags: 'tags_json', assigned_client_ids: 'assigned_client_ids_json' },
    order: 'ORDER BY id DESC',
  },
  locations: {
    fields: ['name', 'kind', 'address_or_link', 'capacity', 'rooms_json', 'active'],
    jsonMap: { rooms: 'rooms_json' },
    order: 'ORDER BY id ASC',
  },
  appointments: {
    fields: ['title', 'kind', 'client_id', 'client_name', 'coach_name', 'location_id', 'location_name', 'date', 'start_time', 'end_time', 'duration_mins', 'capacity', 'booked_count', 'attendees_json', 'status', 'color', 'notes'],
    jsonMap: { attendees: 'attendees_json' },
    order: 'ORDER BY date ASC, start_time ASC',
  },
  smart_flows: {
    fields: ['title', 'description', 'trigger_event', 'active', 'enrolled_count', 'steps_json'],
    jsonMap: { steps: 'steps_json' },
    order: 'ORDER BY id DESC',
  },
  payment_plans: {
    fields: ['title', 'billing_type', 'price', 'currency', 'billing_cycle', 'duration_weeks', 'description', 'includes_json', 'how_it_works_json', 'active', 'subscriber_count', 'cover_theme', 'featured'],
    jsonMap: { includes: 'includes_json', how_it_works: 'how_it_works_json' },
    order: 'ORDER BY featured DESC, id ASC',
  },
  sales: {
    fields: ['client_id', 'client_name', 'payment_plan_id', 'plan_title', 'amount', 'currency', 'billing_type', 'status', 'payment_method', 'created_at'],
    jsonMap: {},
    order: 'ORDER BY created_at DESC, id DESC',
  },
  clients: {
    fields: [
      'user_id', 'name', 'email', 'phone', 'avatar_initials', 'avatar_color', 'online', 'status', 'plan_type',
      'flag_plans_to_update', 'flag_completing_soon', 'flag_payment_pending', 'flag_in_trial',
      'current_week', 'current_day', 'total_weeks', 'program_label', 'goal', 'gender', 'age', 'height_cm',
      'weight_kg', 'target_weight_kg', 'body_fat_pct', 'daily_calorie_target', 'daily_protein_target',
      'daily_fat_target', 'daily_carb_target', 'daily_water_target_ml',
      'assigned_workout_schedule_id', 'assigned_meal_schedule_id', 'assigned_meal_plan_id',
      'assigned_supplement_plan_id', 'assigned_payment_plan_id', 'lead_source', 'notes', 'joined_at', 'renewal_date',
    ],
    jsonMap: {},
    order: 'ORDER BY id ASC',
  },
};

function normalizeBodyForTable(body, cfg) {
  const out = {};
  for (const [k, v] of Object.entries(body || {})) {
    if (cfg.jsonMap[k]) {
      out[cfg.jsonMap[k]] = toJson(v, Array.isArray(v) ? '[]' : '{}');
    } else if (cfg.fields.includes(k)) {
      out[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
    }
  }
  return out;
}

const RESOURCE_ALIAS = {
  'exercises': 'exercises',
  'workouts': 'workouts',
  'cardio': 'cardio_activities',
  'workout-schedules': 'workout_schedules',
  'food-items': 'food_items',
  'unit-conversions': 'unit_conversions',
  'recipes': 'recipes',
  'meal-plans': 'meal_plans',
  'supplements': 'supplements',
  'supplement-plans': 'supplement_plans',
  'meal-schedules': 'meal_schedules',
  'resources': 'resources',
  'locations': 'locations',
  'appointments': 'appointments',
  'smart-flows': 'smart_flows',
  'payment-plans': 'payment_plans',
  'sales': 'sales',
  'clients': 'clients',
};

async function handleDashboardSummary() {
  const [clients, salesRows, unreadRow, pendingCiRow, upcomingRaw, recentCiRaw, countsRow, settings] = await Promise.all([
    queryAll('SELECT status, plan_type, flag_plans_to_update, flag_completing_soon FROM clients'),
    queryAll('SELECT amount, billing_type, status FROM sales'),
    queryOne("SELECT COUNT(*)::int AS c FROM messages WHERE sender_role = 'client' AND read_by_coach = 0"),
    queryOne("SELECT COUNT(*)::int AS c FROM check_ins WHERE status = 'pending'"),
    queryAll("SELECT * FROM appointments WHERE status != 'cancelled' ORDER BY date ASC, start_time ASC LIMIT 5"),
    queryAll('SELECT * FROM check_ins ORDER BY submitted_at DESC LIMIT 4'),
    queryOne(`SELECT
      (SELECT COUNT(*)::int FROM exercises) AS exercises,
      (SELECT COUNT(*)::int FROM workouts) AS workouts,
      (SELECT COUNT(*)::int FROM food_items) AS food_items,
      (SELECT COUNT(*)::int FROM meal_plans) AS meal_plans,
      (SELECT COUNT(*)::int FROM resources) AS resources,
      (SELECT COUNT(*)::int FROM smart_flows WHERE active = 1) AS smart_flows,
      (SELECT COUNT(*)::int FROM payment_plans WHERE active = 1) AS payment_plans`),
    getConfig('app_settings', {}),
  ]);

  const active = clients.filter((c) => c.status === 'active');
  const totalRevenue = salesRows.filter((s) => s.status === 'paid').reduce((a, b) => a + Number(b.amount || 0), 0);
  const pendingRevenue = salesRows.filter((s) => s.status === 'pending').reduce((a, b) => a + Number(b.amount || 0), 0);
  const mrr = salesRows.filter((s) => s.status === 'paid' && s.billing_type === 'subscription').reduce((a, b) => a + Number(b.amount || 0), 0);

  return {
    kpis: {
      leads: clients.filter((c) => c.status === 'lead').length,
      plans_to_assign: clients.filter((c) => c.status === 'plans_to_assign').length,
      plans_to_update: active.filter((c) => c.flag_plans_to_update).length,
      completing_soon: active.filter((c) => c.flag_completing_soon).length,
      messages: unreadRow?.c || 0,
      check_ins: pendingCiRow?.c || 0,
    },
    active_clients: {
      total: active.length,
      subscription: active.filter((c) => c.plan_type === 'subscription').length,
      one_time: active.filter((c) => c.plan_type === 'one_time').length,
      manual: active.filter((c) => c.plan_type === 'manual').length,
    },
    sales: {
      total_revenue: totalRevenue,
      pending_revenue: pendingRevenue,
      mrr,
      transactions_count: salesRows.length,
    },
    counts: countsRow,
    upcoming_appointments: upcomingRaw.map(hydrateRow),
    recent_checkins: recentCiRaw.map(hydrateRow),
    settings,
  };
}

async function handleClientSnapshot(clientId) {
  let client = await queryOne('SELECT * FROM clients WHERE id = $1', [clientId]);
  if (!client) client = await queryOne("SELECT * FROM clients WHERE status = 'active' ORDER BY id ASC LIMIT 1");
  if (!client) return { error: 'No client found' };

  const cid = client.id;
  const today = todayIso();

  const [
    mealPlanRaw, workoutScheduleRaw, suppPlanRaw, workoutsRaw, exercisesRaw,
    waterLogsRaw, workoutLogsRaw, mealLogsRaw, measurementsRaw, checkInsRaw,
    messages, resourcesRaw, paymentPlansRaw, foodItems, unitConversions, exploreConfig, settings,
  ] = await Promise.all([
    client.assigned_meal_plan_id
      ? queryOne('SELECT * FROM meal_plans WHERE id = $1', [client.assigned_meal_plan_id])
      : queryOne('SELECT * FROM meal_plans ORDER BY id ASC LIMIT 1'),
    client.assigned_workout_schedule_id
      ? queryOne('SELECT * FROM workout_schedules WHERE id = $1', [client.assigned_workout_schedule_id])
      : queryOne('SELECT * FROM workout_schedules ORDER BY id ASC LIMIT 1'),
    client.assigned_supplement_plan_id
      ? queryOne('SELECT * FROM supplement_plans WHERE id = $1', [client.assigned_supplement_plan_id])
      : Promise.resolve(null),
    queryAll('SELECT * FROM workouts ORDER BY id ASC'),
    queryAll('SELECT * FROM exercises ORDER BY LOWER(name) ASC'),
    queryAll("SELECT * FROM client_logs WHERE client_id = $1 AND log_type = 'water' ORDER BY log_date DESC, id DESC", [cid]),
    queryAll("SELECT * FROM client_logs WHERE client_id = $1 AND log_type = 'workout' ORDER BY log_date DESC, id DESC", [cid]),
    queryAll("SELECT * FROM client_logs WHERE client_id = $1 AND log_type = 'meal' AND log_date = $2 ORDER BY id ASC", [cid, today]),
    queryAll("SELECT * FROM client_logs WHERE client_id = $1 AND log_type = 'measurement' ORDER BY log_date ASC", [cid]),
    queryAll('SELECT * FROM check_ins WHERE client_id = $1 ORDER BY submitted_at DESC', [cid]),
    queryAll('SELECT * FROM messages WHERE client_id = $1 ORDER BY id ASC', [cid]),
    queryAll('SELECT * FROM resources WHERE in_explore = 1 ORDER BY id DESC'),
    queryAll('SELECT * FROM payment_plans WHERE active = 1 ORDER BY featured DESC, id ASC'),
    queryAll('SELECT * FROM food_items ORDER BY LOWER(name) ASC'),
    queryAll('SELECT * FROM unit_conversions ORDER BY category ASC, id ASC'),
    getConfig('explore_config', {}),
    getConfig('app_settings', {}),
  ]);

  const waterLogs = waterLogsRaw.map(hydrateRow);
  const mealLogs = mealLogsRaw.map(hydrateRow);
  const todayWaterMl = waterLogs.filter((l) => l.log_date === today).reduce((s, l) => s + Number(l.value_num || 0), 0);

  return {
    client,
    today,
    workout_schedule: hydrateRow(workoutScheduleRaw),
    workouts: workoutsRaw.map(hydrateRow),
    exercises: exercisesRaw.map(hydrateRow),
    meal_plan: hydrateRow(mealPlanRaw),
    supplement_plan: hydrateRow(suppPlanRaw),
    nutrition_today: {
      calories: Math.round(mealLogs.reduce((s, l) => s + Number(l.value_num || 0), 0)),
      protein_g: Math.round(mealLogs.reduce((s, l) => s + Number(l.payload?.protein_g || 0), 0) * 10) / 10,
      fat_g: Math.round(mealLogs.reduce((s, l) => s + Number(l.payload?.fat_g || 0), 0) * 10) / 10,
      carbs_g: Math.round(mealLogs.reduce((s, l) => s + Number(l.payload?.carbs_g || 0), 0) * 10) / 10,
      logs: mealLogs,
    },
    water: {
      today_ml: todayWaterMl,
      target_ml: client.daily_water_target_ml || 4000,
      logs: waterLogs,
    },
    workout_logs: workoutLogsRaw.map(hydrateRow),
    measurements: measurementsRaw.map(hydrateRow),
    check_ins: checkInsRaw.map(hydrateRow),
    messages,
    resources: resourcesRaw.map(hydrateRow),
    payment_plans: paymentPlansRaw.map(hydrateRow),
    food_items: foodItems,
    unit_conversions: unitConversions,
    explore_config: exploreConfig,
    settings,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    });
    res.end();
    return;
  }

  try {
    // SSE stream
    if (pathname === '/api/events' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    // Auth
    if (pathname === '/api/auth/login' && method === 'POST') {
      const { email, password } = await readBody(req);
      const user = await queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email || '']);
      if (!user || !verifyPassword(password || '', user.password_hash)) {
        return sendJson(res, 401, { error: 'Invalid email or password' });
      }
      const token = makeToken();
      await query('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, user.id]);
      const client = user.role === 'client' ? await queryOne('SELECT * FROM clients WHERE user_id = $1', [user.id]) : null;
      return sendJson(res, 200, {
        token,
        user: {
          id: user.id, name: user.name, email: user.email, role: user.role,
          avatar_initials: user.avatar_initials, avatar_color: user.avatar_color,
          client_id: client?.id || null,
        },
      });
    }

    if (pathname === '/api/health') {
      const row = await queryOne("SELECT current_database() AS db, version() AS version");
      return sendJson(res, 200, { ok: true, app: 'MyFit', database: 'postgres', db_name: row?.db, time: new Date().toISOString() });
    }

    if (pathname === '/api/dashboard' && method === 'GET') {
      return sendJson(res, 200, await handleDashboardSummary());
    }

    if (pathname === '/api/client-app/snapshot' && method === 'GET') {
      const clientId = Number(url.searchParams.get('client_id') || 1);
      return sendJson(res, 200, await handleClientSnapshot(clientId));
    }

    // Client Logs
    if (pathname === '/api/client-logs' && method === 'POST') {
      const body = await readBody(req);
      const clientId = Number(body.client_id || 1);
      const logDate = body.log_date || todayIso();
      const logType = body.log_type;
      const inserted = await queryOne(
        `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [clientId, logDate, logType, Number(body.value_num || 0), body.value_unit || '', body.label || '', toJson(body.payload || {}, '{}')]
      );
      if (logType === 'measurement' && body.label === 'Weight' && body.value_num) {
        await query('UPDATE clients SET weight_kg = $1 WHERE id = $2', [Number(body.value_num), clientId]);
      }
      emitEvent('client_log', { client_id: clientId, log_type: logType });
      return sendJson(res, 201, { id: inserted.id, ok: true });
    }
    if (pathname.startsWith('/api/client-logs/') && method === 'DELETE') {
      const id = Number(pathname.split('/').pop());
      await query('DELETE FROM client_logs WHERE id = $1', [id]);
      emitEvent('client_log', { deleted: id });
      return sendJson(res, 200, { ok: true });
    }

    // Nutrition 1-for-1 Serving <-> Grams converter
    if (pathname === '/api/nutrition/convert' && method === 'POST') {
      const { food_item_id, amount, unit_mode } = await readBody(req);
      const food = await queryOne('SELECT * FROM food_items WHERE id = $1', [Number(food_item_id)]);
      if (!food) return sendJson(res, 404, { error: 'Food item not found' });
      return sendJson(res, 200, {
        food_item: food,
        result: computeScaledMacros(food, Number(amount || 1), unit_mode || 'serving'),
      });
    }

    // Assign plans to client
    const assignMatch = pathname.match(/^\/api\/clients\/(\d+)\/assign$/);
    if (assignMatch && method === 'POST') {
      const clientId = Number(assignMatch[1]);
      const body = await readBody(req);
      const client = await queryOne('SELECT * FROM clients WHERE id = $1', [clientId]);
      if (!client) return sendJson(res, 404, { error: 'Client not found' });

      const sets = [];
      const vals = [];
      const push = (col, val) => { vals.push(val); sets.push(`${col} = $${vals.length}`); };

      if (body.assigned_workout_schedule_id !== undefined) push('assigned_workout_schedule_id', body.assigned_workout_schedule_id || null);
      if (body.assigned_meal_schedule_id !== undefined) push('assigned_meal_schedule_id', body.assigned_meal_schedule_id || null);
      if (body.assigned_meal_plan_id !== undefined) push('assigned_meal_plan_id', body.assigned_meal_plan_id || null);
      if (body.assigned_supplement_plan_id !== undefined) push('assigned_supplement_plan_id', body.assigned_supplement_plan_id || null);

      if (body.assigned_payment_plan_id !== undefined) {
        push('assigned_payment_plan_id', body.assigned_payment_plan_id || null);
        if (body.assigned_payment_plan_id) {
          const pp = await queryOne('SELECT * FROM payment_plans WHERE id = $1', [body.assigned_payment_plan_id]);
          if (pp) {
            push('plan_type', pp.billing_type === 'subscription' ? 'subscription' : 'one_time');
            push('program_label', pp.title);
            push('status', 'active');
            push('flag_payment_pending', 0);
            await query('UPDATE payment_plans SET subscriber_count = subscriber_count + 1 WHERE id = $1', [pp.id]);
            await query(
              `INSERT INTO sales (client_id, client_name, payment_plan_id, plan_title, amount, currency, billing_type, status, payment_method, created_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,'paid','Coach Assigned',$8)`,
              [client.id, client.name, pp.id, pp.title, pp.price, pp.currency || 'USD', pp.billing_type, todayIso()]
            );
          }
        }
      }
      if (body.promote_active) {
        sets.push("status = 'active'", 'flag_plans_to_update = 0');
      }
      if (sets.length) {
        vals.push(clientId);
        await query(`UPDATE clients SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
      }
      const updated = await queryOne('SELECT * FROM clients WHERE id = $1', [clientId]);
      emitEvent('clients', { id: clientId });
      emitEvent('dashboard', {});
      return sendJson(res, 200, updated);
    }

    // Messages
    if (pathname === '/api/messages' && method === 'GET') {
      const clientId = url.searchParams.get('client_id');
      if (clientId) {
        const rows = await queryAll('SELECT * FROM messages WHERE client_id = $1 ORDER BY id ASC', [Number(clientId)]);
        return sendJson(res, 200, rows);
      }
      const clients = await queryAll(
        "SELECT id, name, email, avatar_initials, avatar_color, online, status, program_label FROM clients ORDER BY (status = 'active') DESC, id ASC"
      );
      const threads = await Promise.all(
        clients.map(async (c) => {
          const last = await queryOne('SELECT * FROM messages WHERE client_id = $1 ORDER BY id DESC LIMIT 1', [c.id]);
          const unread = await queryOne("SELECT COUNT(*)::int AS cnt FROM messages WHERE client_id = $1 AND sender_role = 'client' AND read_by_coach = 0", [c.id]);
          return { ...c, last_message: last || null, unread_count: unread?.cnt || 0 };
        })
      );
      return sendJson(res, 200, threads);
    }
    if (pathname === '/api/messages' && method === 'POST') {
      const body = await readBody(req);
      const clientId = Number(body.client_id);
      const senderRole = body.sender_role === 'client' ? 'client' : 'coach';
      const senderName = body.sender_name || (senderRole === 'coach' ? 'Teja Sai' : 'Client');
      const created = await queryOne(
        `INSERT INTO messages (client_id, sender_role, sender_name, body, attachment_type, attachment_label, read_by_coach, read_by_client)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [clientId, senderRole, senderName, body.body || '', body.attachment_type || 'none', body.attachment_label || '', senderRole === 'coach' ? 1 : 0, senderRole === 'client' ? 1 : 0]
      );
      emitEvent('messages', { client_id: clientId, message: created });
      return sendJson(res, 201, created);
    }
    const markReadMatch = pathname.match(/^\/api\/messages\/(\d+)\/read$/);
    if (markReadMatch && method === 'POST') {
      const clientId = Number(markReadMatch[1]);
      await query('UPDATE messages SET read_by_coach = 1 WHERE client_id = $1', [clientId]);
      emitEvent('messages', { client_id: clientId });
      return sendJson(res, 200, { ok: true });
    }

    // Broadcasts
    if (pathname === '/api/broadcasts' && method === 'GET') {
      return sendJson(res, 200, await queryAll('SELECT * FROM broadcasts ORDER BY id DESC'));
    }
    if (pathname === '/api/broadcasts' && method === 'POST') {
      const body = await readBody(req);
      let countSql = "SELECT COUNT(*)::int AS c FROM clients WHERE status = 'active'";
      if (body.segment === 'leads') countSql = "SELECT COUNT(*)::int AS c FROM clients WHERE status = 'lead'";
      if (body.segment === 'in_trial') countSql = 'SELECT COUNT(*)::int AS c FROM clients WHERE flag_in_trial = 1';
      if (body.segment === 'plans_to_update') countSql = 'SELECT COUNT(*)::int AS c FROM clients WHERE flag_plans_to_update = 1';
      if (body.segment === 'completing_soon') countSql = 'SELECT COUNT(*)::int AS c FROM clients WHERE flag_completing_soon = 1';
      if (body.segment === 'payment_pending') countSql = 'SELECT COUNT(*)::int AS c FROM clients WHERE flag_payment_pending = 1';
      const cnt = (await queryOne(countSql))?.c || 0;
      const status = body.scheduled_for ? 'scheduled' : 'sent';
      const created = await queryOne(
        `INSERT INTO broadcasts (title, segment, channel, body, recipient_count, open_rate, status, scheduled_for, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [body.title || 'Announcement', body.segment || 'all_active', body.channel || 'in_app', body.body || '', Math.max(cnt, 1), status === 'sent' ? 100 : 0, status, body.scheduled_for || '', todayIso()]
      );
      if (status === 'sent') {
        const recipients = await queryAll('SELECT id FROM clients WHERE status = $1', [body.segment === 'leads' ? 'lead' : 'active']);
        for (const r of recipients) {
          await query(
            `INSERT INTO messages (client_id, sender_role, sender_name, body, attachment_type, attachment_label, read_by_coach, read_by_client)
             VALUES ($1,'coach','Teja Sai (Broadcast)',$2,'none','',1,0)`,
            [r.id, `📢 ${body.title}\n${body.body}`]
          );
        }
      }
      emitEvent('broadcasts', {});
      emitEvent('messages', {});
      return sendJson(res, 201, created);
    }

    // Check-ins
    if (pathname === '/api/check-ins' && method === 'GET') {
      const status = url.searchParams.get('status');
      const clientId = url.searchParams.get('client_id');
      const conds = [];
      const args = [];
      if (status && status !== 'all') { args.push(status); conds.push(`status = $${args.length}`); }
      if (clientId) { args.push(Number(clientId)); conds.push(`client_id = $${args.length}`); }
      const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
      const rows = await queryAll(`SELECT * FROM check_ins ${where} ORDER BY (status = 'pending') DESC, submitted_at DESC`, args);
      return sendJson(res, 200, rows.map(hydrateRow));
    }
    if (pathname === '/api/check-ins' && method === 'POST') {
      const body = await readBody(req);
      const clientId = Number(body.client_id || 1);
      const client = await queryOne('SELECT name FROM clients WHERE id = $1', [clientId]);
      const created = await queryOne(
        `INSERT INTO check_ins (client_id, client_name, submitted_at, status, weight_kg, body_fat_pct, waist_cm, sleep_hrs, energy_score, soreness_score, adherence_pct, client_note, photo_labels_json)
         VALUES ($1,$2,TO_CHAR(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS'),'pending',$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [
          clientId, body.client_name || client?.name || 'Client',
          Number(body.weight_kg || 0), Number(body.body_fat_pct || 0), Number(body.waist_cm || 0),
          Number(body.sleep_hrs || 7.5), Number(body.energy_score || 8), Number(body.soreness_score || 4),
          Number(body.adherence_pct || 85), body.client_note || '',
          toJson(body.photo_labels || ['Front · New', 'Side · New'], '[]'),
        ]
      );
      if (body.weight_kg) {
        await query('UPDATE clients SET weight_kg = $1, body_fat_pct = COALESCE(NULLIF($2, 0), body_fat_pct) WHERE id = $3',
          [Number(body.weight_kg), Number(body.body_fat_pct || 0), clientId]);
        await query(
          "INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json) VALUES ($1,$2,'measurement',$3,'kg','Weight',$4)",
          [clientId, todayIso(), Number(body.weight_kg), JSON.stringify({ body_fat_pct: Number(body.body_fat_pct || 0) })]
        );
      }
      emitEvent('check_ins', { client_id: clientId });
      emitEvent('dashboard', {});
      return sendJson(res, 201, hydrateRow(created));
    }
    const reviewMatch = pathname.match(/^\/api\/check-ins\/(\d+)\/review$/);
    if (reviewMatch && method === 'POST') {
      const id = Number(reviewMatch[1]);
      const body = await readBody(req);
      const row = await queryOne(
        `UPDATE check_ins SET status = 'reviewed', coach_feedback = $1, reviewed_at = TO_CHAR(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS')
         WHERE id = $2 RETURNING *`,
        [body.coach_feedback || '', id]
      );
      if (row && body.send_message && body.coach_feedback) {
        await query(
          "INSERT INTO messages (client_id, sender_role, sender_name, body, read_by_coach, read_by_client) VALUES ($1,'coach','Teja Sai',$2,1,0)",
          [row.client_id, `Check-in Feedback: ${body.coach_feedback}`]
        );
      }
      emitEvent('check_ins', { id });
      emitEvent('dashboard', {});
      return sendJson(res, 200, hydrateRow(row));
    }

    // Config endpoints
    const cfgMatch = pathname.match(/^\/api\/config\/([a-z0-9_-]+)$/);
    if (cfgMatch) {
      const key = cfgMatch[1].replace(/-/g, '_');
      if (method === 'GET') return sendJson(res, 200, await getConfig(key, {}));
      if (method === 'PUT' || method === 'POST') {
        const body = await readBody(req);
        const existing = await getConfig(key, {});
        const merged = { ...existing, ...body };
        await setConfig(key, merged);
        emitEvent('config', { key });
        return sendJson(res, 200, merged);
      }
    }

    // Generic CRUD routes
    const apiMatch = pathname.match(/^\/api\/([a-z-]+)(?:\/(\d+))?$/);
    if (apiMatch && RESOURCE_ALIAS[apiMatch[1]]) {
      const alias = apiMatch[1];
      const table = RESOURCE_ALIAS[alias];
      const id = apiMatch[2] ? Number(apiMatch[2]) : null;
      const cfg = SIMPLE_TABLES[table];

      if (method === 'GET' && !id) {
        let rows = (await queryAll(`SELECT * FROM ${table} ${cfg.order}`)).map(hydrateRow);
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const status = url.searchParams.get('status');
        if (status && table === 'clients') rows = rows.filter((r) => r.status === status);
        if (q) rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
        return sendJson(res, 200, rows);
      }
      if (method === 'GET' && id) {
        const row = await queryOne(`SELECT * FROM ${table} WHERE id = $1`, [id]);
        if (!row) return sendJson(res, 404, { error: 'Not found' });
        return sendJson(res, 200, hydrateRow(row));
      }
      if (method === 'POST' && !id) {
        const rawBody = await readBody(req);
        const data = normalizeBodyForTable(rawBody, cfg);
        if (table === 'clients') {
          if (!data.avatar_initials && data.name) {
            data.avatar_initials = data.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
          }
          if (!data.joined_at) data.joined_at = todayIso();
        }
        if (table === 'sales' && !data.created_at) data.created_at = todayIso();
        const cols = Object.keys(data);
        if (!cols.length) return sendJson(res, 400, { error: 'No valid fields supplied' });
        const placeholders = cols.map((_, i) => `$${i + 1}`).join(',');
        const created = await queryOne(
          `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders}) RETURNING *`,
          cols.map((c) => data[c])
        );
        emitEvent(alias, { action: 'created', id: created.id });
        emitEvent('dashboard', {});
        return sendJson(res, 201, hydrateRow(created));
      }
      if ((method === 'PUT' || method === 'PATCH') && id) {
        const rawBody = await readBody(req);
        const data = normalizeBodyForTable(rawBody, cfg);
        const cols = Object.keys(data);
        if (!cols.length) return sendJson(res, 400, { error: 'No valid fields supplied' });
        const setClause = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
        const updated = await queryOne(
          `UPDATE ${table} SET ${setClause} WHERE id = $${cols.length + 1} RETURNING *`,
          [...cols.map((c) => data[c]), id]
        );
        if (!updated) return sendJson(res, 404, { error: 'Not found' });
        emitEvent(alias, { action: 'updated', id });
        emitEvent('dashboard', {});
        return sendJson(res, 200, hydrateRow(updated));
      }
      if (method === 'DELETE' && id) {
        await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
        emitEvent(alias, { action: 'deleted', id });
        emitEvent('dashboard', {});
        return sendJson(res, 200, { ok: true, id });
      }
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: `Unknown endpoint: ${method} ${pathname}` });
    }

    serveStatic(pathname, res);
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

async function start() {
  try {
    await queryOne('SELECT 1 FROM exercises LIMIT 1');
  } catch {
    await initSchema();
    await seedDatabase({ force: false });
  }
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`MyFit API Server (PostgreSQL) running at http://127.0.0.1:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start MyFit server:', err);
  process.exit(1);
});
