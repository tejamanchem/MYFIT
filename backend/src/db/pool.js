import pg from 'pg';
import { env } from '../config/env.js';

const { Pool, Client } = pg;

function sslConfig(url) {
  if (!url) return false;
  if (url.includes('localhost') || url.includes('127.0.0.1')) return false;
  return { rejectUnauthorized: true };
}

let pool = null;

export function getPool() {
  if (pool) return pool;
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not configured. Copy backend/.env.example to backend/.env.');
  }
  pool = new Pool({
    connectionString: env.databaseUrl,
    ssl: sslConfig(env.databaseUrl),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });
  pool.on('error', (err) => console.error('[DB Pool Error]', err.message));
  return pool;
}

export async function createDirectClient() {
  if (!env.databaseUrlUnpooled) {
    throw new Error('DATABASE_URL_UNPOOLED (or DATABASE_URL) is not configured.');
  }
  const client = new Client({
    connectionString: env.databaseUrlUnpooled,
    ssl: sslConfig(env.databaseUrlUnpooled),
  });
  await client.connect();
  return client;
}

export async function query(sql, params = []) {
  return getPool().query(sql, params);
}

export async function queryAll(sql, params = []) {
  const res = await query(sql, params);
  return res.rows;
}

export async function queryOne(sql, params = []) {
  const res = await query(sql, params);
  return res.rows[0] || null;
}

export async function getConfig(key, fallback = {}) {
  const row = await queryOne('SELECT value_json FROM kv_config WHERE key = $1', [key]);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return fallback;
  }
}

export async function setConfig(key, value) {
  await query(
    `INSERT INTO kv_config (key, value_json, updated_at)
     VALUES ($1, $2, TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
     ON CONFLICT(key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = EXCLUDED.updated_at`,
    [key, JSON.stringify(value)]
  );
  return value;
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
