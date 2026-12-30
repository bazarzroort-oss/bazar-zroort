import { json, getSettings } from '../_utils.js';

export async function onRequestGet({ env }) {
  const keys = ['business_email','phone','whatsapp','address','facebook_url','instagram_url','youtube_url','tiktok_url','brand_name','tagline','currency','delivery_note'];
  const s = await getSettings(env, keys);
  return json({
    email: s.business_email || 'bazarzroort@gmail.com',
    phone: s.phone || '',
    whatsapp: s.whatsapp || '',
    address: s.address || '',
    facebook_url: s.facebook_url || '',
    instagram_url: s.instagram_url || '',
    youtube_url: s.youtube_url || '',
    tiktok_url: s.tiktok_url || '',
    brand_name: s.brand_name || 'Bazar Zroort',
    tagline: s.tagline || 'Har Zaroorat, Ek Hi Jagah',
    currency: s.currency || 'PKR',
    delivery_note: s.delivery_note || 'Delivery charges are calculated at checkout based on your city and shipment type.'
  });
}
