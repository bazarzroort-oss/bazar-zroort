import { json, bad, publicProduct, safeJson, parsePagination } from '../_utils.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q')||'').trim().toLowerCase();
  const category = (url.searchParams.get('category')||'').trim();
  const sort = url.searchParams.get('sort') || 'new';
  const featured = url.searchParams.get('featured');
  const { limit, offset } = parsePagination(url);

  let where = 'WHERE p.is_active=1';
  const binds = [];
  if (q) { where += ' AND (lower(p.name) LIKE ? OR lower(p.bz_code) LIKE ? OR lower(p.slug) LIKE ?)'; const like=`%${q}%`; binds.push(like,like,like); }
  if (category) { if (/^\d+$/.test(category)) { where += ' AND p.category_id=?'; binds.push(Number(category)); } else { where += ' AND c.slug=?'; binds.push(category); } }
  if (featured === '1') where += ' AND p.is_featured=1';

  let orderBy = 'ORDER BY p.created_at DESC';
  if (sort==='price_low') orderBy='ORDER BY COALESCE(p.discount_price,p.selling_price) ASC';
  if (sort==='price_high') orderBy='ORDER BY COALESCE(p.discount_price,p.selling_price) DESC';
  if (sort==='name') orderBy='ORDER BY p.name ASC';

  const sql = `SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p LEFT JOIN categories c ON c.id=p.category_id ${where} ${orderBy} LIMIT ? OFFSET ?`;
  const { results } = await env.DB.prepare(sql).bind(...binds, limit, offset).all();
  const items = (results||[]).map(publicProduct);

  // categories for filter
  const { results: cats } = await env.DB.prepare('SELECT id,name,slug FROM categories WHERE is_active=1 ORDER BY sort_order ASC, name ASC').all();
  return json({ ok:true, items, categories: cats||[] });
}
