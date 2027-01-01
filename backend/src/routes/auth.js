import { query, queryOne } from '../db/pool.js';
import { hashPassword, verifyPassword, makeToken, getSessionUser } from '../middleware/auth.js';
import { sendJson, readBody } from '../middleware/http.js';
import { todayIso } from '../utils/format.js';

export async function handleAuthRoutes(req, res, pathname, method) {
  if (pathname === '/api/auth/login' && method === 'POST') {
    const { email, password } = await readBody(req);
    const user = await queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email || '']);
    if (!user || !verifyPassword(password || '', user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid email or password' });
    }
    const token = makeToken();
    await query('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, user.id]);
    const client = user.role === 'client' ? await queryOne('SELECT id FROM clients WHERE user_id = $1', [user.id]) : null;
    return sendJson(res, 200, {
      token,
      user: {
        id: user.id, name: user.name, email: user.email, role: user.role,
        avatar_initials: user.avatar_initials, avatar_color: user.avatar_color,
        client_id: client?.id || null,
      },
    });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const { name, email, password, role } = await readBody(req);
    if (!name || !email || !password) {
      return sendJson(res, 400, { error: 'Name, email, and password are required' });
    }
    const exists = await queryOne('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (exists) return sendJson(res, 409, { error: 'Account already exists with this email' });

    const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const userRole = role === 'admin' ? 'admin' : 'client';
    const user = await queryOne(
      `INSERT INTO users (name, email, password_hash, role, avatar_initials, avatar_color)
       VALUES ($1,$2,$3,$4,$5,'#3B82F6') RETURNING id, name, email, role, avatar_initials, avatar_color`,
      [name.trim(), email.trim().toLowerCase(), hashPassword(password), userRole, initials]
    );
    let clientId = null;
    if (userRole === 'client') {
      const c = await queryOne(
        `INSERT INTO clients (user_id, name, email, avatar_initials, avatar_color, status, plan_type, joined_at)
         VALUES ($1,$2,$3,$4,'#3B82F6','lead','manual',$5) RETURNING id`,
        [user.id, user.name, user.email, initials, todayIso()]
      );
      clientId = c.id;
    }
    const token = makeToken();
    await query('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, user.id]);
    return sendJson(res, 201, { token, user: { ...user, client_id: clientId } });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await getSessionUser(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
    const client = user.role === 'client' ? await queryOne('SELECT id FROM clients WHERE user_id = $1', [user.id]) : null;
    return sendJson(res, 200, { user: { ...user, client_id: client?.id || null } });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (token) await query('DELETE FROM sessions WHERE token = $1', [token]);
    return sendJson(res, 200, { ok: true });
  }

  return false;
}
