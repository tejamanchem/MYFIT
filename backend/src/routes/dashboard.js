import { queryAll, queryOne, getConfig } from '../db/pool.js';
import { sendJson } from '../middleware/http.js';
import { hydrateRow } from '../utils/format.js';
import { getListenerCount } from '../realtime/eventBus.js';

export async function handleDashboardRoute(res) {
  const [clients, salesRows, unreadRow, pendingCiRow, upcomingRaw, liveRaw, recentCiRaw, countsRow, settings] = await Promise.all([
    queryAll('SELECT status, plan_type, flag_plans_to_update, flag_completing_soon FROM clients'),
    queryAll('SELECT amount, billing_type, status FROM sales'),
    queryOne("SELECT COUNT(*)::int AS c FROM messages WHERE sender_role = 'client' AND read_by_coach = 0"),
    queryOne("SELECT COUNT(*)::int AS c FROM check_ins WHERE status = 'pending'"),
    queryAll("SELECT * FROM appointments WHERE status != 'cancelled' ORDER BY date ASC, start_time ASC LIMIT 5"),
    queryAll("SELECT * FROM live_sessions WHERE status IN ('live','scheduled') ORDER BY (status = 'live') DESC, id DESC LIMIT 4"),
    queryAll('SELECT * FROM check_ins ORDER BY submitted_at DESC LIMIT 4'),
    queryOne(`SELECT
      (SELECT COUNT(*)::int FROM exercises) AS exercises,
      (SELECT COUNT(*)::int FROM workouts) AS workouts,
      (SELECT COUNT(*)::int FROM food_items) AS food_items,
      (SELECT COUNT(*)::int FROM meal_plans) AS meal_plans,
      (SELECT COUNT(*)::int FROM resources) AS resources,
      (SELECT COUNT(*)::int FROM smart_flows WHERE active = 1) AS smart_flows,
      (SELECT COUNT(*)::int FROM payment_plans WHERE active = 1) AS payment_plans,
      (SELECT COUNT(*)::int FROM live_sessions WHERE status = 'live') AS live_now`),
    getConfig('app_settings', {}),
  ]);

  const active = clients.filter((c) => c.status === 'active');
  const totalRevenue = salesRows.filter((s) => s.status === 'paid').reduce((a, b) => a + Number(b.amount || 0), 0);
  const pendingRevenue = salesRows.filter((s) => s.status === 'pending').reduce((a, b) => a + Number(b.amount || 0), 0);
  const mrr = salesRows.filter((s) => s.status === 'paid' && s.billing_type === 'subscription').reduce((a, b) => a + Number(b.amount || 0), 0);

  return sendJson(res, 200, {
    kpis: {
      leads: clients.filter((c) => c.status === 'lead').length,
      plans_to_assign: clients.filter((c) => c.status === 'plans_to_assign').length,
      plans_to_update: active.filter((c) => c.flag_plans_to_update).length,
      completing_soon: active.filter((c) => c.flag_completing_soon).length,
      messages: unreadRow?.c || 0,
      check_ins: pendingCiRow?.c || 0,
    },
    active_clients: {
      total: active.length,
      subscription: active.filter((c) => c.plan_type === 'subscription').length,
      one_time: active.filter((c) => c.plan_type === 'one_time').length,
      manual: active.filter((c) => c.plan_type === 'manual').length,
    },
    sales: {
      total_revenue: totalRevenue,
      pending_revenue: pendingRevenue,
      mrr,
      transactions_count: salesRows.length,
    },
    counts: countsRow,
    realtime_listeners: getListenerCount(),
    live_sessions: liveRaw,
    upcoming_appointments: upcomingRaw.map(hydrateRow),
    recent_checkins: recentCiRaw.map(hydrateRow),
    settings,
  });
}
