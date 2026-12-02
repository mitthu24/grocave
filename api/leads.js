import { getPool, isDbConfigured, ensureSchema, sendCors } from './_db.js';

function mapLeadRow(r) {
  return {
    id: r.id,
    name: r.name,
    email: r.email || '',
    phone: r.phone || '',
    company: r.company || '',
    service: r.service || '',
    budget: r.budget || '',
    message: r.message || '',
    status: r.status || 'new',
    source: r.source || 'Website Contact Form',
    notes: Array.isArray(r.notes) ? r.notes : [],
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(200).json({ dbConnected: false, leads: [] });
  }

  try {
    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const { rows } = await db.query(`SELECT * FROM grocave_leads ORDER BY created_at DESC LIMIT 200`);
      return res.status(200).json({ dbConnected: true, leads: rows.map(mapLeadRow) });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const id = b.id || `lead_${Date.now().toString(36)}`;
      const { rows } = await db.query(
        `INSERT INTO grocave_leads (id, name, email, phone, company, service, budget, message, status, source, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)
         RETURNING *`,
        [
          id,
          String(b.name || 'Anonymous Inquiry'),
          String(b.email || 'N/A'),
          String(b.phone || 'N/A'),
          String(b.company || 'Individual Client'),
          String(b.service || 'Custom Problem-Solving Software'),
          String(b.budget || 'Not specified'),
          String(b.message || ''),
          String(b.status || 'new'),
          String(b.source || 'Website Contact Form'),
          JSON.stringify(Array.isArray(b.notes) ? b.notes : [])
        ]
      );
      return res.status(201).json({ dbConnected: true, lead: mapLeadRow(rows[0]) });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const b = req.body || {};
      const id = b.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'Missing lead id' });

      const { rows: existing } = await db.query(`SELECT * FROM grocave_leads WHERE id = $1 LIMIT 1`, [id]);
      if (existing.length === 0) return res.status(404).json({ error: 'Lead not found' });
      const cur = mapLeadRow(existing[0]);

      let nextNotes = cur.notes;
      if (b.newNote && b.newNote.text) {
        nextNotes = [
          {
            text: String(b.newNote.text).trim(),
            author: b.newNote.author || 'Admin',
            date: new Date().toISOString()
          },
          ...cur.notes
        ];
      } else if (Array.isArray(b.notes)) {
        nextNotes = b.notes;
      }

      const { rows } = await db.query(
        `UPDATE grocave_leads SET status = $2, notes = $3::jsonb, updated_at = NOW() WHERE id = $1 RETURNING *`,
        [id, b.status !== undefined ? b.status : cur.status, JSON.stringify(nextNotes)]
      );
      return res.status(200).json({ dbConnected: true, lead: mapLeadRow(rows[0]) });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id || req.body?.id;
      if (!id) return res.status(400).json({ error: 'Missing lead id' });
      await db.query(`DELETE FROM grocave_leads WHERE id = $1`, [id]);
      return res.status(200).json({ dbConnected: true, deleted: true });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    return res.status(500).json({ dbConnected: false, error: err?.message || 'Leads API failed' });
  }
}
