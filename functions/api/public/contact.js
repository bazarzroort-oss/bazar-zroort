import { json, bad, readJson } from '../_utils.js';
export async function onRequestPost({ request, env }) {
  const b = await readJson(request);
  const name = String(b.name||'').trim();
  const message = String(b.message||'').trim();
  if(!name || !message) return bad('Name and message are required.');
  await env.DB.prepare(`INSERT INTO inquiries(name,email,phone,whatsapp,subject,message,type,related_id,status,created_at)
    VALUES(?,?,?,?,?,?,?,?, 'new', datetime('now'))`)
    .bind(name, String(b.email||'').trim(), String(b.phone||'').trim(), String(b.whatsapp||'').trim(), String(b.subject||'').trim(), message, String(b.type||'contact').trim(), String(b.related_id||'').trim()).run();
  return json({ ok:true, message:'Thank you! Your message has been received. We will contact you soon.' });
}
