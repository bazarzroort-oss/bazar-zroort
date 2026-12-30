import { json, getCookie } from '../_utils.js';
export async function onRequestPost({ request, env }) {
  const sid = getCookie(request,'bz_admin');
  if(sid) { try{ await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(sid).run(); }catch(e){} }
  return new Response(JSON.stringify({ok:true}), {status:200, headers:{'Content-Type':'application/json','Set-Cookie':'bz_admin=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'}});
}
