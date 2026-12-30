'use client';
import { createClient } from '@supabase/supabase-js';

export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'belum-diisi'
);
export const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const waktu = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
export const toast = (text, ok = true) => window.dispatchEvent(new CustomEvent('toast', { detail: { text, ok } }));
export const wa = (text, no = '62895328193175') => `https://wa.me/${no}?text=${encodeURIComponent(text)}`;

export const getCart = () => { try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; } };
export const setCart = (c) => {
  try { localStorage.setItem('cart', JSON.stringify(c)); } catch {}
  window.dispatchEvent(new Event('cart'));
};
export function addCart(p) {
  if (p.stock < 1) return toast('Stok habis', false);
  const c = getCart();
  const x = c.find((i) => i.id === p.id);
  if (x) x.qty = Math.min(x.qty + 1, p.stock);
  else c.push({ id: p.id, qty: 1 });
  setCart(c);
  toast('Masuk keranjang');
}
