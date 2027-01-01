import crypto from 'node:crypto';
import { query, queryAll, queryOne, getConfig } from '../db/pool.js';
import { sendJson, readBody } from '../middleware/http.js';
import { emitEvent } from '../realtime/eventBus.js';
import { hydrateRow, todayIso, computeScaledMacros } from '../utils/format.js';

export async function handleClientRoutes(req, res, url, pathname, method) {
  if (pathname === '/api/client-app/snapshot' && method === 'GET') {
    const clientId = Number(url.searchParams.get('client_id') || 1);
    let client = await queryOne('SELECT * FROM clients WHERE id = $1', [clientId]);
    if (!client) client = await queryOne("SELECT * FROM clients WHERE status = 'active' ORDER BY id ASC LIMIT 1");
    if (!client) return sendJson(res, 404, { error: 'No client found' });

    const cid = client.id;
    const today = todayIso();
    const [
      mealPlanRaw, workoutScheduleRaw, suppPlanRaw, workoutsRaw, exercisesRaw,
      waterLogsRaw, workoutLogsRaw, mealLogsRaw, measurementsRaw, checkInsRaw,
      messages, resourcesRaw, paymentPlansRaw, foodItems, unitConversions, liveSessions, exploreConfig, settings,
    ] = await Promise.all([
      client.assigned_meal_plan_id ? queryOne('SELECT * FROM meal_plans WHERE id = $1', [client.assigned_meal_plan_id]) : queryOne('SELECT * FROM meal_plans ORDER BY id ASC LIMIT 1'),
      client.assigned_workout_schedule_id ? queryOne('SELECT * FROM workout_schedules WHERE id = $1', [client.assigned_workout_schedule_id]) : queryOne('SELECT * FROM workout_schedules ORDER BY id ASC LIMIT 1'),
      client.assigned_supplement_plan_id ? queryOne('SELECT * FROM supplement_plans WHERE id = $1', [client.assigned_supplement_plan_id]) : Promise.resolve(null),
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
      queryAll("SELECT * FROM live_sessions WHERE status IN ('live','scheduled') ORDER BY (status = 'live') DESC, id DESC"),
      getConfig('explore_config', {}),
      getConfig('app_settings', {}),
    ]);

    const waterLogs = waterLogsRaw.map(hydrateRow);
    const mealLogs = mealLogsRaw.map(hydrateRow);
    return sendJson(res, 200, {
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
        today_ml: waterLogs.filter((l) => l.log_date === today).reduce((s, l) => s + Number(l.value_num || 0), 0),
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
      live_sessions: liveSessions,
      explore_config: exploreConfig,
      settings,
    });
  }

  if (pathname === '/api/client-logs' && method === 'POST') {
    const b = await readBody(req);
    const clientId = Number(b.client_id || 1);
    const row = await queryOne(
      `INSERT INTO client_logs (client_id, log_date, log_type, value_num, value_unit, label, payload_json)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [clientId, b.log_date || todayIso(), b.log_type, Number(b.value_num || 0), b.value_unit || '', b.label || '', JSON.stringify(b.payload || {})]
    );
    if (b.log_type === 'measurement' && b.label === 'Weight' && b.value_num) {
      await query('UPDATE clients SET weight_kg = $1 WHERE id = $2', [Number(b.value_num), clientId]);
    }
    emitEvent('client_log', { client_id: clientId, log_type: b.log_type });
    return sendJson(res, 201, { id: row.id, ok: true });
  }

  if (pathname.startsWith('/api/client-logs/') && method === 'DELETE') {
    const id = Number(pathname.split('/').pop());
    await query('DELETE FROM client_logs WHERE id = $1', [id]);
    emitEvent('client_log', { deleted: id });
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/nutrition/convert' && method === 'POST') {
    const { food_item_id, amount, unit_mode } = await readBody(req);
    const food = await queryOne('SELECT * FROM food_items WHERE id = $1', [Number(food_item_id)]);
    if (!food) return sendJson(res, 404, { error: 'Food item not found' });
    return sendJson(res, 200, { food_item: food, result: computeScaledMacros(food, Number(amount || 1), unit_mode || 'serving') });
  }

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
          const txRef = `MF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
          await query('UPDATE payment_plans SET subscriber_count = subscriber_count + 1 WHERE id = $1', [pp.id]);
          await query(
            `INSERT INTO sales (client_id, client_name, payment_plan_id, plan_title, amount, currency, billing_type, status, payment_method, transaction_ref, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,'paid','Coach Assigned',$8,$9)`,
            [client.id, client.name, pp.id, pp.title, pp.price, pp.currency || 'USD', pp.billing_type, txRef, todayIso()]
          );
        }
      }
    }
    if (body.promote_active) sets.push("status = 'active'", 'flag_plans_to_update = 0');
    if (sets.length) {
      vals.push(clientId);
      await query(`UPDATE clients SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
    }
    const updated = await queryOne('SELECT * FROM clients WHERE id = $1', [clientId]);
    emitEvent('clients', { id: clientId });
    emitEvent('dashboard', {});
    return sendJson(res, 200, updated);
  }

  return false;
}
