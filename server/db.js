import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(__dirname, '..', '.env');

// Lightweight .env loader (does not overwrite existing env vars)
export function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const { Pool } = pg;

function sslConfig(url) {
  if (!url) return false;
  if (url.includes('localhost') || url.includes('127.0.0.1')) return false;
  return { rejectUnauthorized: true };
}

let pool = null;

export function getPool() {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Add your PostgreSQL connection string to .env');
  }
  pool = new Pool({
    connectionString,
    ssl: sslConfig(connectionString),
    max: 10,
    idleTimeoutMillis: 30000,
  });
  pool.on('error', (err) => console.error('Postgres pool error:', err.message));
  return pool;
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

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'client',
    avatar_initials TEXT,
    avatar_color TEXT DEFAULT '#F25C43',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS clients (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    avatar_initials TEXT,
    avatar_color TEXT DEFAULT '#4F46E5',
    online INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    plan_type TEXT NOT NULL DEFAULT 'manual',
    flag_plans_to_update INTEGER DEFAULT 0,
    flag_completing_soon INTEGER DEFAULT 0,
    flag_payment_pending INTEGER DEFAULT 0,
    flag_in_trial INTEGER DEFAULT 0,
    current_week INTEGER DEFAULT 1,
    current_day INTEGER DEFAULT 1,
    total_weeks INTEGER DEFAULT 8,
    program_label TEXT DEFAULT 'Custom',
    goal TEXT DEFAULT 'Fat Loss & Lean Muscle',
    gender TEXT DEFAULT 'Prefer not to say',
    age INTEGER DEFAULT 28,
    height_cm DOUBLE PRECISION DEFAULT 172,
    weight_kg DOUBLE PRECISION DEFAULT 76,
    target_weight_kg DOUBLE PRECISION DEFAULT 70,
    body_fat_pct DOUBLE PRECISION DEFAULT 21,
    daily_calorie_target INTEGER DEFAULT 1570,
    daily_protein_target INTEGER DEFAULT 173,
    daily_fat_target INTEGER DEFAULT 58,
    daily_carb_target INTEGER DEFAULT 91,
    daily_water_target_ml INTEGER DEFAULT 4000,
    assigned_workout_schedule_id INTEGER,
    assigned_meal_schedule_id INTEGER,
    assigned_meal_plan_id INTEGER,
    assigned_supplement_plan_id INTEGER,
    assigned_payment_plan_id INTEGER,
    lead_source TEXT DEFAULT 'Website',
    notes TEXT DEFAULT '',
    joined_at TEXT,
    renewal_date TEXT,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'Library',
    exercise_type TEXT DEFAULT 'Strength',
    tracking_fields TEXT DEFAULT 'Repetitions, Weight',
    equipment TEXT DEFAULT 'Bodyweight',
    muscle_groups_json TEXT DEFAULT '[]',
    target_area_json TEXT DEFAULT '[]',
    difficulty TEXT DEFAULT 'Intermediate',
    icon_key TEXT DEFAULT 'strength',
    calories_per_min DOUBLE PRECISION DEFAULT 7.5,
    instructions_json TEXT DEFAULT '[]',
    video_url TEXT DEFAULT '',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'Strength',
    duration_mins INTEGER DEFAULT 45,
    intensity TEXT DEFAULT 'High',
    calories_est INTEGER DEFAULT 320,
    heart_rate_range TEXT DEFAULT '120 - 150 bpm',
    target_muscles TEXT DEFAULT 'Full Body',
    description TEXT DEFAULT '',
    items_json TEXT DEFAULT '[]',
    home_items_json TEXT DEFAULT '[]',
    cover_theme TEXT DEFAULT 'coral',
    in_explore INTEGER DEFAULT 1,
    downloads_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS cardio_activities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    cardio_type TEXT DEFAULT 'HIIT',
    duration_mins INTEGER DEFAULT 30,
    distance_km DOUBLE PRECISION DEFAULT 0,
    calories_est INTEGER DEFAULT 280,
    intensity TEXT DEFAULT 'Moderate',
    heart_rate_zone TEXT DEFAULT 'Zone 3 (135-150 bpm)',
    description TEXT DEFAULT '',
    intervals_json TEXT DEFAULT '[]',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS workout_schedules (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    total_weeks INTEGER DEFAULT 8,
    days_per_week INTEGER DEFAULT 5,
    level TEXT DEFAULT 'Intermediate',
    goal TEXT DEFAULT 'Muscle Building',
    description TEXT DEFAULT '',
    schedule_json TEXT DEFAULT '{}',
    assigned_count INTEGER DEFAULT 0,
    in_explore INTEGER DEFAULT 1,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS food_items (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'Whole Food',
    serving_label TEXT DEFAULT '1 serving',
    serving_unit TEXT DEFAULT 'serving',
    grams_per_serving DOUBLE PRECISION DEFAULT 100,
    base_unit TEXT DEFAULT 'gm',
    calories DOUBLE PRECISION DEFAULT 100,
    protein_g DOUBLE PRECISION DEFAULT 0,
    fat_g DOUBLE PRECISION DEFAULT 0,
    carbs_g DOUBLE PRECISION DEFAULT 0,
    fiber_g DOUBLE PRECISION DEFAULT 0,
    sugar_g DOUBLE PRECISION DEFAULT 0,
    sodium_mg DOUBLE PRECISION DEFAULT 0,
    icon_key TEXT DEFAULT 'food',
    brand TEXT DEFAULT 'MyFit Library',
    is_verified INTEGER DEFAULT 1,
    is_favorite INTEGER DEFAULT 0,
    conversion_notes TEXT DEFAULT '',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS unit_conversions (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    from_unit TEXT NOT NULL,
    to_unit TEXT NOT NULL,
    multiplier DOUBLE PRECISION NOT NULL,
    category TEXT DEFAULT 'Weight',
    notes TEXT DEFAULT '',
    is_default INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS recipes (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'Breakfast',
    prep_mins INTEGER DEFAULT 15,
    servings INTEGER DEFAULT 1,
    calories DOUBLE PRECISION DEFAULT 0,
    protein_g DOUBLE PRECISION DEFAULT 0,
    fat_g DOUBLE PRECISION DEFAULT 0,
    carbs_g DOUBLE PRECISION DEFAULT 0,
    ingredients_json TEXT DEFAULT '[]',
    instructions_json TEXT DEFAULT '[]',
    cover_theme TEXT DEFAULT 'green',
    in_explore INTEGER DEFAULT 1,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS meal_plans (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    tags_json TEXT DEFAULT '[]',
    description TEXT DEFAULT '',
    total_calories DOUBLE PRECISION DEFAULT 0,
    protein_g DOUBLE PRECISION DEFAULT 0,
    fat_g DOUBLE PRECISION DEFAULT 0,
    carbs_g DOUBLE PRECISION DEFAULT 0,
    meals_json TEXT DEFAULT '[]',
    cover_theme TEXT DEFAULT 'emerald',
    in_explore INTEGER DEFAULT 1,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS supplements (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'Performance',
    dosage_label TEXT DEFAULT '1 scoop (30g)',
    timing TEXT DEFAULT 'Post-Workout',
    frequency TEXT DEFAULT 'Daily',
    benefits TEXT DEFAULT '',
    warnings TEXT DEFAULT '',
    brand TEXT DEFAULT 'Generic',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS supplement_plans (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    goal TEXT DEFAULT 'Lean Muscle',
    duration_weeks INTEGER DEFAULT 8,
    description TEXT DEFAULT '',
    items_json TEXT DEFAULT '[]',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS meal_schedules (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    total_weeks INTEGER DEFAULT 4,
    description TEXT DEFAULT '',
    days_json TEXT DEFAULT '{}',
    assigned_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS resources (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    type TEXT DEFAULT 'PDF',
    category TEXT DEFAULT 'Nutrition',
    description TEXT DEFAULT '',
    url_or_meta TEXT DEFAULT '',
    size_label TEXT DEFAULT '2.4 MB',
    duration_label TEXT DEFAULT '',
    tags_json TEXT DEFAULT '[]',
    assigned_client_ids_json TEXT DEFAULT '[]',
    in_explore INTEGER DEFAULT 1,
    views_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS locations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT DEFAULT 'In-Person Studio',
    address_or_link TEXT DEFAULT '',
    capacity INTEGER DEFAULT 20,
    rooms_json TEXT DEFAULT '[]',
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    kind TEXT DEFAULT 'one_on_one',
    client_id INTEGER,
    client_name TEXT DEFAULT '',
    coach_name TEXT DEFAULT 'Teja Sai',
    location_id INTEGER,
    location_name TEXT DEFAULT 'Online Video',
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    duration_mins INTEGER DEFAULT 45,
    capacity INTEGER DEFAULT 1,
    booked_count INTEGER DEFAULT 1,
    attendees_json TEXT DEFAULT '[]',
    status TEXT DEFAULT 'scheduled',
    color TEXT DEFAULT '#F25C43',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS smart_flows (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    trigger_event TEXT DEFAULT 'New Client Onboarded',
    active INTEGER DEFAULT 1,
    enrolled_count INTEGER DEFAULT 0,
    steps_json TEXT DEFAULT '[]',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS payment_plans (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    billing_type TEXT DEFAULT 'subscription',
    price DOUBLE PRECISION NOT NULL,
    currency TEXT DEFAULT 'USD',
    billing_cycle TEXT DEFAULT 'month',
    duration_weeks INTEGER DEFAULT 12,
    description TEXT DEFAULT '',
    includes_json TEXT DEFAULT '[]',
    how_it_works_json TEXT DEFAULT '[]',
    active INTEGER DEFAULT 1,
    subscriber_count INTEGER DEFAULT 0,
    cover_theme TEXT DEFAULT 'slate',
    featured INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS sales (
    id SERIAL PRIMARY KEY,
    client_id INTEGER,
    client_name TEXT NOT NULL,
    payment_plan_id INTEGER,
    plan_title TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    currency TEXT DEFAULT 'USD',
    billing_type TEXT DEFAULT 'subscription',
    status TEXT DEFAULT 'paid',
    payment_method TEXT DEFAULT 'Stripe Card',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD')
  );

  CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    sender_role TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    body TEXT NOT NULL,
    attachment_type TEXT DEFAULT 'none',
    attachment_label TEXT DEFAULT '',
    read_by_coach INTEGER DEFAULT 0,
    read_by_client INTEGER DEFAULT 0,
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS broadcasts (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    segment TEXT DEFAULT 'all_active',
    channel TEXT DEFAULT 'in_app',
    body TEXT NOT NULL,
    recipient_count INTEGER DEFAULT 0,
    open_rate INTEGER DEFAULT 0,
    status TEXT DEFAULT 'sent',
    scheduled_for TEXT DEFAULT '',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD')
  );

  CREATE TABLE IF NOT EXISTS check_ins (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    client_name TEXT NOT NULL,
    submitted_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
    status TEXT DEFAULT 'pending',
    weight_kg DOUBLE PRECISION DEFAULT 0,
    body_fat_pct DOUBLE PRECISION DEFAULT 0,
    waist_cm DOUBLE PRECISION DEFAULT 0,
    sleep_hrs DOUBLE PRECISION DEFAULT 7.5,
    energy_score INTEGER DEFAULT 8,
    soreness_score INTEGER DEFAULT 4,
    adherence_pct INTEGER DEFAULT 85,
    client_note TEXT DEFAULT '',
    coach_feedback TEXT DEFAULT '',
    photo_labels_json TEXT DEFAULT '[]',
    reviewed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS client_logs (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    log_date TEXT NOT NULL,
    log_type TEXT NOT NULL,
    value_num DOUBLE PRECISION DEFAULT 0,
    value_unit TEXT DEFAULT '',
    label TEXT DEFAULT '',
    payload_json TEXT DEFAULT '{}',
    created_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE TABLE IF NOT EXISTS kv_config (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  );

  CREATE INDEX IF NOT EXISTS idx_messages_client_id ON messages(client_id);
  CREATE INDEX IF NOT EXISTS idx_check_ins_client_id ON check_ins(client_id);
  CREATE INDEX IF NOT EXISTS idx_check_ins_status ON check_ins(status);
  CREATE INDEX IF NOT EXISTS idx_client_logs_client_type_date ON client_logs(client_id, log_type, log_date);
  CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);
`;

export async function initSchema() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const client = new pg.Client({ connectionString: url, ssl: sslConfig(url) });
  await client.connect();
  try {
    await client.query(SCHEMA_SQL);
  } finally {
    await client.end();
  }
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
