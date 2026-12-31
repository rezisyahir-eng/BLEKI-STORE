'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { db } from '@/lib/client';
import { Card, Loading } from '@/lib/ui';

export default function Home() {
  const [d, set] = useState(null);
  const [q, setQ] = useState('');
  const router = useRouter();
  useEffect(() => {
    const p = () => db.from('products').select('*').eq('active', true);
    Promise.all([
      db.from('settings').select('*').single(),
      db.from('categories').select('*').order('id'),
      p().order('sold', { ascending: false }).limit(8),
      p().order('created_at', { ascending: false }).limit(8),
      p().not('discount_price', 'is', null).limit(8),
      db.from('reviews').select('*').order('created_at', { ascending: false }).limit(6),
    ]).then(([s, c, top, baru, promo, rev]) =>
      set({ s: s.data || {}, c: c.data || [], top: top.data || [], baru: baru.data || [], promo: promo.data || [], rev: rev.data || [] }));
  }, []);
  if (!d) return <Loading />;
  const list = (title, items) => (
    <>
      <h2>{title}</h2>
      {items.length ? <div className="grid">{items.map((p) => <Card key={p.id} p={p} />)}</div> : <p className="muted">Belum ada produk.</p>}
    </>
  );
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); router.push('/produk?q=' + encodeURIComponent(q)); }}>
        <input placeholder="Cari produk..." value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <section className="hero">
        <h1>{d.s.banner_title || 'TOP UP. GAS MAIN.'}</h1>
        <p>{d.s.banner_text}</p>
        <Link href="/produk" className="btn">Belanja Sekarang</Link>
        <svg className="gem" aria-hidden="true" viewBox="0 0 112 112"><path d="M56 6l42 34-42 66-42-66z" fill="#2dff88" /><path d="M56 6l18 34-18 66-18-66z" fill="#c6ff3d" /></svg>
      </section>
      <div className="bento">
        {[...d.c].sort((a, b) => (b.name === 'Top Up Game') - (a.name === 'Top Up Game')).map((c) => <Link key={c.id} href={'/produk?k=' + c.id}>{c.name}</Link>)}
      </div>
      {list('Produk Terlaris', d.top)}
      {list('Produk Terbaru', d.baru)}
      {list('Promo & Diskon', d.promo)}
      <h2>Testimoni Pelanggan</h2>
      {d.rev.length ? (
        <div className="grid">{d.rev.map((r) => (
          <div className="box" key={r.order_id}><b>{r.name}</b> <span className="price">{'★'.repeat(r.rating)}</span><p>{r.body}</p></div>
        ))}</div>
      ) : <p className="muted">Belum ada testimoni.</p>}
      <div className="box"><b>Layanan 24 Jam</b><p className="muted">{d.s.service_info}</p></div>
    </>
  );
}
