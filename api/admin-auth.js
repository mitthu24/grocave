import { getPool, isDbConfigured, ensureSchema, sendCors } from './_db.js';

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    roleName: u.role_name || (u.role === 'superadmin' ? 'Super Admin' : u.role),
    title: u.title || (u.role === 'superadmin' ? 'Principal Director' : 'Website Manager'),
    permissions: Array.isArray(u.permissions) ? u.permissions : [],
    avatarBg: u.avatar_bg || 'bg-purple-600',
    createdAt: u.created_at,
    isPrimarySuperadmin: u.id === 'usr_superadmin_01' || u.role === 'superadmin'
  };
}

export default async function handler(req, res) {
  if (sendCors(req, res)) return;

  if (!isDbConfigured()) {
    return res.status(200).json({ dbConnected: false });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    await ensureSchema();
    const db = getPool();
    const { action } = req.body || {};

    if (action === 'login') {
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');
      const { rows } = await db.query(
        `SELECT * FROM grocave_users WHERE LOWER(email) = $1 LIMIT 1`,
        [email]
      );
      if (rows.length === 0) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'No account found with this email address.' });
      }
      if (rows[0].password !== password) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'Incorrect password. Please verify and try again.' });
      }
      return res.status(200).json({
        dbConnected: true,
        success: true,
        user: { ...sanitizeUser(rows[0]), loginTime: new Date().toISOString() }
      });
    }

    if (action === 'list_team') {
      const { rows } = await db.query(`SELECT * FROM grocave_users ORDER BY created_at ASC`);
      return res.status(200).json({ dbConnected: true, users: rows.map(sanitizeUser) });
    }

    if (action === 'add_team') {
      const { name, email, password, role = 'custom', roleName = 'Custom Role', title = 'Operations Lead', permissions = ['manage_leads'] } = req.body;
      const normalizedEmail = String(email || '').trim().toLowerCase();
      if (!password || password.length < 6) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'Password must be at least 6 characters long.' });
      }
      const { rows: exists } = await db.query(`SELECT id FROM grocave_users WHERE LOWER(email) = $1`, [normalizedEmail]);
      if (exists.length > 0) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'A team member with this email already exists.' });
      }
      const colors = ['bg-indigo-600', 'bg-blue-600', 'bg-emerald-600', 'bg-pink-600', 'bg-amber-600', 'bg-cyan-600', 'bg-violet-600'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const id = `usr_${Date.now().toString(36)}`;
      const { rows } = await db.query(
        `INSERT INTO grocave_users (id, name, email, password, role, role_name, title, permissions, avatar_bg)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) RETURNING *`,
        [id, String(name).trim(), normalizedEmail, password, role, String(roleName).trim() || 'Custom Role', String(title).trim(), JSON.stringify(permissions), color]
      );
      return res.status(200).json({ dbConnected: true, success: true, user: sanitizeUser(rows[0]) });
    }

    if (action === 'change_password') {
      const { userId, oldPassword, newPassword } = req.body;
      if (!newPassword || newPassword.length < 6) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'New password must be at least 6 characters long.' });
      }
      const { rows } = await db.query(`SELECT * FROM grocave_users WHERE id = $1 LIMIT 1`, [userId]);
      if (rows.length === 0) return res.status(200).json({ dbConnected: true, success: false, error: 'User record not found.' });
      if (rows[0].password !== oldPassword) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'Current password does not match.' });
      }
      await db.query(`UPDATE grocave_users SET password = $2, updated_at = NOW() WHERE id = $1`, [userId, newPassword]);
      return res.status(200).json({ dbConnected: true, success: true, message: 'Password updated successfully!' });
    }

    if (action === 'reset_password') {
      const { targetUserId, newPassword } = req.body;
      if (targetUserId === 'usr_superadmin_01') {
        return res.status(200).json({
          dbConnected: true,
          success: false,
          error: 'Security Policy: Superadmin password cannot be reset directly. Change via Security & Password tab.'
        });
      }
      if (!newPassword || newPassword.length < 6) {
        return res.status(200).json({ dbConnected: true, success: false, error: 'New password must be at least 6 characters long.' });
      }
      const { rows } = await db.query(`SELECT * FROM grocave_users WHERE id = $1 LIMIT 1`, [targetUserId]);
      if (rows.length === 0) return res.status(200).json({ dbConnected: true, success: false, error: 'Target user not found.' });
      if (rows[0].role === 'superadmin') {
        return res.status(200).json({ dbConnected: true, success: false, error: 'Superadmin accounts can only be changed via old password verification.' });
      }
      await db.query(`UPDATE grocave_users SET password = $2, updated_at = NOW() WHERE id = $1`, [targetUserId, newPassword]);
      return res.status(200).json({ dbConnected: true, success: true, message: `Password reset successfully for ${rows[0].email}` });
    }

    if (action === 'delete_team') {
      const { userId } = req.body;
      if (userId === 'usr_superadmin_01') {
        return res.status(200).json({ dbConnected: true, success: false, error: 'Primary Superadmin account cannot be deleted.' });
      }
      await db.query(`DELETE FROM grocave_users WHERE id = $1`, [userId]);
      return res.status(200).json({ dbConnected: true, success: true, message: 'Team member removed successfully.' });
    }

    return res.status(400).json({ error: 'Unknown action' });
  } catch (err) {
    return res.status(500).json({ dbConnected: false, error: err?.message || 'Admin auth API failed' });
  }
}
