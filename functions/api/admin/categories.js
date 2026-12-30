import { json, bad, readJson, requireAdmin, slugify, logIntegration } from '../_utils.js';

export async function onRequestGet({ request, env }) {
  const admin = await requireAdmin(request, env); if(!admin) return bad('Unauthorized',401);
  const { results } = await env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC, name ASC').all();
  return json({ ok:true, items: results||[] });
}

export async function onRequestPost({ request, env }) {
  const admin = await requireAdmin(request, env); if(!admin) return bad('Unauthorized',401);
  const b = await readJson(request);
  const name = String(b.name||'').trim(); if(!name) return bad('Name required');
  const slug = slugify(b.slug || name);
  if(b.id){
    await env.DB.prepare('UPDATE categories SET name=?, slug=?, description=?, image_url=?, parent_id=?, sort_order=?, is_active=?, updated_at=datetime("now") WHERE id=?')
      .bind(name, slug, b.description||'', b.image_url||'', b.parent_id||null, Number(b.sort_order||0), b.is_active?1:0, Number(b.id)).run();
    return json({ok:true, id:Number(b.id)});
  }
  const r = await env.DB.prepare('INSERT INTO categories(name,slug,description,image_url,parent_id,sort_order,is_active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,datetime("now"),datetime("now"))')
    .bind(name, slug, b.description||'', b.image_url||'', b.parent_id||null, Number(b.sort_order||0), b.is_active===0?0:1).run();
  return json({ok:true, id:r.meta.last_row_id});
}
