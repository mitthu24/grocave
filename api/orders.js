import crypto from 'node:crypto';
import { getPool, isDbConfigured, ensureSchema, sendCors, mapOrderRow } from './_db.js';

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(200).json({ dbConnected: false, orders: [] });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const { orderId, accessToken, gymId, paymentType } = req.query || {};

      // Single-order verification endpoint (used by RepSetu backend on return redirect!)
      if (orderId || accessToken) {
        const { rows } = orderId
          ? await db.query(`SELECT * FROM grocave_orders WHERE id = $1 LIMIT 1`, [String(orderId)])
          : await db.query(`SELECT * FROM grocave_orders WHERE access_token = $1 LIMIT 1`, [String(accessToken)]);
        const order = rows[0] ? mapOrderRow(rows[0]) : null;
        if (order) delete order.webhookSecret;
        return res.status(200).json({ dbConnected: true, verified: Boolean(order && order.status === 'paid'), order });
      }

      // Optional filters for Admin / Gym payouts
      const conditions = [];
      const params = [];
      if (gymId) {
        params.push(String(gymId));
        conditions.push(`gym_id = $${params.length}`);
      }
      if (paymentType) {
        params.push(String(paymentType));
        conditions.push(`payment_type = $${params.length}`);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const { rows } = await db.query(
        `SELECT * FROM grocave_orders ${where} ORDER BY created_at DESC LIMIT 200`,
        params
      );
      return res.status(200).json({ dbConnected: true, orders: rows.map(mapOrderRow) });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const rand = Math.floor(100000 + Math.random() * 900000);
      const year = new Date().getFullYear();
      const { rows: countRows } = await db.query(`SELECT COUNT(*)::int AS cnt FROM grocave_orders`);
      const nextNum = (countRows[0]?.cnt || 0) + 101;

      const orderId = b.id || `ORD-GCV-${rand}`;
      const invoiceNo = b.invoiceNo || `INV-GCV-${year}-${String(nextNum).padStart(4, '0')}`;
      const tokenSuffix = crypto.randomBytes(5).toString('hex').toUpperCase();
      const planPrefix = String(b.planCode || 'PRO')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8);
      const accessToken = b.accessToken || `GCV-ACC-${planPrefix}-${tokenSuffix}`;
      const paymentType = b.paymentType || 'product_purchase';
      const status = b.status || 'paid';
      const settlementStatus =
        status === 'failed'
          ? 'not_applicable'
          : paymentType === 'member_fee'
          ? 'pending_payout'
          : b.settlementStatus || 'not_applicable';

      // Pull webhookSecret from product record if not passed
      let webhookSecret = b.webhookSecret || '';
      if (!webhookSecret && (b.productId || b.productSlug)) {
        const { rows: prodRows } = await db.query(
          `SELECT webhook_secret FROM grocave_products WHERE id = $1 OR slug = $2 LIMIT 1`,
          [b.productId || '', b.productSlug || '']
        );
        webhookSecret = prodRows[0]?.webhook_secret || '';
      }

      const { rows } = await db.query(
        `INSERT INTO grocave_orders (
          id, invoice_no, product_id, product_slug, product_name, plan_code, payment_type,
          target_website_name, target_website_url, webhook_url, webhook_secret, return_url,
          gym_id, gym_name, gym_owner_email, external_user_id, external_reference_id,
          settlement_status, customer_name, customer_email, customer_phone, customer_gstin,
          base_amount, gst_amount, total_amount, currency, gateway, gateway_payment_id,
          utr_number, status, failure_reason, access_token, webhook_status, webhook_logs, paid_at
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,
          $23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34::jsonb,$35
        ) RETURNING *`,
        [
          orderId,
          invoiceNo,
          b.productId || '',
          b.productSlug || '',
          b.productName || 'Grocave Product',
          b.planCode || 'standard',
          paymentType,
          b.targetWebsiteName || 'Grocave Platform',
          b.targetWebsiteUrl || '',
          b.webhookUrl || '',
          webhookSecret,
          b.returnUrl || '',
          b.gymId || '',
          b.gymName || '',
          b.gymOwnerEmail || '',
          b.externalUserId || '',
          b.externalReferenceId || '',
          settlementStatus,
          b.customerName || 'Customer',
          b.customerEmail || '',
          b.customerPhone || '',
          b.customerGstin || '',
          Number(b.baseAmount) || 0,
          Number(b.gstAmount) || 0,
          Number(b.totalAmount) || 0,
          b.currency || 'INR',
          b.gateway || 'razorpay',
          b.gatewayPaymentId || '',
          b.utrNumber || '',
          status,
          String(b.failureReason || ''),
          accessToken,
          b.webhookUrl ? 'queued' : 'not_configured',
          JSON.stringify(Array.isArray(b.webhookLogs) ? b.webhookLogs : []),
          status === 'paid' ? new Date().toISOString() : null
        ]
      );

      // If created from a checkout session, mark session status accordingly
      if (b.sessionId) {
        const sessStatus =
          status === 'paid' ? 'completed' : status === 'failed' ? 'failed' : 'pending_verification';
        await db.query(
          `UPDATE grocave_checkout_sessions SET status = $2, order_id = $3 WHERE id = $1`,
          [b.sessionId, sessStatus, orderId]
        );
      }

      return res.status(201).json({ dbConnected: true, order: mapOrderRow(rows[0]) });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const b = req.body || {};
      const targetId = b.id || req.query?.id;
      if (!targetId) return res.status(400).json({ error: 'Missing order id' });

      const { rows: existing } = await db.query(
        `SELECT * FROM grocave_orders WHERE id = $1 LIMIT 1`,
        [targetId]
      );
      if (existing.length === 0) return res.status(404).json({ error: 'Order not found' });
      const cur = mapOrderRow(existing[0]);

      const nextStatus = b.status !== undefined ? b.status : cur.status;
      const nextPaidAt =
        b.paidAt !== undefined
          ? b.paidAt
          : nextStatus === 'paid' && !cur.paidAt
          ? new Date().toISOString()
          : cur.paidAt;

      const { rows } = await db.query(
        `UPDATE grocave_orders SET
          status = $2,
          settlement_status = $3,
          webhook_status = $4,
          webhook_logs = $5::jsonb,
          paid_at = $6,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
        [
          targetId,
          nextStatus,
          b.settlementStatus !== undefined ? b.settlementStatus : cur.settlementStatus,
          b.webhookStatus !== undefined ? b.webhookStatus : cur.webhookStatus,
          JSON.stringify(b.webhookLogs !== undefined ? b.webhookLogs : cur.webhookLogs),
          nextPaidAt
        ]
      );

      return res.status(200).json({ dbConnected: true, order: mapOrderRow(rows[0]) });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ dbConnected: false, error: err?.message || 'Orders API failed' });
  }
}
