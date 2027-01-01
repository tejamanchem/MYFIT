import crypto from 'node:crypto';
import { query, queryAll, queryOne } from '../db/pool.js';
import { sendJson, readBody } from '../middleware/http.js';
import { emitEvent } from '../realtime/eventBus.js';
import { todayIso, nowUtcStamp } from '../utils/format.js';

export async function handlePaymentRoutes(req, res, pathname, method) {
  // Real-time checkout endpoint (Client Mobile App & Web Website embed)
  if (pathname === '/api/payments/checkout' && method === 'POST') {
    const b = await readBody(req);
    const plan = await queryOne('SELECT * FROM payment_plans WHERE id = $1', [Number(b.payment_plan_id)]);
    if (!plan) return sendJson(res, 404, { error: 'Payment plan not found' });

    const client = b.client_id ? await queryOne('SELECT * FROM clients WHERE id = $1', [Number(b.client_id)]) : null;
    const txRef = `MF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const sale = await queryOne(
      `INSERT INTO sales (client_id, client_name, payment_plan_id, plan_title, amount, currency, billing_type, status, payment_method, transaction_ref, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'paid',$8,$9,$10) RETURNING *`,
      [
        client?.id || null,
        b.client_name || client?.name || 'Guest Client',
        plan.id,
        plan.title,
        plan.price,
        plan.currency || 'USD',
        plan.billing_type,
        b.payment_method || 'Card Checkout',
        txRef,
        todayIso(),
      ]
    );

    await query('UPDATE payment_plans SET subscriber_count = subscriber_count + 1 WHERE id = $1', [plan.id]);
    if (client) {
      await query(
        `UPDATE clients SET assigned_payment_plan_id = $1, plan_type = $2, program_label = $3,
         status = 'active', flag_payment_pending = 0 WHERE id = $4`,
        [plan.id, plan.billing_type === 'subscription' ? 'subscription' : 'one_time', plan.title, client.id]
      );
    }
    emitEvent('sales', { action: 'created', id: sale.id });
    emitEvent('payment-plans', { action: 'updated', id: plan.id });
    emitEvent('clients', { action: 'updated' });
    emitEvent('dashboard', {});
    return sendJson(res, 201, { ok: true, sale, transaction_ref: txRef });
  }

  // Refund transaction
  const refundMatch = pathname.match(/^\/api\/sales\/(\d+)\/refund$/);
  if (refundMatch && method === 'POST') {
    const id = Number(refundMatch[1]);
    const updated = await queryOne(
      "UPDATE sales SET status = 'refunded', refunded_at = $1 WHERE id = $2 RETURNING *",
      [nowUtcStamp(), id]
    );
    if (!updated) return sendJson(res, 404, { error: 'Transaction not found' });
    emitEvent('sales', { action: 'refunded', id });
    emitEvent('dashboard', {});
    return sendJson(res, 200, updated);
  }

  // Live revenue summary
  if (pathname === '/api/payments/summary' && method === 'GET') {
    const sales = await queryAll('SELECT * FROM sales ORDER BY id DESC');
    return sendJson(res, 200, {
      total_paid: sales.filter((s) => s.status === 'paid').reduce((a, b) => a + Number(b.amount || 0), 0),
      mrr: sales.filter((s) => s.status === 'paid' && s.billing_type === 'subscription').reduce((a, b) => a + Number(b.amount || 0), 0),
      pending: sales.filter((s) => s.status === 'pending').reduce((a, b) => a + Number(b.amount || 0), 0),
      refunded: sales.filter((s) => s.status === 'refunded').reduce((a, b) => a + Number(b.amount || 0), 0),
      count: sales.length,
    });
  }

  return false;
}
