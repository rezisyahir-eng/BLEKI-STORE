'use client';
import { useState } from 'react';
import { db, toast } from '@/lib/client';

export default function Lupa() {
  const [email, set] = useState('');
  async function submit(e) {
    e.preventDefault();
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/reset-password' });
    toast(error ? 'Gagal, coba lagi nanti' : 'Jika email terdaftar, tautan reset sudah dikirim', !error);
  }
  return (
    <form className="narrow box" onSubmit={submit}>
      <h1>Lupa Password</h1>
      <input type="email" required placeholder="Email" value={email} onChange={(e) => set(e.target.value)} />
      <button className="btn">Kirim Tautan</button>
    </form>
  );
}
