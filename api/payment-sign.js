import crypto from 'node:crypto';
import { getPool, isDbConfigured, ensureSchema, sendCors } from './_db.js';

// Vercel Serverless Function: POST /api/payment-sign
// Reads saved gateway secrets from Railway PostgreSQL (so private secrets never expose to customer browser):
//  1. action: 'payu_hash' -> generates PayU India SHA-512 checkout hash
//  2. action: 'razorpay_create_order' -> creates official Razorpay Order ID via Razorpay REST API
//  3. action: 'razorpay_verify' -> verifies Razorpay HMAC-SHA256 payment signature

async function getDbGateways() {
  if (!isDbConfigured()) return null;
  try {
    await ensureSchema();
    const db = getPool();
    const { rows } = await db.query(`SELECT config FROM grocave_gateways WHERE key = 'default' LIMIT 1`);
    return rows[0]?.config || null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { action } = req.body || {};
    const dbGw = await getDbGateways();

    if (action === 'payu_hash') {
      const {
        merchantKey,
        merchantSalt,
        txnid,
        amount,
        productinfo,
        firstname,
        email,
        udf1 = '',
        udf2 = '',
        udf3 = '',
        udf4 = '',
        udf5 = ''
      } = req.body;

      const key = merchantKey || dbGw?.payu?.merchantKey || process.env.PAYU_MERCHANT_KEY;
      const salt = merchantSalt || dbGw?.payu?.merchantSalt || process.env.PAYU_MERCHANT_SALT;

      if (!key || !salt || !txnid || !amount || !productinfo || !firstname || !email) {
        return res.status(400).json({ error: 'Missing required PayU parameters or PayU Salt not configured.' });
      }

      const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`;
      const hash = crypto.createHash('sha512').update(hashString).digest('hex');

      return res.status(200).json({ hash, key, txnid });
    }

    if (action === 'razorpay_create_order') {
      const { amountInr, receipt, notes = {} } = req.body;
      const keyId = dbGw?.razorpay?.keyId || process.env.RAZORPAY_KEY_ID;
      const keySecret = dbGw?.razorpay?.keySecret || process.env.RAZORPAY_KEY_SECRET;

      if (!keyId || !keySecret) {
        return res.status(200).json({ orderCreated: false, reason: 'Razorpay keySecret not set; falling back to client checkout.' });
      }

      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`
        },
        body: JSON.stringify({
          amount: Math.round(Number(amountInr) * 100),
          currency: 'INR',
          receipt: String(receipt || `rcpt_${Date.now()}`).slice(0, 40),
          notes
        })
      });

      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(200).json({ orderCreated: false, error: rzpData?.error?.description || 'Razorpay order failed' });
      }

      return res.status(200).json({ orderCreated: true, order: rzpData, keyId });
    }

    if (action === 'razorpay_verify') {
      const { orderId, paymentId, signature, keySecret } = req.body;
      const secret = keySecret || dbGw?.razorpay?.keySecret || process.env.RAZORPAY_KEY_SECRET;
      if (!secret || !orderId || !paymentId || !signature) {
        return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
      }
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      const verified = expected === signature;
      return res.status(200).json({ verified });
    }

    return res.status(400).json({ error: 'Unsupported action.' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Payment signing failed' });
  }
}
