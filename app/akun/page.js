'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, rp, waktu, toast } from '@/lib/client';
import { Loading, useUser } from '@/lib/ui';

export default function Akun() {
  const { loading, user, profile } = useUser();
  const [f, set] = useState({ name: '', phone: '' });
  const [orders, setOrders] = useState([]);
  const [pays, setPays] = useState([]);
  useEffect(() => { if (profile) set({ name: profile.name, phone: profile.phone }); }, [profile]);
  useEffect(() => {
    if (!user) return;
    db.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).then(({ data }) => setOrders(data || []));
    db.from('payments').select('*, orders!inner(number,user_id)').eq('orders.user_id', user.id).order('id', { ascending: false }).then(({ data }) => setPays(data || []));
  }, [user]);
  if (loading) return <Loading />;
  if (!user) return <Link className="btn" href="/masuk">Masuk</Link>;
  async function save(e) {
    e.preventDefault();
    const { error } = await db.from('profiles').update(f).eq('id', user.id);
    toast(error ? 'Gagal menyimpan' : 'Profil disimpan', !error);
  }
  return (
    <>
      <h1>Profil</h1>
      <form className="box" onSubmit={save}>
        <p className="muted">{user.email}</p>
        <input required maxLength="80" value={f.name} onChange={(e) => set({ ...f, name: e.target.value })} placeholder="Nama" />
        <input maxLength="20" value={f.phone} onChange={(e) => set({ ...f, phone: e.target.value })} placeholder="No. WhatsApp" />
        <div className="row">
          <button className="btn">Simpan</button>
          <Link className="btn ghost" href="/reset-password">Ubah Password</Link>
          <button type="button" className="btn ghost" onClick={() => db.auth.signOut()}>Logout</button>
        </div>
      </form>
      <h2>Riwayat Pembelian</h2>
      {orders.map((o) => (
        <Link key={o.id} href={'/pesanan/' + o.id}><div className="box"><b>{o.number}</b> <span className="price">{rp(o.total)}</span><p className="muted">{o.status.replaceAll('_', ' ')} · {waktu(o.created_at)}</p></div></Link>
      ))}
      {!orders.length && <p className="muted">Belum ada pesanan.</p>}
      <h2>Riwayat Transaksi</h2>
      {pays.map((p) => <p key={p.id} className="muted">{waktu(p.created_at)} · {p.orders.number} · {p.method} · {p.status} · {rp(p.amount)}</p>)}
      {!pays.length && <p className="muted">Belum ada transaksi.</p>}
    </>
  );
}
