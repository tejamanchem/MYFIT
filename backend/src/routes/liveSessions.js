import { query, queryAll, queryOne } from '../db/pool.js';
import { sendJson, readBody } from '../middleware/http.js';
import { emitEvent } from '../realtime/eventBus.js';
import { nowUtcStamp } from '../utils/format.js';

export async function handleLiveSessionRoutes(req, res, pathname, method) {
  if (pathname === '/api/live-sessions' && method === 'GET') {
    const sessions = await queryAll("SELECT * FROM live_sessions ORDER BY (status = 'live') DESC, (status = 'scheduled') DESC, id DESC");
    const enriched = await Promise.all(
      sessions.map(async (s) => {
        const [participants, messages] = await Promise.all([
          queryAll('SELECT * FROM session_participants WHERE live_session_id = $1 ORDER BY id DESC', [s.id]),
          queryAll('SELECT * FROM session_messages WHERE live_session_id = $1 ORDER BY id ASC LIMIT 50', [s.id]),
        ]);
        return { ...s, participants, messages };
      })
    );
    return sendJson(res, 200, enriched);
  }

  if (pathname === '/api/live-sessions' && method === 'POST') {
    const b = await readBody(req);
    const created = await queryOne(
      `INSERT INTO live_sessions (title, session_type, host_name, workout_id, stream_room_url, status, scheduled_start, max_participants, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        b.title || 'Live Coaching Session',
        b.session_type || 'group_class',
        b.host_name || 'Teja Sai',
        b.workout_id || null,
        b.stream_room_url || `https://meet.jit.si/myfit-${Date.now().toString(36)}`,
        b.status === 'live' ? 'live' : 'scheduled',
        b.scheduled_start || nowUtcStamp(),
        Number(b.max_participants || 25),
        b.notes || '',
      ]
    );
    if (created.status === 'live') {
      await query('UPDATE live_sessions SET started_at = $1 WHERE id = $2', [nowUtcStamp(), created.id]);
    }
    emitEvent('live_sessions', { action: 'created', id: created.id });
    emitEvent('dashboard', {});
    return sendJson(res, 201, { ...created, participants: [], messages: [] });
  }

  const actionMatch = pathname.match(/^\/api\/live-sessions\/(\d+)\/(start|end|join|leave|chat)$/);
  if (actionMatch && method === 'POST') {
    const id = Number(actionMatch[1]);
    const action = actionMatch[2];
    const session = await queryOne('SELECT * FROM live_sessions WHERE id = $1', [id]);
    if (!session) return sendJson(res, 404, { error: 'Live session not found' });

    if (action === 'start') {
      const updated = await queryOne(
        "UPDATE live_sessions SET status = 'live', started_at = $1 WHERE id = $2 RETURNING *",
        [nowUtcStamp(), id]
      );
      emitEvent('live_sessions', { action: 'started', id });
      emitEvent('dashboard', {});
      return sendJson(res, 200, updated);
    }

    if (action === 'end') {
      await query("UPDATE session_participants SET status = 'left', left_at = $1 WHERE live_session_id = $2 AND status = 'joined'", [nowUtcStamp(), id]);
      const updated = await queryOne(
        "UPDATE live_sessions SET status = 'ended', ended_at = $1, active_count = 0 WHERE id = $2 RETURNING *",
        [nowUtcStamp(), id]
      );
      emitEvent('live_sessions', { action: 'ended', id });
      emitEvent('dashboard', {});
      return sendJson(res, 200, updated);
    }

    if (action === 'join') {
      const b = await readBody(req);
      const name = b.participant_name || 'Client';
      const existing = await queryOne(
        "SELECT * FROM session_participants WHERE live_session_id = $1 AND participant_name = $2 AND status = 'joined'",
        [id, name]
      );
      if (!existing) {
        await query(
          "INSERT INTO session_participants (live_session_id, client_id, participant_name, role, status) VALUES ($1,$2,$3,$4,'joined')",
          [id, b.client_id || null, name, b.role || 'client']
        );
      }
      const countRow = await queryOne("SELECT COUNT(*)::int AS c FROM session_participants WHERE live_session_id = $1 AND status = 'joined'", [id]);
      const updated = await queryOne('UPDATE live_sessions SET active_count = $1 WHERE id = $2 RETURNING *', [countRow.c, id]);
      emitEvent('live_sessions', { action: 'join', id, active_count: countRow.c });
      return sendJson(res, 200, updated);
    }

    if (action === 'leave') {
      const b = await readBody(req);
      await query(
        "UPDATE session_participants SET status = 'left', left_at = $1 WHERE live_session_id = $2 AND participant_name = $3 AND status = 'joined'",
        [nowUtcStamp(), id, b.participant_name || 'Client']
      );
      const countRow = await queryOne("SELECT COUNT(*)::int AS c FROM session_participants WHERE live_session_id = $1 AND status = 'joined'", [id]);
      const updated = await queryOne('UPDATE live_sessions SET active_count = $1 WHERE id = $2 RETURNING *', [countRow.c, id]);
      emitEvent('live_sessions', { action: 'leave', id, active_count: countRow.c });
      return sendJson(res, 200, updated);
    }

    if (action === 'chat') {
      const b = await readBody(req);
      if (!b.body?.trim()) return sendJson(res, 400, { error: 'Message body required' });
      const msg = await queryOne(
        'INSERT INTO session_messages (live_session_id, sender_name, sender_role, body) VALUES ($1,$2,$3,$4) RETURNING *',
        [id, b.sender_name || 'Client', b.sender_role === 'coach' ? 'coach' : 'client', b.body.trim()]
      );
      emitEvent('live_sessions', { action: 'chat', id, message: msg });
      return sendJson(res, 201, msg);
    }
  }

  const delMatch = pathname.match(/^\/api\/live-sessions\/(\d+)$/);
  if (delMatch && method === 'DELETE') {
    const id = Number(delMatch[1]);
    await query('DELETE FROM live_sessions WHERE id = $1', [id]);
    emitEvent('live_sessions', { action: 'deleted', id });
    emitEvent('dashboard', {});
    return sendJson(res, 200, { ok: true, id });
  }

  return false;
}
