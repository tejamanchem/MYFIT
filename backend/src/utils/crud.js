import { query, queryAll, queryOne } from '../db/pool.js';
import { emitEvent } from '../realtime/eventBus.js';
import { hydrateRow, toJson, todayIso } from './format.js';
import { sendJson, readBody } from '../middleware/http.js';

function normalizeBody(body, cfg) {
  const out = {};
  for (const [k, v] of Object.entries(body || {})) {
    if (cfg.jsonMap?.[k]) {
      out[cfg.jsonMap[k]] = toJson(v, Array.isArray(v) ? '[]' : '{}');
    } else if (cfg.fields.includes(k)) {
      out[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
    }
  }
  return out;
}

export async function handleCrud({ req, res, url, method, alias, table, id, cfg }) {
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
    const data = normalizeBody(await readBody(req), cfg);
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
    const data = normalizeBody(await readBody(req), cfg);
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

  return sendJson(res, 405, { error: 'Method not allowed' });
}
