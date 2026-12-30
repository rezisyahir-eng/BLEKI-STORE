'use client';
import { useState } from 'react';
import { db, toast } from '@/lib/client';

export default function Daftar() {
  const [f, set] = useState({ name: '', phone: '', email: '', password: '' });
  const field = (k, type, ph, extra) => <input type={type} required placeholder={ph} {...extra} value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value })} />;
  async function submit(e) {
    e.preventDefault();
    const { email, password, name, phone } = f;
    const { data, error } = await db.auth.signUp({ email, password, options: { data: { name, phone }, emailRedirectTo: location.origin + '/akun' } });
    if (error) return toast(error.message, false);
    toast(data.session ? 'Akun dibuat' : 'Cek email untuk konfirmasi akun');
    if (data.session) location.href = '/akun';
  }
  return (
    <form className="narrow box" onSubmit={submit}>
      <h1>Daftar</h1>
      {field('name', 'text', 'Nama', { maxLength: 80 })}
      {field('phone', 'tel', 'No. WhatsApp', { maxLength: 20 })}
      {field('email', 'email', 'Email')}
      {field('password', 'password', 'Password (min. 8 karakter)', { minLength: 8 })}
      <button className="btn">Buat Akun</button>
    </form>
  );
}
