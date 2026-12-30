import { json, bad, requireAdmin, clearCookie, logIntegration } from '../_utils.js';
export async function onRequestGet({ request, env }) {
  const admin = await requireAdmin(request, env);
  if(!admin) return bad('Unauthorized', 401);
  return json({ ok:true, admin:{ id:admin.id, name:admin.name, email:admin.email, role:admin.role } });
}
