import { json, bad, readJson, requireAdmin, getSettings, setSetting, logIntegration } from '../_utils.js';

const ALLOWED = ['business_email','phone','whatsapp','address','facebook_url','instagram_url','youtube_url','tiktok_url','brand_name','tagline','currency','delivery_note','default_profit_percent','order_prefix','bank_details','easypaisa_details','jazzcash_details','hhc_base_url','hhc_test_mode','hhc_registered_url','hero_title','hero_subtitle','about_text'];

export async function onRequestGet({ request, env }) {
  const admin = await requireAdmin(request, env); if(!admin) return bad('Unauthorized',401);
  const s = await getSettings(env, []);
  // never return secrets
  return json({ ok:true, settings: s });
}

export async function onRequestPost({ request, env }) {
  const admin = await requireAdmin(request, env); if(!admin) return bad('Unauthorized',401);
  const body = await readJson(request);
  const updates = body.settings && typeof body.settings==='object' ? body.settings : body;
  let count=0;
  for(const [k,v] of Object.entries(updates)){
    if(!ALLOWED.includes(k)) continue;
    await setSetting(env,k, String(v ?? ''));
    count++;
  }
  await logIntegration(env,'system','info','Settings updated',{by:admin.email,count});
  return json({ ok:true, updated:count });
}
