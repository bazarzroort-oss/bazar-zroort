import { json, bad, readJson, hashPassword, getSetting, setSetting, logIntegration } from '../_utils.js';

export async function onRequestPost({ request, env }) {
  // Secure one-time/setup endpoint. Requires ADMIN_SETUP_TOKEN env var (set in Cloudflare dashboard/secret).
  // Never hardcode passwords. No public registration.
  const token = env.ADMIN_SETUP_TOKEN;
  if (!token) return bad('Admin setup is disabled. Set ADMIN_SETUP_TOKEN as a secret, then try again.', 403);
  const body = await readJson(request);
  if (String(body.token || '') !== String(token)) return bad('Invalid setup token.', 401);

  const name = String(body.name || 'Administrator').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password || password.length < 8) return bad('Provide email and a password (min 8 characters).');

  const existing = await env.DB.prepare('SELECT id FROM admins WHERE email=?').bind(email).first();
  const password_hash = await hashPassword(password);
  if (existing) {
    await env.DB.prepare(`UPDATE admins SET name=?, password_hash=?, is_active=1, updated_at=datetime('now') WHERE id=?`).bind(name, password_hash, existing.id).run();
    await logIntegration(env,'system','info','Admin password reset via setup token',{email});
    return json({ ok:true, message:'Existing admin updated (password reset). You can now log in.' });
  }
  const count = await env.DB.prepare('SELECT COUNT(*) as c FROM admins').first();
  // Allow creating admins only when valid setup token is provided (token is the control).
  await env.DB.prepare(`INSERT INTO admins(name,email,password_hash,role,is_active,created_at,updated_at) VALUES(?,?,?,?,1,datetime('now'),datetime('now'))`)
    .bind(name, email, password_hash, (count?.c||0)===0 ? 'owner' : 'admin').run();
  await logIntegration(env,'system','info','Admin created via setup token',{email});
  return json({ ok:true, message:'Admin account created. You can now log in at /admin/.' });
}
