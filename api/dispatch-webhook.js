import crypto from 'node:crypto';
import { getPool, isDbConfigured, ensureSchema, sendCors } from './_db.js';

// Vercel Serverless Function: POST /api/dispatch-webhook
// Signs Grocave mother-company payment confirmations with HMAC-SHA256,
// delivers them server-to-server to the subsidiary website (e.g. repsetu.online),
// and records the delivery log in Railway PostgreSQL.

function isAllowedWebhookUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { webhookUrl, webhookSecret, payload, orderId } = req.body || {};

    if (!webhookUrl || !payload) {
      return res.status(400).json({ error: 'Missing webhookUrl or payload' });
    }

    if (!isAllowedWebhookUrl(webhookUrl)) {
      return res.status(400).json({ error: 'Webhook URL must be a valid public HTTPS/HTTP endpoint.' });
    }

    // Look up product/order secret from Railway DB if not explicitly provided
    let resolvedSecret = webhookSecret || '';
    if (!resolvedSecret && isDbConfigured()) {
      try {
        await ensureSchema();
        const db = getPool();
        const oid = orderId || payload.orderId;
        if (oid) {
          const { rows } = await db.query(`SELECT webhook_secret FROM grocave_orders WHERE id = $1 LIMIT 1`, [oid]);
          resolvedSecret = rows[0]?.webhook_secret || '';
        }
        if (!resolvedSecret && payload.product?.id) {
          const { rows } = await db.query(
            `SELECT webhook_secret FROM grocave_products WHERE id = $1 OR slug = $1 LIMIT 1`,
            [payload.product.id]
          );
          resolvedSecret = rows[0]?.webhook_secret || '';
        }
      } catch {
        // Ignore DB fallback error here
      }
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const rawBody = JSON.stringify(payload);
    const secret = String(resolvedSecret || process.env.GROCAVE_WEBHOOK_MASTER_SECRET || 'whsec_grocave_default');

    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let delivered = false;
    let statusCode = 502;
    let upstreamBody = '';
    let errorMsg = null;

    try {
      const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Grocave-MotherCompany-Webhook/1.0',
          'X-Grocave-Event': payload.event || 'payment.succeeded',
          'X-Grocave-Timestamp': timestamp,
          'X-Grocave-Signature': `sha256=${signature}`
        },
        body: rawBody,
        signal: controller.signal
      });
      clearTimeout(timeout);

      delivered = upstream.ok;
      statusCode = upstream.status;
      upstreamBody = (await upstream.text().catch(() => '')).slice(0, 300);
      errorMsg = upstream.ok ? null : `Upstream responded with HTTP ${upstream.status}`;
    } catch (fetchErr) {
      clearTimeout(timeout);
      errorMsg = fetchErr?.message || 'Unable to reach target webhook endpoint';
    }

    // Persist webhook attempt to Railway PostgreSQL if connected
    const oid = orderId || payload.orderId;
    if (oid && isDbConfigured()) {
      try {
        await ensureSchema();
        const db = getPool();
        const { rows } = await db.query(`SELECT webhook_logs FROM grocave_orders WHERE id = $1 LIMIT 1`, [oid]);
        const prevLogs = Array.isArray(rows[0]?.webhook_logs) ? rows[0].webhook_logs : [];
        const newLog = {
          timestamp: new Date().toISOString(),
          statusCode,
          message: delivered
            ? `Signed webhook delivered to ${webhookUrl} (Sig: sha256=${signature.slice(0, 12)}...)`
            : `Webhook failed (${statusCode}): ${errorMsg}`,
          mode: 'server_webhook',
          signature: `sha256=${signature}`
        };
        await db.query(
          `UPDATE grocave_orders SET webhook_status = $2, webhook_logs = $3::jsonb, updated_at = NOW() WHERE id = $1`,
          [oid, delivered ? 'delivered' : 'failed', JSON.stringify([newLog, ...prevLogs].slice(0, 20))]
        );
      } catch {
        // Continue returning response even if log write fails
      }
    }

    return res.status(200).json({
      delivered,
      statusCode,
      signature: `sha256=${signature}`,
      timestamp,
      upstreamBody,
      error: errorMsg
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal webhook dispatcher error' });
  }
}
