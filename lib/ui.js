'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { db, rp, wa, addCart, getCart } from './client';

export function useUser() {
  const [s, set] = useState({ loading: true, user: null, profile: null });
  useEffect(() => {
    const load = async (session) => {
      const user = session?.user || null;
      const profile = user ? (await db.from('profiles').select('*').eq('id', user.id).single()).data : null;
      set({ loading: false, user, profile });
    };
    db.auth.getSession().then(({ data }) => load(data.session));
    const { data } = db.auth.onAuthStateChange((_e, session) => setTimeout(() => load(session), 0));
    return () => data.subscription.unsubscribe();
  }, []);
  return s;
}

export const Loading = () => <div className="spin" aria-label="Memuat" />;

export function Card({ p }) {
  return (
    <article className="card">
      <Link href={`/produk/${p.id}`}>
        {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <div className="noimg">BLEKI</div>}
        <h3>{p.name}</h3>
      </Link>
      <p className="muted clamp">{p.description}</p>
      <p className="muted">{p.stock < 1 ? 'Habis' : `Stok: ${p.stock}`}</p>
      <div className="buy">
        <p className="price">{rp(p.discount_price || p.price)} {p.discount_price && <s>{rp(p.price)}</s>}</p>
        <button className="plus" aria-label={`Tambah ${p.name} ke keranjang`} disabled={p.stock < 1} onClick={() => addCart(p)}>+</button>
      </div>
    </article>
  );
}

export function Shell({ children }) {
  const { user, profile } = useUser();
  const [count, setCount] = useState(0);
  const [note, setNote] = useState(null);
  const [s, setS] = useState({});
  const path = usePathname();
  const first = useRef(path);
  useEffect(() => { if (path !== first.current) window.__bleki = true; }, [path]);
  useEffect(() => {
    const c = () => setCount(getCart().reduce((n, i) => n + i.qty, 0));
    let t;
    const n = (e) => { setNote(e.detail); clearTimeout(t); t = setTimeout(() => setNote(null), 3500); };
    c();
    window.addEventListener('cart', c);
    window.addEventListener('toast', n);
    db.from('settings').select('*').single().then(({ data }) => data && setS(data));
    return () => { window.removeEventListener('cart', c); window.removeEventListener('toast', n); };
  }, []);
  return (
    <>
      <nav className="top">
        <Link href="/" className="logo">BLEKI<span>STORE</span></Link>
        <div>
          <Link className="wide" href="/produk">Produk</Link>
          <Link className="wide" href="/keranjang">Keranjang ({count})</Link>
          {user ? <Link className="wide" href="/akun">Akun</Link> : <Link className="wide" href="/masuk">Masuk</Link>}
          {profile?.role === 'admin' && <Link href="/admin">Admin</Link>}
        </div>
      </nav>
      <main>{children}</main>
      <footer>
        <b className="logo">BLEKI<span>STORE</span></b>
        <div className="row">
          <a className="btn" href={wa('Halo Admin BLEKI STORE', s.whatsapp)}>Hubungi Admin</a>
          <a className="btn ghost" href={wa('Halo, saya butuh bantuan pembelian', s.whatsapp)}>Bantuan Pembelian</a>
          <a className="btn ghost" href={wa('Halo, saya ingin komplain pesanan nomor: ', s.whatsapp)}>Komplain Pesanan</a>
        </div>
        <p className="muted">
          {s.instagram && <a href={s.instagram}>Instagram </a>}{s.tiktok && <a href={s.tiktok}>TikTok </a>}
          {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
        </p>
      </footer>
      {count > 0 && path !== '/keranjang' && (
        <Link href="/keranjang" className="fab" aria-label={`Lihat keranjang, ${count} barang`}>
          🛒 Keranjang <b>{count}</b>
        </Link>
      )}
      {path !== '/keranjang' && (
        <nav className="bottom" aria-label="Menu utama">
          <Link href="/" className={path === '/' ? 'on' : ''}>Beranda</Link>
          <Link href="/produk" className={path.startsWith('/produk') ? 'on' : ''}>Produk</Link>
          <Link href={user ? '/akun' : '/masuk'} className={path === '/akun' || path === '/masuk' ? 'on' : ''}>{user ? 'Akun' : 'Masuk'}</Link>
          <Link href="/keranjang" className="co">Keranjang ({count})</Link>
        </nav>
      )}
      {note && <div className={'toast ' + (note.ok ? '' : 'bad')}>{note.text}</div>}
    </>
  );
}
