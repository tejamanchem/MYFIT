import crypto from 'node:crypto';
import { queryOne } from '../db/pool.js';
import { env } from '../config/env.js';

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
  const nonce = crypto.randomBytes(18).toString('hex');
  const sig = crypto.createHmac('sha256', env.authSecret).update(nonce).digest('hex').slice(0, 16);
  return `${nonce}.${sig}`;
}

export async function getSessionUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const row = await queryOne(
    `SELECT u.id, u.name, u.email, u.role, u.avatar_initials, u.avatar_color
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1`,
    [token]
  );
  return row || null;
}
