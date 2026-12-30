'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { db, rp, waktu, toast, wa } from '@/lib/client';
import { Loading, useUser } from '@/lib/ui';

export default function Pesanan() {
  const { id } = useParams();
  const { loading, user, profile } = useUser();
  const [o, set] = useState(undefined);
  const [now, setNow] = useState(Date.now());
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const load = useCallback(() => db.from('orders').select('*, order_items(*), reviews(rating)').eq('id', id).single().then(({ data }) => set(data)), [id]);
  useEffect(() => {
    if (!user) return;
    load();
    const a = setInterval(load, 8000), b = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [user, load]);
  if (loading) return <Loading />;
  if (!user) return <Link className="btn" href={'/masuk?next=/pesanan/' + id}>Masuk untuk melihat pesanan</Link>;
  if (o === undefined) return <Loading />;
  if (!o) return <h2>Pesanan tidak ditemukan</h2>;
  const left = Math.max(0, Math.floor((new Date(o.expires_at) - now) / 1000));
  const reviewed = Array.isArray(o.reviews) ? o.reviews.length : o.reviews;
  async function kirim(e) {
    e.preventDefault();
    const { error } = await db.from('reviews').insert({ order_id: o.id, user_id: user.id, name: profile?.name || 'Pelanggan', rating, body });
    if (error) return toast('Gagal mengirim testimoni', false);
    toast('Terima kasih!');
    load();
  }
  return (
    <div className="narrow">
      <h1>{o.number}</h1>
      <div className="box">
        <p>Status: <b className="price">{o.status.replaceAll('_', ' ').toUpperCase()}</b></p>
        <p className="muted">Dibuat {waktu(o.created_at)}</p>
        {o.order_items.map((i) => <p key={i.id}>{i.name} × {i.qty} = {rp(i.price * i.qty)}</p>)}
        <p className="muted">Diskon {rp(o.discount)}</p>
        <p className="price">Total bayar: {rp(o.total)}</p>
        {o.admin_note && <p style={{ whiteSpace: 'pre-wrap' }}>Pesan admin: {o.admin_note}</p>}
      </div>
      {o.status === 'menunggu_pembayaran' && (left > 0 && o.payment_url ? (
        <div className="box">
          <p>Sisa waktu: {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
          <a className="btn" href={o.payment_url}>Bayar Sekarang</a>
        </div>
      ) : <p className="muted">Batas waktu pembayaran habis.</p>)}
      {o.status === 'selesai' && !reviewed && (
        <form className="box" onSubmit={kirim}>
          <b>Beri testimoni</b>
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} bintang</option>)}</select>
          <textarea required minLength="3" maxLength="500" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn">Kirim</button>
        </form>
      )}
      <a className="btn ghost" href={wa('Halo, saya butuh bantuan untuk pesanan ' + o.number)}>Komplain / Bantuan</a>
    </div>
  );
}
