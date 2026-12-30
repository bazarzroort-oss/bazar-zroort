import { json, bad, requireAdmin } from '../_utils.js';

export async function onRequestGet({ request, env }) {
  const admin = await requireAdmin(request, env);
  if (!admin) return bad('Unauthorized', 401);
  try {
    const total_orders = (await env.DB.prepare('SELECT COUNT(*) as c FROM orders').first())?.c || 0;
    const new_orders = (await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status='New'").first())?.c || 0;
    const confirmed = (await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status='Confirmed'").first())?.c || 0;
    const delivered = (await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status='Delivered'").first())?.c || 0;
    const sales = (await env.DB.prepare("SELECT COALESCE(SUM(grand_total),0) as s FROM orders WHERE order_status NOT IN ('Cancelled')").first())?.s || 0;
    const profit = (await env.DB.prepare("SELECT COALESCE(SUM(total_profit),0) as p FROM orders WHERE order_status NOT IN ('Cancelled')").first())?.p || 0;
    const hhc_products = (await env.DB.prepare("SELECT COUNT(*) as c FROM products WHERE source_type='hhc'").first())?.c || 0;
    const own_products = (await env.DB.prepare("SELECT COUNT(*) as c FROM products WHERE source_type='own'").first())?.c || 0;
    const customers = (await env.DB.prepare('SELECT COUNT(*) as c FROM customers').first())?.c || 0;
    const pending_inquiries = (await env.DB.prepare("SELECT COUNT(*) as c FROM inquiries WHERE status='new'").first())?.c || 0;
    const { results: recent_orders } = await env.DB.prepare('SELECT order_number, customer_name, grand_total, order_status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8').all();
    return json({ ok:true, total_orders, new_orders, confirmed_orders:confirmed, delivered_orders:delivered, total_sales:sales, estimated_profit:profit, hhc_products, own_products, total_products: (hhc_products+own_products), customers, pending_inquiries, recent_orders: recent_orders||[] });
  } catch (e) {
    // DB may not be migrated yet
    return json({ ok:true, total_orders:0,new_orders:0,confirmed_orders:0,delivered_orders:0,total_sales:0,estimated_profit:0,hhc_products:0,own_products:0,total_products:0,customers:0,pending_inquiries:0,recent_orders:[], note:'Database not initialized yet. Run migrations.' });
  }
}
