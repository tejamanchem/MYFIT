import { queryOne, getConfig, setConfig } from '../db/pool.js';
import { sendJson, readBody } from '../middleware/http.js';
import { subscribe, emitEvent, getListenerCount } from '../realtime/eventBus.js';
import { handleCrud } from '../utils/crud.js';
import { TABLE_CONFIGS } from './tables.js';
import { handleAuthRoutes } from './auth.js';
import { handleDashboardRoute } from './dashboard.js';
import { handleClientRoutes } from './clients.js';
import { handleMessagingRoutes } from './messaging.js';
import { handleLiveSessionRoutes } from './liveSessions.js';
import { handlePaymentRoutes } from './payments.js';

export async function dispatchRoute(req, res, url) {
  const pathname = url.pathname;
  const method = req.method || 'GET';

  if (pathname === '/' || pathname === '/api/health') {
    const row = await queryOne("SELECT current_database() AS db");
    return sendJson(res, 200, {
      ok: true,
      service: 'myfit-backend',
      database: 'postgres',
      db_name: row?.db,
      realtime_listeners: getListenerCount(),
      time: new Date().toISOString(),
    });
  }

  if (pathname === '/api/events' && method === 'GET') {
    return subscribe(req, res);
  }

  if (pathname === '/api/dashboard' && method === 'GET') {
    return handleDashboardRoute(res);
  }

  if (pathname.startsWith('/api/auth/')) {
    const handled = await handleAuthRoutes(req, res, pathname, method);
    if (handled !== false) return;
  }

  if (pathname.startsWith('/api/live-sessions')) {
    const handled = await handleLiveSessionRoutes(req, res, pathname, method);
    if (handled !== false) return;
  }

  if (pathname.startsWith('/api/payments/') || pathname.match(/^\/api\/sales\/\d+\/refund$/)) {
    const handled = await handlePaymentRoutes(req, res, pathname, method);
    if (handled !== false) return;
  }

  if (
    pathname === '/api/client-app/snapshot' ||
    pathname.startsWith('/api/client-logs') ||
    pathname === '/api/nutrition/convert' ||
    pathname.match(/^\/api\/clients\/\d+\/assign$/)
  ) {
    const handled = await handleClientRoutes(req, res, url, pathname, method);
    if (handled !== false) return;
  }

  if (pathname.startsWith('/api/messages') || pathname.startsWith('/api/broadcasts') || pathname.startsWith('/api/check-ins')) {
    const handled = await handleMessagingRoutes(req, res, url, pathname, method);
    if (handled !== false) return;
  }

  const cfgMatch = pathname.match(/^\/api\/config\/([a-z0-9_-]+)$/);
  if (cfgMatch) {
    const key = cfgMatch[1].replace(/-/g, '_');
    if (method === 'GET') return sendJson(res, 200, await getConfig(key, {}));
    if (method === 'PUT' || method === 'POST') {
      const body = await readBody(req);
      const merged = { ...(await getConfig(key, {})), ...body };
      await setConfig(key, merged);
      emitEvent('config', { key });
      return sendJson(res, 200, merged);
    }
  }

  const apiMatch = pathname.match(/^\/api\/([a-z-]+)(?:\/(\d+))?$/);
  if (apiMatch && TABLE_CONFIGS[apiMatch[1]]) {
    const alias = apiMatch[1];
    const cfg = TABLE_CONFIGS[alias];
    const id = apiMatch[2] ? Number(apiMatch[2]) : null;
    return handleCrud({ req, res, url, method, alias, table: cfg.table, id, cfg });
  }

  return sendJson(res, 404, { error: `Unknown endpoint: ${method} ${pathname}` });
}
