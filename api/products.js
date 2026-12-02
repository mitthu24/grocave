import crypto from 'node:crypto';
import { getPool, isDbConfigured, ensureSchema, sendCors, mapProductRow } from './_db.js';

function slugify(name) {
  return (
    String(name || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'product'
  );
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(200).json({ dbConnected: false, products: [] });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const { slug, id, publicOnly } = req.query || {};
      if (slug || id) {
        const lookup = String(slug || id).toLowerCase();
        const { rows } = await db.query(
          `SELECT * FROM grocave_products WHERE LOWER(slug) = $1 OR LOWER(id) = $1 LIMIT 1`,
          [lookup]
        );
        const product = rows[0] ? mapProductRow(rows[0]) : null;
        if (product && publicOnly === 'true') {
          delete product.webhookSecret;
        }
        return res.status(200).json({ dbConnected: true, product });
      }

      const query =
        publicOnly === 'true'
          ? `SELECT * FROM grocave_products WHERE show_on_website = TRUE ORDER BY created_at DESC`
          : `SELECT * FROM grocave_products ORDER BY created_at DESC`;
      const { rows } = await db.query(query);
      const products = rows.map((r) => {
        const p = mapProductRow(r);
        if (publicOnly === 'true') delete p.webhookSecret;
        return p;
      });
      return res.status(200).json({ dbConnected: true, products });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const baseSlug = slugify(body.slug || body.name);
      const { rows: existing } = await db.query(
        `SELECT slug FROM grocave_products WHERE slug = $1`,
        [baseSlug]
      );
      const finalSlug =
        existing.length > 0 ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
      const newId = body.id || `prod_${Date.now().toString(36)}`;
      const secret = body.webhookSecret || `whsec_${crypto.randomBytes(16).toString('hex')}`;
      const tags = Array.isArray(body.tags)
        ? body.tags
        : String(body.tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);

      const { rows } = await db.query(
        `INSERT INTO grocave_products (
          id, slug, name, tagline, description, metrics, status, category,
          payment_type, allow_dynamic_amount, tags, price, original_price,
          billing_cycle, gst_rate, show_on_website, accept_payments,
          target_website_name, target_website_url, webhook_url, return_url,
          plan_code, webhook_secret, upi_id, upi_merchant_name
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25
        ) RETURNING *`,
        [
          newId,
          finalSlug,
          String(body.name || 'Untitled Product').trim(),
          String(body.tagline || '').trim(),
          String(body.description || '').trim(),
          String(body.metrics || 'Instant Activation').trim(),
          String(body.status || 'Live & Deployed'),
          String(body.category || 'Subsidiary SaaS').trim(),
          String(body.paymentType || 'product_purchase'),
          Boolean(body.allowDynamicAmount),
          JSON.stringify(tags),
          Number(body.price) || 0,
          Number(body.originalPrice) || 0,
          String(body.billingCycle || 'One-Time'),
          body.gstRate !== undefined ? Number(body.gstRate) : 18,
          body.showOnWebsite !== false,
          body.acceptPayments !== false,
          String(body.targetWebsiteName || 'Grocave Platform').trim(),
          String(body.targetWebsiteUrl || 'https://grocave.online').trim(),
          String(body.webhookUrl || '').trim(),
          String(body.returnUrl || '').trim(),
          String(body.planCode || finalSlug.replace(/-/g, '_')).trim(),
          secret,
          String(body.upiId || '').trim(),
          String(body.upiMerchantName || '').trim()
        ]
      );

      return res.status(201).json({ dbConnected: true, product: mapProductRow(rows[0]) });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = req.body || {};
      const targetId = body.id || req.query?.id;
      if (!targetId) {
        return res.status(400).json({ error: 'Missing product id' });
      }

      const { rows: existingRows } = await db.query(
        `SELECT * FROM grocave_products WHERE id = $1 LIMIT 1`,
        [targetId]
      );
      if (existingRows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      const cur = mapProductRow(existingRows[0]);

      const nextTags =
        body.tags !== undefined
          ? Array.isArray(body.tags)
            ? body.tags
            : String(body.tags)
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
          : cur.tags;

      const nextSlug =
        body.slug !== undefined && String(body.slug).trim()
          ? slugify(body.slug)
          : cur.slug;

      const { rows } = await db.query(
        `UPDATE grocave_products SET
          slug = $2,
          name = $3,
          tagline = $4,
          description = $5,
          metrics = $6,
          status = $7,
          category = $8,
          payment_type = $9,
          allow_dynamic_amount = $10,
          tags = $11::jsonb,
          price = $12,
          original_price = $13,
          billing_cycle = $14,
          gst_rate = $15,
          show_on_website = $16,
          accept_payments = $17,
          target_website_name = $18,
          target_website_url = $19,
          webhook_url = $20,
          return_url = $21,
          plan_code = $22,
          upi_id = $23,
          upi_merchant_name = $24,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
        [
          targetId,
          nextSlug,
          body.name !== undefined ? String(body.name).trim() : cur.name,
          body.tagline !== undefined ? String(body.tagline).trim() : cur.tagline,
          body.description !== undefined ? String(body.description).trim() : cur.description,
          body.metrics !== undefined ? String(body.metrics).trim() : cur.metrics,
          body.status !== undefined ? String(body.status) : cur.status,
          body.category !== undefined ? String(body.category).trim() : cur.category,
          body.paymentType !== undefined ? String(body.paymentType) : cur.paymentType,
          body.allowDynamicAmount !== undefined ? Boolean(body.allowDynamicAmount) : cur.allowDynamicAmount,
          JSON.stringify(nextTags),
          body.price !== undefined ? Number(body.price) : cur.price,
          body.originalPrice !== undefined ? Number(body.originalPrice) : cur.originalPrice,
          body.billingCycle !== undefined ? String(body.billingCycle) : cur.billingCycle,
          body.gstRate !== undefined ? Number(body.gstRate) : cur.gstRate,
          body.showOnWebsite !== undefined ? Boolean(body.showOnWebsite) : cur.showOnWebsite,
          body.acceptPayments !== undefined ? Boolean(body.acceptPayments) : cur.acceptPayments,
          body.targetWebsiteName !== undefined ? String(body.targetWebsiteName).trim() : cur.targetWebsiteName,
          body.targetWebsiteUrl !== undefined ? String(body.targetWebsiteUrl).trim() : cur.targetWebsiteUrl,
          body.webhookUrl !== undefined ? String(body.webhookUrl).trim() : cur.webhookUrl,
          body.returnUrl !== undefined ? String(body.returnUrl).trim() : cur.returnUrl,
          body.planCode !== undefined ? String(body.planCode).trim() : cur.planCode,
          body.upiId !== undefined ? String(body.upiId).trim() : cur.upiId,
          body.upiMerchantName !== undefined ? String(body.upiMerchantName).trim() : cur.upiMerchantName
        ]
      );

      return res.status(200).json({ dbConnected: true, product: mapProductRow(rows[0]) });
    }

    if (req.method === 'DELETE') {
      const targetId = req.query?.id || req.body?.id;
      if (!targetId) return res.status(400).json({ error: 'Missing product id' });
      await db.query(`DELETE FROM grocave_products WHERE id = $1`, [targetId]);
      return res.status(200).json({ dbConnected: true, deleted: true });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ dbConnected: false, error: err?.message || 'Products API failed' });
  }
}
