import crypto from 'node:crypto';

// Vercel Serverless Function: POST /api/payment-sign
// Supports:
//  1. PayU India SHA-512 hash generation (action: 'payu_hash')
//  2. Razorpay payment signature verification (action: 'razorpay_verify')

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
    const { action } = req.body || {};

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

      const key = merchantKey || process.env.PAYU_MERCHANT_KEY;
      const salt = merchantSalt || process.env.PAYU_MERCHANT_SALT;

      if (!key || !salt || !txnid || !amount || !productinfo || !firstname || !email) {
        return res.status(400).json({ error: 'Missing required PayU parameters for hash generation.' });
      }

      // PayU official hash format:
      // sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
      const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`;
      const hash = crypto.createHash('sha512').update(hashString).digest('hex');

      return res.status(200).json({ hash, key, txnid });
    }

    if (action === 'razorpay_verify') {
      const { orderId, paymentId, signature, keySecret } = req.body;
      const secret = keySecret || process.env.RAZORPAY_KEY_SECRET;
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

    return res.status(400).json({ error: 'Unsupported action. Use payu_hash or razorpay_verify.' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Payment signing failed' });
  }
}
