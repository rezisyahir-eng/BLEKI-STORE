'use client';
import { useCallback, useEffect, useState } from 'react';
import { db, rp, waktu, toast } from '@/lib/client';
import { Loading, useUser } from '@/lib/ui';

const TABS = ['Statistik', 'Produk', 'Kategori', 'Pesanan', 'Pelanggan', 'Transaksi', 'Voucher', 'Laporan', 'Pengaturan'];
const done = (error, reload) => { toast(error ? error.message : 'Tersimpan', !error); if (!error) reload?.(); };

function useRows(table, select = '*', order = 'id') {
  const [rows, set] = useState(null);
  const load = useCallback(() => db.from(table).select(select).order(order, { ascending: false }).limit(500)
    .then(({ data, error }) => { if (error) toast(error.message, false); set(data || []); }), [table, select, order]);
  useEffect(() => { load(); }, [load]);
  return [rows, load];
}

const Table = ({ head, children }) => <div className="box"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;

function Stats({ full }) {
  const [r, set] = useState(null);
  useEffect(() => { db.rpc('admin_report').then(({ data, error }) => error ? toast(error.message, false) : set(data)); }, []);
  if (!r) return <Loading />;
  if (full) return (
    <Table head={['Tanggal', 'Pesanan', 'Penjualan']}>
      {r.harian.map((d) => <tr key={d.tanggal}><td>{d.tanggal}</td><td>{d.pesanan}</td><td>{rp(d.total)}</td></tr>)}
    </Table>
  );
  return (
    <div className="grid">
      {[['Pendapatan', rp(r.pendapatan)], ['Total pesanan', r.pesanan], ['Perlu diproses', r.perlu_diproses], ['Pelanggan', r.pelanggan], ['Produk', r.produk]]
        .map(([a, b]) => <div className="box" key={a}><p className="muted">{a}</p><h2>{b}</h2></div>)}
    </div>
  );
}

const EMPTY = { name: '', category_id: '', price: '', discount_price: '', stock: 0, description: '', detail: '', image_url: '', active: true };

function Products() {
  const [rows, load] = useRows('products');
  const [cats] = useRows('categories');
  const [f, set] = useState(EMPTY);
  if (!rows || !cats) return <Loading />;
  const input = (k, label, type = 'text', req) => <label>{label}<input type={type} required={req} value={f[k] ?? ''} onChange={(e) => set({ ...f, [k]: e.target.value })} /></label>;
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const path = Date.now() + '.' + file.type.split('/')[1];
    const { error } = await db.storage.from('produk').upload(path, file);
    if (error) return toast(error.message, false);
    set((v) => ({ ...v, image_url: db.storage.from('produk').getPublicUrl(path).data.publicUrl }));
    toast('Foto terunggah, tekan Simpan');
  }
  async function save(e) {
    e.preventDefault();
    const { id, sold, created_at, ...d } = f;
    d.price = Number(d.price); d.stock = Number(d.stock);
    d.discount_price = d.discount_price ? Number(d.discount_price) : null;
    d.category_id = d.category_id ? Number(d.category_id) : null;
    const { error } = id ? await db.from('products').update(d).eq('id', id) : await db.from('products').insert(d);
    done(error, () => { set(EMPTY); load(); });
  }
  return (
    <>
      <form className="box" onSubmit={save}>
        <b>{f.id ? 'Edit produk' : 'Tambah produk'}</b>
        {input('name', 'Nama', 'text', true)}
        <label>Kategori<select value={f.category_id ?? ''} onChange={(e) => set({ ...f, category_id: e.target.value })}><option value="">-</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {input('price', 'Harga', 'number', true)}
        {input('discount_price', 'Harga diskon (opsional)', 'number')}
        {input('stock', 'Stok', 'number', true)}
        {input('description', 'Deskripsi singkat')}
        <label>Detail<textarea value={f.detail} onChange={(e) => set({ ...f, detail: e.target.value })} /></label>
        <label>Foto (maks 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></label>
        {f.image_url && <img src={f.image_url} alt="" width="90" />}
        <label className="row"><input type="checkbox" style={{ width: 'auto' }} checked={f.active} onChange={(e) => set({ ...f, active: e.target.checked })} /> Tampilkan di toko</label>
        <div className="row"><button className="btn">Simpan</button><button type="button" className="btn ghost" onClick={() => set(EMPTY)}>Batal</button></div>
      </form>
      <Table head={['Produk', 'Harga', 'Stok', '']}>
        {rows.map((p) => (
          <tr key={p.id}><td>{p.name}{!p.active && ' (disembunyikan)'}</td><td>{rp(p.discount_price || p.price)}</td><td>{p.stock}</td>
            <td><button className="chip" onClick={() => { set(p); scrollTo(0, 0); }}>Edit</button>{' '}
              <button className="chip" onClick={async () => confirm('Hapus ' + p.name + '?') && done((await db.from('products').delete().eq('id', p.id)).error, load)}>Hapus</button></td></tr>
        ))}
      </Table>
    </>
  );
}

function Categories() {
  const [rows, load] = useRows('categories');
  const [name, set] = useState('');
  if (!rows) return <Loading />;
  return (
    <>
      <form className="row" onSubmit={async (e) => { e.preventDefault(); done((await db.from('categories').insert({ name })).error, () => { set(''); load(); }); }}>
        <input required value={name} onChange={(e) => set(e.target.value)} placeholder="Kategori baru" />
        <button className="btn">Tambah</button>
      </form>
      {rows.map((c) => (
        <div className="box row" key={c.id}>
          <b>{c.name}</b>
          <button className="chip" onClick={async () => { const n = prompt('Nama baru', c.name); if (n) done((await db.from('categories').update({ name: n }).eq('id', c.id)).error, load); }}>Ubah</button>
          <button className="chip" onClick={async () => confirm('Hapus kategori?') && done((await db.from('categories').delete().eq('id', c.id)).error, load)}>Hapus</button>
        </div>
      ))}
    </>
  );
}

function Orders() {
  const [rows, load] = useRows('orders', '*, order_items(*), profiles(name,email,phone)', 'created_at');
  if (!rows) return <Loading />;
  const update = async (id, d) => done((await db.from('orders').update(d).eq('id', id)).error, load);
  const next = { menunggu_pembayaran: ['dibatalkan'], dibayar: ['diproses', 'selesai', 'refund'], diproses: ['selesai', 'refund'], selesai: ['refund'], perlu_dicek: ['refund'] };
  return rows.map((o) => (
    <div className="box" key={o.id}>
      <b>{o.number}</b> <span className="price">{rp(o.total)}</span>
      <p className="muted">{o.profiles?.name} · {o.profiles?.phone} · {waktu(o.created_at)}</p>
      {o.order_items.map((i) => <p key={i.id}>{i.name} × {i.qty}</p>)}
      {o.customer_note && <p>Catatan: {o.customer_note}</p>}
      <p>Status: <b>{o.status.replaceAll('_', ' ')}</b></p>
      {next[o.status] && (
        <select value="" onChange={(e) => confirm('Ubah status ke ' + e.target.value + '?') && update(o.id, { status: e.target.value })}>
          <option value="">Ubah status...</option>{next[o.status].map((s) => <option key={s}>{s}</option>)}
        </select>
      )}
      <textarea placeholder="Pesan / kode voucher untuk pembeli (klik di luar untuk simpan)" defaultValue={o.admin_note}
        onBlur={(e) => e.target.value !== o.admin_note && update(o.id, { admin_note: e.target.value })} />
      {o.status === 'refund' && <p className="muted">Pengembalian dana dilakukan di dashboard Midtrans.</p>}
    </div>
  ));
}

function Customers() {
  const [rows] = useRows('profiles', '*', 'created_at');
  if (!rows) return <Loading />;
  return <Table head={['Nama', 'Email', 'WhatsApp', 'Peran']}>{rows.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.phone}</td><td>{u.role}</td></tr>)}</Table>;
}

function Payments() {
  const [rows] = useRows('payments', '*, orders(number)');
  if (!rows) return <Loading />;
  return <Table head={['Waktu', 'Pesanan', 'Metode', 'Status', 'Nominal']}>{rows.map((p) => <tr key={p.id}><td>{waktu(p.created_at)}</td><td>{p.orders?.number}</td><td>{p.method}</td><td>{p.status}</td><td>{rp(p.amount)}</td></tr>)}</Table>;
}

function Vouchers() {
  const [rows, load] = useRows('vouchers', '*', 'code');
  const [f, set] = useState({ code: '', type: 'persen', value: '', min_total: 0, quota: 100 });
  if (!rows) return <Loading />;
  async function save(e) {
    e.preventDefault();
    done((await db.from('vouchers').upsert({ ...f, code: f.code.trim().toUpperCase(), value: +f.value, min_total: +f.min_total, quota: +f.quota })).error, load);
  }
  const input = (k, label, type) => <label>{label}<input required type={type} value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value })} /></label>;
  return (
    <>
      <form className="box" onSubmit={save}>
        {input('code', 'Kode')}
        <label>Jenis<select value={f.type} onChange={(e) => set({ ...f, type: e.target.value })}><option value="persen">Persen</option><option value="nominal">Nominal (Rp)</option></select></label>
        {input('value', 'Nilai', 'number')}{input('min_total', 'Minimal belanja', 'number')}{input('quota', 'Kuota', 'number')}
        <button className="btn">Simpan</button>
      </form>
      {rows.map((v) => (
        <div className="box row" key={v.code}>
          <b>{v.code}</b> {v.type === 'persen' ? v.value + '%' : rp(v.value)} · {v.used}/{v.quota} · {v.active ? 'aktif' : 'nonaktif'}
          <button className="chip" onClick={async () => done((await db.from('vouchers').update({ active: !v.active }).eq('code', v.code)).error, load)}>{v.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        </div>
      ))}
    </>
  );
}

function Settings() {
  const [f, set] = useState(null);
  useEffect(() => { db.from('settings').select('*').single().then(({ data }) => set(data)); }, []);
  if (!f) return <Loading />;
  const labels = { banner_title: 'Judul banner', banner_text: 'Teks banner', service_info: 'Info layanan', whatsapp: 'WhatsApp (62...)', instagram: 'Link Instagram (https://)', tiktok: 'Link TikTok (https://)', email: 'Email' };
  return (
    <form className="box" onSubmit={async (e) => { e.preventDefault(); done((await db.from('settings').update(f).eq('id', 1)).error); }}>
      {Object.entries(labels).map(([k, l]) => <label key={k}>{l}<input value={f[k] || ''} onChange={(e) => set({ ...f, [k]: e.target.value })} /></label>)}
      <button className="btn">Simpan</button>
    </form>
  );
}

export default function Admin() {
  const { loading, profile } = useUser();
  const [tab, setTab] = useState('Statistik');
  if (loading) return <Loading />;
  // Keamanan data ditegakkan oleh Row Level Security di database; ini hanya tampilan
  if (profile?.role !== 'admin') return <h2>Akses ditolak. Masuk sebagai admin.</h2>;
  const view = { Statistik: <Stats />, Produk: <Products />, Kategori: <Categories />, Pesanan: <Orders />, Pelanggan: <Customers />, Transaksi: <Payments />, Voucher: <Vouchers />, Laporan: <Stats full />, Pengaturan: <Settings /> };
  return (
    <>
      <h1>Dashboard Admin</h1>
      <div className="row">{TABS.map((t) => <button key={t} className={'chip' + (t === tab ? ' on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div key={tab}>{view[tab]}</div>
    </>
  );
}
