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
      <section className="hero">
        <h1>{d.s.banner_title || 'BLEKI STORE'}</h1>
        <p>{d.s.banner_text}</p>
        <div className="row"><Link href="/produk" className="btn">Belanja Sekarang</Link></div>
      </section>
      <form onSubmit={(e) => { e.preventDefault(); router.push('/produk?q=' + encodeURIComponent(q)); }}>
        <input placeholder="Cari produk..." value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <div className="row">{d.c.map((c) => <Link key={c.id} className="chip" href={'/produk?k=' + c.id}>{c.name}</Link>)}</div>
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
