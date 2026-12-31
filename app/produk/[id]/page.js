'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { db, rp, addCart, wa } from '@/lib/client';
import { Loading } from '@/lib/ui';

export default function Detail() {
  const { id } = useParams();
  const router = useRouter();
  const [p, set] = useState(undefined);
  // Kembali ke halaman sebelumnya; kalau produk dibuka langsung dari link, ke daftar produk.
  const tutup = () => (window.__bleki ? router.back() : router.push('/produk'));
  useEffect(() => { db.from('products').select('*, categories(name)').eq('id', id).single().then(({ data }) => set(data)); }, [id]);
  if (p === undefined) return <Loading />;
  if (!p) return <h2>Produk tidak ditemukan</h2>;
  return (
    <div className="card detail">
      <button className="tutup" aria-label="Tutup produk" onClick={tutup}>✕</button>
      {p.image_url ? <img src={p.image_url} alt={p.name} /> : <div className="noimg">BLEKI</div>}
      <div>
      <h1>{p.name}</h1>
      <p className="muted">{p.categories?.name}</p>
      <p className="price">{rp(p.discount_price || p.price)} {p.discount_price && <s>{rp(p.price)}</s>}</p>
      <p className="muted">Stok: {p.stock} · Terjual: {p.sold}</p>
      <p>{p.description}</p>
      <p style={{ whiteSpace: 'pre-wrap' }} className="muted">{p.detail}</p>
      <div className="row">
        <button className="btn" disabled={p.stock < 1} onClick={() => addCart(p)}>Tambah ke Keranjang</button>
        <a className="btn ghost" href={wa('Halo, saya mau tanya produk ' + p.name)}>Tanya Admin</a>
      </div>
      </div>
    </div>
  );
}
