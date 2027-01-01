import http from 'node:http';
import { env } from './config/env.js';
import { queryOne, closePool } from './db/pool.js';
import { runMigrations } from './db/migrate.js';
import { applyCors, sendJson } from './middleware/http.js';
import { dispatchRoute } from './routes/index.js';

const server = http.createServer(async (req, res) => {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    const url = new URL(req.url || '/', `http://localhost:${env.port}`);
    await dispatchRoute(req, res, url);
  } catch (err) {
    console.error('[API Error]', err);
    if (!res.headersSent) sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

async function start() {
  try {
    await queryOne('SELECT 1 FROM live_sessions LIMIT 1');
  } catch {
    console.log('[Boot] Applying PostgreSQL schema...');
    await runMigrations();
  }
  server.listen(env.port, '0.0.0.0', () => {
    console.log(`[MyFit Backend] Running on port ${env.port} (${env.nodeEnv}) — PostgreSQL + SSE Ready`);
  });
}

const shutdown = async () => {
  console.log('[MyFit Backend] Shutting down gracefully...');
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((err) => {
  console.error('[Boot Failed]', err);
  process.exit(1);
});
