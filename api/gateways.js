import { getPool, isDbConfigured, ensureSchema, sendCors } from './_db.js';

function sanitizePublicGateways(cfg) {
  if (!cfg) return null;
  return {
    razorpay: {
      enabled: Boolean(cfg.razorpay?.enabled),
      mode: cfg.razorpay?.mode || 'test',
      keyId: cfg.razorpay?.keyId || '',
      hasSecret: Boolean(cfg.razorpay?.keySecret),
      displayName: cfg.razorpay?.displayName || 'Razorpay',
      subtitle: cfg.razorpay?.subtitle || 'UPI, Cards, NetBanking & Wallets'
    },
    payu: {
      enabled: Boolean(cfg.payu?.enabled),
      mode: cfg.payu?.mode || 'test',
      merchantKey: cfg.payu?.merchantKey || '',
      hasSalt: Boolean(cfg.payu?.merchantSalt),
      displayName: cfg.payu?.displayName || 'PayU India',
      subtitle: cfg.payu?.subtitle || 'PayUBiz UPI, Cards, EMI & Banking'
    },
    upi_direct: {
      enabled: Boolean(cfg.upi_direct?.enabled),
      upiId: cfg.upi_direct?.upiId || '7371005525@ybl',
      merchantName: cfg.upi_direct?.merchantName || 'GROCAVE',
      displayName: cfg.upi_direct?.displayName || 'Direct UPI & QR',
      subtitle: cfg.upi_direct?.subtitle || 'Scan QR via GPay, PhonePe, Paytm & BHIM'
    },
    other_upi: {
      enabled: Boolean(cfg.other_upi?.enabled),
      provider: cfg.other_upi?.provider || 'PhonePe PG / Cashfree UPI',
      merchantId: cfg.other_upi?.merchantId || '',
      mode: cfg.other_upi?.mode || 'test',
      displayName: cfg.other_upi?.displayName || 'PhonePe PG / Cashfree',
      subtitle: cfg.other_upi?.subtitle || 'High-success UPI Intent Gateway'
    }
  };
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(200).json({ dbConnected: false, gateways: null });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const { publicOnly } = req.query || {};
      const { rows } = await db.query(`SELECT config FROM grocave_gateways WHERE key = 'default' LIMIT 1`);
      const cfg = rows[0]?.config || null;
      return res.status(200).json({
        dbConnected: true,
        gateways: publicOnly === 'true' ? sanitizePublicGateways(cfg) : cfg
      });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const config = req.body?.gateways || req.body;
      if (!config || typeof config !== 'object') {
        return res.status(400).json({ error: 'Invalid gateway configuration payload' });
      }
      await db.query(
        `INSERT INTO grocave_gateways (key, config, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET config = EXCLUDED.config, updated_at = NOW()`,
        [JSON.stringify(config)]
      );
      return res.status(200).json({ dbConnected: true, gateways: config });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ dbConnected: false, error: err?.message || 'Gateways API failed' });
  }
}
