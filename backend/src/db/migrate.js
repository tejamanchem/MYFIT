import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDirectClient } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export async function runMigrations() {
  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const client = await createDirectClient();
  try {
    await client.query(sql);
    console.log('[Migrate] PostgreSQL schema applied cleanly.');
  } finally {
    await client.end();
  }
}

if (process.argv[1]?.endsWith('migrate.js')) {
  runMigrations().catch((err) => {
    console.error('[Migrate Error]', err);
    process.exit(1);
  });
}
