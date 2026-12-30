import { json, bad, readJson, makeCookie, hashPassword, verifyPassword, uid, getSetting, setSetting, logIntegration } from '../_utils.js';

async function ensureSeedSettings(env){
  const defaults = {
    business_email: 'bazarzroort@gmail.com',
    brand_name: 'Bazar Zroort',
    tagline: 'Har Zaroorat, Ek Hi Jagah',
    default_profit_percent: '20',
    currency: 'PKR',
    hhc_base_url: 'https://api.hhcdropshipping.com/api',
    hhc_test_mode: '1',
    order_prefix: 'BZ'
  };
  for(const [k,v] of Object.entries(defaults)){
    const existing = await getSetting(env,k,null);
    if(existing === null) await setSetting(env,k,v);
  }
}

export async function onRequestPost({ request, env }) {
  await ensureSeedSettings(env);
  const body = await readJson(request);
  const email = String(body.email||'').trim().toLowerCase();
  const password = String(body.password||'');
  if(!email || !password) return bad('Email and password are required.');
  const admin = await env.DB.prepare('SELECT * FROM admins WHERE email=? AND is_active=1').bind(email).first();
  if(!admin) return bad('Invalid login details.', 401);
  const ok = await verifyPassword(password, admin.password_hash);
  if(!ok) return bad('Invalid login details.', 401);
  const sid = uid('sess_');
  const expires = new Date(Date.now() + 1000*60*60*24*7); // 7 days
  await env.DB.prepare(`INSERT INTO admin_sessions(id,admin_id,expires_at,created_at) VALUES(?,?,?,datetime('now'))`).bind(sid, admin.id, expires.toISOString()).run();
  await logIntegration(env,'system','info','Admin logged in',{admin_id:admin.id,email});
  return new Response(JSON.stringify({ok:true, admin:{id:admin.id,name:admin.name,email:admin.email,role:admin.role}}), {
    status:200,
    headers:{'Content-Type':'application/json','Set-Cookie': makeCookie('bz_admin', sid, {httpOnly:true, secure:true, sameSite:'Lax', path:'/', expires})}
  });
}
