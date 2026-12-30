/* Bazar Zroort - shared frontend JS (cart, nav, helpers) */
const BZ = {
  storeKey: 'bz_cart_v1',
  settings: { whatsapp: '', phone: '', email: 'bazarzroort@gmail.com', brand: 'Bazar Zroort', tagline: 'Har Zaroorat, Ek Hi Jagah' },
  money(n){ n = Number(n||0); return 'Rs. ' + n.toLocaleString('en-PK', {maximumFractionDigits:0}); },
  getCart(){ try { return JSON.parse(localStorage.getItem(this.storeKey) || '[]'); } catch(e){ return []; } },
  saveCart(cart){ localStorage.setItem(this.storeKey, JSON.stringify(cart)); this.updateCartCount(); },
  addToCart(item){
    const cart = this.getCart();
    const found = cart.find(x => x.bz_code === item.bz_code);
    if(found) found.qty += (item.qty||1);
    else cart.push({ bz_code:item.bz_code, name:item.name, price:Number(item.price||0), image_url:item.image_url||'', source_type:item.source_type||'own', qty:item.qty||1 });
    this.saveCart(cart);
    this.toast(item.name + ' added to cart');
  },
  removeFromCart(code){ this.saveCart(this.getCart().filter(x=>x.bz_code!==code)); },
  updateQty(code, qty){ const cart=this.getCart(); const it=cart.find(x=>x.bz_code===code); if(!it) return; it.qty=Math.max(1, Number(qty||1)); this.saveCart(cart); },
  cartTotals(){ const cart=this.getCart(); const subtotal=cart.reduce((s,i)=>s + (Number(i.price)*Number(i.qty)),0); return {items:cart, subtotal, count:cart.reduce((s,i)=>s+Number(i.qty),0)}; },
  updateCartCount(){ const el=document.getElementById('cartCount'); if(el) el.textContent=this.cartTotals().count; },
  toast(msg){
    let t=document.getElementById('bzToast'); if(!t){ t=document.createElement('div'); t.id='bzToast'; t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0B2545;color:#fff;padding:12px 18px;border-radius:10px;box-shadow:0 10px 24px rgba(0,0,0,.2);z-index:200;opacity:0;transition:.25s;font-weight:600'; document.body.appendChild(t); }
    t.textContent=msg; t.style.opacity='1'; clearTimeout(this._toastT); this._toastT=setTimeout(()=>t.style.opacity='0',1800);
  },
  bindAddToCartButtons(){
    document.querySelectorAll('[data-add-cart]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        this.addToCart({ bz_code: btn.dataset.bzCode, name: btn.dataset.name, price: btn.dataset.price, image_url: btn.dataset.image||'', source_type: btn.dataset.source||'own', qty:1 });
      });
    });
  },
  initNav(){
    const toggle=document.getElementById('menuToggle'); const panel=document.getElementById('mobilePanel');
    if(toggle && panel){ toggle.addEventListener('click', ()=>panel.classList.toggle('open')); }
    this.updateCartCount();
    this.loadPublicSettings();
  },
  async loadPublicSettings(){
    try{
      const r = await fetch('/api/public/settings'); if(!r.ok) return;
      const s = await r.json();
      this.settings = Object.assign(this.settings, s||{});
      document.querySelectorAll('[data-biz-email]').forEach(el=>el.textContent=this.settings.email||'bazarzroort@gmail.com');
      document.querySelectorAll('[data-biz-phone]').forEach(el=>el.textContent=this.settings.phone||'Set in Admin Panel');
      document.querySelectorAll('[data-biz-whatsapp]').forEach(el=>el.textContent=this.settings.whatsapp||'Set in Admin Panel');
      const wa = this.settings.whatsapp ? ('https://wa.me/' + String(this.settings.whatsapp).replace(/[^0-9]/g,'')) : '#';
      document.querySelectorAll('[data-wa-link]').forEach(el=>{ el.href=wa; if(!this.settings.whatsapp) el.addEventListener('click',(e)=>{ if(el.getAttribute('href')==='#'){ e.preventDefault(); BZ.toast('WhatsApp number will be set from Admin Panel.'); } }); });
    }catch(e){ /* keep defaults */ }
  },
  fmtDate(s){ try{ return new Date(s).toLocaleString(); }catch(e){ return s||''; } },
  param(name){ return new URLSearchParams(location.search).get(name); }
};
document.addEventListener('DOMContentLoaded', ()=>{ BZ.initNav(); BZ.bindAddToCartButtons(); });
