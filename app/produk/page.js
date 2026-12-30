'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/client';
import { Card, Loading } from '@/lib/ui';

export default function Produk() {
  const [all, setAll] = useState(null);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState('');
  const [k, setK] = useState(0);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ(u.get('q') || '');
    setK(Number(u.get('k')) || 0);
    db.from('products').select('*').eq('active', true).order('created_at', { ascending: false }).then(({ data }) => setAll(data || []));
    db.from('categories').select('*').order('id').then(({ data }) => setCats(data || []));
  }, []);
  if (!all) return <Loading />;
  const list = all.filter((p) => (!k || p.category_id === k) && p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <h1>Semua Produk</h1>
      <input placeholder="Cari produk..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row">
        {[{ id: 0, name: 'Semua' }, ...cats].map((c) => <button key={c.id} className={'chip' + (k === c.id ? ' on' : '')} onClick={() => setK(c.id)}>{c.name}</button>)}
      </div>
      {list.length ? <div className="grid">{list.map((p) => <Card key={p.id} p={p} />)}</div> : <p className="muted">Produk tidak ditemukan.</p>}
    </>
  );
}
