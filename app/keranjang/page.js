'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { db, rp, getCart, setCart, toast } from '@/lib/client';
import { Loading } from '@/lib/ui';

export default function Keranjang() {
  const [items, set] = useState(null);
  const [code, setCode] = useState('');
  const [disc, setDisc] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const cart = getCart();
    if (!cart.length) return set([]);
    db.from('products').select('*').in('id', cart.map((i) => i.id)).then(({ data, error }) => {
      if (error) return toast('Gagal memuat keranjang', false);
      set(cart.map((i) => ({ ...data.find((p) => p.id === i.id), qty: i.qty })).filter((i) => i.name));
    });
  }, []);
  if (!items) return <Loading />;
  const save = (next) => { set(next); setDisc(0); setCart(next.map(({ id, qty }) => ({ id, qty }))); };
  const sub = items.reduce((n, i) => n + (i.discount_price || i.price) * i.qty, 0);

  const ubah = (id, qty) => save(items.map((x) => (x.id === id ? { ...x, qty } : x)));

  async function voucher() {
    const { data, error } = await db.rpc('voucher_discount', { p_code: code, p_subtotal: sub });
    if (error) { setDisc(0); return toast(error.message, false); }
    setDisc(data);
    toast('Voucher dipakai');
  }
  async function checkout() {
    const { data } = await db.auth.getSession();
    if (!data.session) return router.push('/masuk?next=/keranjang');
    setBusy(true);
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify({ items: items.map(({ id, qty }) => ({ id, qty })), voucher: disc ? code : '', note }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setCart([]);
      toast('Pesanan ' + j.number + ' dibuat');
      router.push('/pesanan/' + j.id);
    } catch (e) {
      toast(e.message || 'Checkout gagal', false);
      setBusy(false);
    }
  }

  if (!items.length) return (<><h1>Keranjang kosong</h1><Link className="btn" href="/produk">Lihat Produk</Link></>);
  return (
    <div className="narrow">
      <h1>Keranjang</h1>
      {items.map((i) => (
        <div className="box" key={i.id}>
          <b>{i.name}</b>
          <p className="price">{rp(i.discount_price || i.price)}</p>
          <div className="row">
            <button className="step" aria-label="Kurangi" disabled={i.qty <= 1} onClick={() => ubah(i.id, i.qty - 1)}>−</button>
            <b className="qty">{i.qty}</b>
            <button className="step" aria-label="Tambah" disabled={i.qty >= Math.min(i.stock, 100)} onClick={() => ubah(i.id, i.qty + 1)}>+</button>
            <button className="btn ghost" onClick={() => save(items.filter((x) => x.id !== i.id))}>Hapus</button>
          </div>
        </div>
      ))}
      <div className="row">
        <input placeholder="Kode voucher" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setDisc(0); }} />
        <button className="btn ghost" onClick={voucher} disabled={!code}>Pakai</button>
      </div>
      <textarea placeholder="Catatan (ID game, server, email tujuan). Jangan tulis password." maxLength="300" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="paybar">
        <div>
          <p className="muted">Subtotal {rp(sub)}{disc > 0 && ` · Diskon ${rp(disc)}`}</p>
          <p className="price">Total: {rp(sub - disc)}</p>
        </div>
        <button className="btn" onClick={checkout} disabled={busy}>{busy ? 'Memproses...' : 'Checkout'}</button>
      </div>
    </div>
  );
}
