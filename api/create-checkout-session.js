import crypto from 'node:crypto';
import { getPool, isDbConfigured, ensureSchema, sendCors, mapProductRow } from './_db.js';

// POST /api/create-checkout-session
// Called by RepSetu (or any subsidiary website) to lock exact price, gym_id, member_id,
// payment_type ('gym_subscription' | 'member_fee'), and return a tamper-proof checkout URL:
// https://grocave.online/pay/<productSlug>?session=cs_...
//
// GET /api/create-checkout-session?session=cs_...
// Called by Grocave CheckoutPage.jsx to load the locked session cleanly on Desktop & Phone.

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(503).json({
      error: 'Railway PostgreSQL DATABASE_URL is not configured on Vercel yet.'
    });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const sessionId = String(req.query?.session || '').trim();
      if (!sessionId) return res.status(400).json({ error: 'Missing session parameter' });

      const { rows } = await db.query(
        `SELECT * FROM grocave_checkout_sessions WHERE id = $1 LIMIT 1`,
        [sessionId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Checkout session not found or expired' });
      }
      const s = rows[0];
      return res.status(200).json({
        dbConnected: true,
        session: {
          id: s.id,
          productSlug: s.product_slug,
          paymentType: s.payment_type,
          amount: Number(s.amount),
          gstRate: Number(s.gst_rate),
          title: s.title,
          description: s.description,
          planCode: s.plan_code,
          gymId: s.gym_id,
          gymName: s.gym_name,
          gymOwnerEmail: s.gym_owner_email,
          externalUserId: s.external_user_id,
          externalReferenceId: s.external_reference_id,
          customerName: s.customer_name,
          customerEmail: s.customer_email,
          customerPhone: s.customer_phone,
          webhookUrl: s.webhook_url,
          returnUrl: s.return_url,
          metadata: s.metadata || {},
          status: s.status,
          orderId: s.order_id
        }
      });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const productSlug = String(b.productSlug || '').trim();
      if (!productSlug) {
        return res.status(400).json({ error: 'productSlug is required.' });
      }

      const { rows: prodRows } = await db.query(
        `SELECT * FROM grocave_products WHERE LOWER(slug) = $1 OR LOWER(id) = $1 LIMIT 1`,
        [productSlug.toLowerCase()]
      );
      const product = prodRows[0] ? mapProductRow(prodRows[0]) : null;

      // Optional API secret check when product has a webhookSecret and caller passes header
      const apiKey = req.headers['x-grocave-api-key'];
      if (product && apiKey && apiKey !== product.webhookSecret && apiKey !== process.env.GROCAVE_API_KEY) {
        return res.status(401).json({ error: 'Invalid X-Grocave-Api-Key' });
      }

      const amount = b.amount !== undefined && Number(b.amount) > 0 ? Number(b.amount) : product?.price || 0;
      if (amount <= 0) {
        return res.status(400).json({ error: 'Valid positive amount is required.' });
      }

      const paymentType = b.paymentType || product?.paymentType || 'gym_subscription';
      const defaultGst = paymentType === 'member_fee' ? 0 : product?.gstRate ?? 18;
      const gstRate = b.gstRate !== undefined ? Number(b.gstRate) : defaultGst;

      const sessionId = `cs_gcv_${crypto.randomBytes(10).toString('hex')}`;

      await db.query(
        `INSERT INTO grocave_checkout_sessions (
          id, product_slug, payment_type, amount, gst_rate, title, description,
          plan_code, gym_id, gym_name, gym_owner_email, external_user_id,
          external_reference_id, customer_name, customer_email, customer_phone,
          webhook_url, return_url, metadata
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb
        )`,
        [
          sessionId,
          product?.slug || productSlug,
          paymentType,
          amount,
          gstRate,
          String(b.title || product?.name || 'Online Payment'),
          String(b.description || product?.tagline || ''),
          String(b.planCode || product?.planCode || productSlug),
          String(b.gymId || ''),
          String(b.gymName || ''),
          String(b.gymOwnerEmail || ''),
          String(b.externalUserId || b.memberId || ''),
          String(b.externalReferenceId || b.invoiceId || ''),
          String(b.customerName || ''),
          String(b.customerEmail || ''),
          String(b.customerPhone || ''),
          String(b.webhookUrl || product?.webhookUrl || ''),
          String(b.returnUrl || product?.returnUrl || ''),
          JSON.stringify(b.metadata || {})
        ]
      );

      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const protocol = String(host || '').includes('localhost') ? 'http' : 'https';
      const checkoutUrl = `${protocol}://${host}/pay/${product?.slug || productSlug}?session=${sessionId}`;

      return res.status(201).json({
        dbConnected: true,
        sessionId,
        checkoutUrl,
        amount,
        gstRate,
        paymentType
      });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Checkout session API error' });
  }
}
