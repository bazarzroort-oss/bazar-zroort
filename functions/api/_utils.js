export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
}
export function bad(message, status = 400, extra = {}) { return json({ ok: false, error: message, ...extra }, status); }

export async function readJson(request) {
  try { return await request.json(); } catch { return {}; }
}

export function getCookie(request, name) {
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()\[\]\\\/\+^])/g,'\\$1') + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}

export function makeCookie(name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${opts.path || '/'}`);
  if (opts.httpOnly !== false) parts.push('HttpOnly');
  if (opts.secure !== false) parts.push('Secure');
  parts.push(`SameSite=${opts.sameSite || 'Lax'}`);
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  if (opts.expires) parts.push(`Expires=${opts.expires.toUTCString()}`);
  return parts.join('; ');
}

export function clearCookie(name) { return makeCookie(name, '', { maxAge: 0 }); }

export async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join('');
}

export async function hashPassword(password, salt = null) {
  salt = salt || [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const iter = 100000;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), {name:'PBKDF2'}, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:new TextEncoder().encode(salt), iterations:iter, hash:'SHA-256'}, key, 256);
  const hash = [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('');
  return `pbkdf2$${iter}$${salt}$${hash}`;
}

export async function verifyPassword(password, stored) {
  if (!stored) return false;
  if (stored.startsWith('pbkdf2$')) {
    const [, iterStr, salt] = stored.split('$');
    const check = await hashPassword(password, salt);
    // constant-ish compare
    if (check.length !== stored.length) return false;
    let diff = 0; for (let i=0;i<check.length;i++) diff |= check.charCodeAt(i) ^ stored.charCodeAt(i);
    return diff === 0;
  }
  // legacy/plain fallback (should not be used in production)
  return stored === password;
}

export function uid(prefix='') { return prefix + [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); }
export function nowIso(){ return new Date().toISOString(); }

export function slugify(s=''){
  return String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').slice(0,80) || ('item-' + Date.now());
}

export function safeNum(v, def=0){ const n = Number(v); return Number.isFinite(n) ? n : def; }
export function round2(n){ return Math.round((Number(n)||0) * 100) / 100; }

export function normalizeCode(code=''){ return String(code).trim().toUpperCase(); }

export function orderNumber(){ const d=new Date(); const y=d.getUTCFullYear(); const m=String(d.getUTCMonth()+1).padStart(2,'0'); const day=String(d.getUTCDate()).padStart(2,'0'); const rnd=Math.floor(10000+Math.random()*90000); return `BZ-${y}${m}${day}-${rnd}`; }

export async function getSetting(env, key, def=null){
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first();
  return row ? row.value : def;
}
export async function setSetting(env, key, value){
  await env.DB.prepare(`INSERT INTO settings(key,value,updated_at) VALUES(?,?,datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')`).bind(key, String(value)).run();
}
export async function getSettings(env, keys=[]){
  if(!keys.length) { const {results}=await env.DB.prepare('SELECT key,value FROM settings').all(); const o={}; (results||[]).forEach(r=>o[r.key]=r.value); return o; }
  const out={}; for(const k of keys){ out[k]=await getSetting(env,k,null); } return out;
}

export async function requireAdmin(request, env){
  const sid = getCookie(request, 'bz_admin');
  if(!sid) return null;
  const row = await env.DB.prepare(`SELECT s.id as session_id, s.expires_at, a.* FROM admin_sessions s
    JOIN admins a ON a.id=s.admin_id WHERE s.id=? AND a.is_active=1`).bind(sid).first();
  if(!row) return null;
  if(new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(sid).run();
    return null;
  }
  return row;
}

export async function logIntegration(env, source, level, message, details=null){
  try{ await env.DB.prepare('INSERT INTO integration_logs(source,level,message,details_json,created_at) VALUES(?,?,?,?,datetime("now"))')
    .bind(source, level, message, details?JSON.stringify(details).slice(0,5000):null).run(); }catch(e){ /* avoid breaking main flow */ }
}

export function corsHeaders(){ return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers':'Content-Type, Authorization', 'Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS' }; }
export function handleOptions(){ return new Response(null, {status:204, headers:corsHeaders()}); }

export function parsePagination(url){
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit')||'50',10)));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset')||'0',10));
  return {limit, offset};
}

export function publicProduct(row){
  // NEVER expose original_hhc_id or supplier_cost/profit internals to customers
  if(!row) return null;
  return {
    bz_code: row.bz_code,
    name: row.name,
    slug: row.slug,
    description: row.description,
    short_description: row.short_description,
    category_id: row.category_id,
    category_name: row.category_name || null,
    selling_price: Number(row.selling_price||0),
    discount_price: row.discount_price!=null ? Number(row.discount_price) : null,
    in_stock: !!row.in_stock,
    is_active: !!row.is_active,
    is_featured: !!row.is_featured,
    image_url: row.image_url,
    images: safeJson(row.images_json, []),
    source_label: 'Bazar Zroort', // generic, hides HHC/own distinction from customer-facing code logic except maybe not needed
  };
}
export function safeJson(s, def){ try{ return JSON.parse(s||''); }catch{ return def; } }
