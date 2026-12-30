import { json, bad, readJson, orderNumber, safeNum, round2, normalizeCode, logIntegration } from '../_utils.js';

function calcShipping(rules, city, hasBulky=false){
  // rules: active shipping_rules. Pick best match: city-specific + type match, else default (city null).
  const normCity = String(city||'').trim().toLowerCase();
  const type = hasBulky ? 'bulky' : 'regular';
  const active = (rules||[]).filter(r=>Number(r.is_active)===1);
  const cityMatch = active.find(r => String(r.city||'').trim().toLowerCase()===normCity && r.shipment_type===type);
  const cityAny = active.find(r => String(r.city||'').trim().toLowerCase()===normCity && r.shipment_type==='default');
  const defMatch = active.find(r => !r.city && r.shipment_type===type);
  const defAny = active.find(r => !r.city && (r.shipment_type==='default' || r.shipment_type==='regular'));
  const rule = cityMatch || cityAny || defMatch || defAny || null;
  if(!rule) return { shipping:0, fulfilment:0, tax:0, other:0, total:0, rule_name:'No rule configured', estimated:true };
  const shipping = safeNum(rule.charge_amount,0);
  const fulfilment = safeNum(rule.fulfilment_amount,0);
  const tax = safeNum(rule.tax_amount,0);
  const other = safeNum(rule.other_amount,0);
  return { shipping, fulfilment, tax, other, total: round2(shipping+fulfilment+tax+other), rule_name: rule.name, rule_id: rule.id, estimated:false };
}

export async function onRequestPost({ request, env }) {
  const body = await readJson(request);
  const name = String(body.customer_name||'').trim();
  const phone = String(body.phone||'').trim();
  const whatsapp = String(body.whatsapp||'').trim();
  const city = String(body.city||'').trim();
  const address = String(body.address||'').trim();
  const notes = String(body.notes||'').trim();
  const payment_method = String(body.payment_method||'COD').trim();
  const itemsIn = Array.isArray(body.items) ? body.items : [];
  if(!name || !phone || !city || !address) return bad('Please fill name, phone, city, and delivery address.');
  if(!itemsIn.length) return bad('Cart is empty.');

  // Load products from DB (server-side truth)
  const lines = [];
  for(const it of itemsIn){
    const code = normalizeCode(it.bz_code);
    const qty = Math.max(1, Math.min(99, parseInt(it.qty||1,10)));
    if(!code) continue;
    const p = await env.DB.prepare('SELECT * FROM products WHERE bz_code=? AND is_active=1').bind(code).first();
    if(!p) return bad(`Product ${code} is not available.`);
    if(!p.in_stock || Number(p.stock_qty) < 0) return bad(`Product ${p.name} is out of stock.`);
    const unit_supplier_cost = round2(safeNum(p.supplier_cost,0));
    const unit_profit_percent = round2(safeNum(p.profit_percent,0));
    // Recompute from stored supplier/profit to be safe; selling_price is stored but we trust stored formula result
    const unit_profit_amount = round2(unit_supplier_cost * unit_profit_percent / 100);
    const computedSell = round2(unit_supplier_cost + unit_profit_amount);
    // For own products supplier_cost may be 0 and selling_price set directly; handle both:
    let unit_price = round2(safeNum(p.selling_price, computedSell));
    if (p.source_type === 'own' && unit_supplier_cost === 0) {
      // own product: selling_price is the price; profit fields may be 0
      unit_price = round2(safeNum(p.discount_price, p.selling_price));
    } else {
      // hhc/managed: use discount_price if set, else selling_price (which should equal computedSell)
      unit_price = round2(safeNum(p.discount_price, p.selling_price || computedSell));
    }
    const line_total = round2(unit_price * qty);
    const line_cost = round2(unit_supplier_cost * qty);
    const line_profit = round2((unit_price - unit_supplier_cost) * qty); // actual profit based on sold price
    lines.push({
      product_id: p.id, bz_code: p.bz_code, original_hhc_id: p.original_hhc_id, source_type: p.source_type,
      product_name: p.name, quantity: qty,
      unit_supplier_cost, unit_profit_percent, unit_profit_amount, unit_price,
      line_total, line_cost, line_profit,
      shipping_profile: p.shipping_profile || 'regular'
    });
  }
  if(!lines.length) return bad('No valid products in cart.');

  const { results: rules } = await env.DB.prepare('SELECT * FROM shipping_rules WHERE is_active=1 ORDER BY priority DESC, id DESC').all();
  const hasBulky = lines.some(l => String(l.shipping_profile).toLowerCase()==='bulky');
  const ship = calcShipping(rules||[], city, hasBulky);

  const subtotal = round2(lines.reduce((s,l)=>s+l.line_total,0));
  const total_cost = round2(lines.reduce((s,l)=>s+l.line_cost,0));
  const total_profit = round2(lines.reduce((s,l)=>s+l.line_profit,0));
  const shipping_total = round2(ship.shipping + ship.fulfilment + ship.other);
  const tax_total = round2(ship.tax);
  const grand_total = round2(subtotal + shipping_total + tax_total);

  const sources = [...new Set(lines.map(l=>l.source_type))];
  const source_summary = sources.length===1 ? sources[0] : 'mixed';
  const on = orderNumber();
  const payment_status = (payment_method.toLowerCase().includes('cash')) ? 'cod_pending' : 'pending';

  // Insert order
  const orderRes = await env.DB.prepare(`INSERT INTO orders
    (order_number,customer_name,phone,whatsapp,city,address,notes,payment_method,payment_status,order_status,subtotal,shipping_total,tax_total,discount_total,grand_total,total_cost,total_profit,source_summary,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,'New',?,?,?,0,?,?,?,?,datetime('now'),datetime('now'))`)
    .bind(on,name,phone,whatsapp,city,address,notes,payment_method,payment_status,subtotal,shipping_total,tax_total,grand_total,total_cost,total_profit,source_summary).run();
  const orderId = orderRes.meta.last_row_id;

  for(const l of lines){
    await env.DB.prepare(`INSERT INTO order_items
      (order_id,product_id,bz_code,original_hhc_id,source_type,product_name,quantity,unit_supplier_cost,unit_profit_percent,unit_profit_amount,unit_price,line_total,line_cost,line_profit,shipping_charge,fulfilment_charge,tax_charge,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))`)
      .bind(orderId,l.product_id,l.bz_code,l.original_hhc_id,l.source_type,l.product_name,l.quantity,l.unit_supplier_cost,l.unit_profit_percent,l.unit_profit_amount,l.unit_price,l.line_total,l.line_cost,l.line_profit, safeNum(ship.shipping/lines.length,0), safeNum(ship.fulfilment/lines.length,0), safeNum(ship.tax/lines.length,0)).run();
  }

  // NOTE: HHC order submission is intentionally NOT auto-submitted here in Phase 1/3 baseline.
  // It will be handled by admin-confirmed flow in Phase 5 with TEST MODE guard and official API mapping.
  await logIntegration(env,'system','info','Order placed',{order_number:on, source_summary, grand_total, payment_method});

  return json({ ok:true, order:{ order_number:on, subtotal, shipping_total, tax_total, grand_total, payment_method, payment_status, source_summary, shipping_rule: ship.rule_name } });
}
