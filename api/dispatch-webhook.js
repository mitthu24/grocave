import crypto from 'node:crypto';

// Vercel Serverless Function: POST /api/dispatch-webhook
// Signs Grocave mother-company payment confirmations with HMAC-SHA256
// and delivers them server-to-server to the subsidiary website to grant user access.

function isAllowedWebhookUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    // Block internal/private hostnames to prevent SSRF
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { webhookUrl, webhookSecret, payload } = req.body || {};

    if (!webhookUrl || !payload) {
      return res.status(400).json({ error: 'Missing webhookUrl or payload' });
    }

    if (!isAllowedWebhookUrl(webhookUrl)) {
      return res.status(400).json({ error: 'Webhook URL must be a valid public HTTPS/HTTP endpoint.' });
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const rawBody = JSON.stringify(payload);
    const secret = String(webhookSecret || process.env.GROCAVE_WEBHOOK_MASTER_SECRET || 'whsec_grocave_default');

    // Standard HMAC-SHA256 signature over "<timestamp>.<rawBody>"
    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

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

      const responseText = await upstream.text().catch(() => '');
      return res.status(200).json({
        delivered: upstream.ok,
        statusCode: upstream.status,
        signature: `sha256=${signature}`,
        timestamp,
        upstreamBody: responseText.slice(0, 300),
        error: upstream.ok ? null : `Upstream responded with HTTP ${upstream.status}`
      });
    } catch (fetchErr) {
      clearTimeout(timeout);
      return res.status(200).json({
        delivered: false,
        statusCode: 502,
        signature: `sha256=${signature}`,
        timestamp,
        error: fetchErr?.message || 'Unable to reach target webhook endpoint'
      });
    }
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal webhook dispatcher error' });
  }
}
