import { json, bad, publicProduct, safeJson } from '../_utils.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = (url.searchParams.get('code')||'').trim().toUpperCase();
  const slug = (url.searchParams.get('slug')||'').trim();
  if(!code && !slug) return bad('Product code or slug is required.');
  let row;
  if(code) row = await env.DB.prepare(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.bz_code=? AND p.is_active=1`).bind(code).first();
  else row = await env.DB.prepare(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.slug=? AND p.is_active=1`).bind(slug).first();
  if(!row) return bad('Product not found.', 404);
  return json({ ok:true, item: publicProduct(row) });
}
