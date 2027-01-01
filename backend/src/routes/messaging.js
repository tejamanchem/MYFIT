import { query, queryAll, queryOne } from '../db/pool.js';
import { sendJson, readBody } from '../middleware/http.js';
import { emitEvent } from '../realtime/eventBus.js';
import { hydrateRow, toJson, todayIso, nowUtcStamp } from '../utils/format.js';

export async function handleMessagingRoutes(req, res, url, pathname, method) {
  if (pathname === '/api/messages' && method === 'GET') {
    const clientId = url.searchParams.get('client_id');
    if (clientId) {
      return sendJson(res, 200, await queryAll('SELECT * FROM messages WHERE client_id = $1 ORDER BY id ASC', [Number(clientId)]));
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
       VALUES ($1,$2,$3,'pending',$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        clientId, body.client_name || client?.name || 'Client', nowUtcStamp(),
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
      'UPDATE check_ins SET status = \'reviewed\', coach_feedback = $1, reviewed_at = $2 WHERE id = $3 RETURNING *',
      [body.coach_feedback || '', nowUtcStamp(), id]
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

  return false;
}
