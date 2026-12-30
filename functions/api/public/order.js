import { json, bad, normalizeCode } from '../_utils.js';
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const order = (url.searchParams.get('order')||'').trim();
  if(!order) return bad('Order number required.');
  const row = await env.DB.prepare('SELECT order_number, order_status, payment_method, payment_status, subtotal, shipping_total, tax_total, grand_total, created_at FROM orders WHERE order_number=?').bind(order).first();
  if(!row) return bad('Order not found.', 404);
  return json({ ok:true, order: row });
}
